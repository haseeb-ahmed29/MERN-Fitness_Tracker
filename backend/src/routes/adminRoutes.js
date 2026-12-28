import { addExercise, editExercise, removeExercise } from '../services/trainingCatalogue.js';
import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import SupportTicket from '../models/SupportTicket.js';
import { Post, Reply } from '../models/Community.js';
import { validate, validId, validateQuery } from '../middleware/validate.js';
import { registerSchema, preferencesSchema, reminderSchema } from '../validators/index.js';
import { ApiError, requireResult } from '../utils/errors.js';
import { literalRegex, pagination } from '../utils/dates.js';
import { publicUser } from '../controllers/authController.js';
import { removeUser, userController } from '../controllers/userController.js';
import { issueTemporaryPassword } from '../services/accountAccess.js';
import { report } from '../controllers/reportController.js';
import {
  listReminders,
  createReminder,
  updateReminder,
  deleteReminder
} from '../controllers/toolsController.js';
import { personalRecords } from './personalRecords.js';

const identity = registerSchema.pick({ name: true, username: true, email: true });
const permissions = z.object({ reports: z.boolean(), community: z.boolean() }).strict();
const memberForm = identity.extend({ permissions }).strict();
const regularMember = { role: { $ne: 'admin' } };
const activeMembers = { ...regularMember, accessStatus: { $nin: ['pending', 'suspended'] } };

async function list(model, query, filters, populate = false) {
  const { page, limit, skip } = pagination(filters);
  const rows = model.find(query).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit);
  if (populate) rows.populate('userId', 'name username');
  const [items, total] = await Promise.all([rows, model.countDocuments(query)]);
  return { items, total, page, limit };
}

export default function adminRoutes(deps) {
  const router = Router();
  router.use((req, res, next) => {
    if (req.user.role !== 'admin') throw new ApiError(403, 'Administrator access is required.');
    next();
  });
  const tags = z.array(z.string().trim().min(1).max(100)).max(50);
  const exercise = z
    .object({
      name: z.string().trim().min(1).max(160),
      group: z.string().trim().min(1).max(80),
      muscles: tags,
      secondary: tags,
      tools: tags,
      steps: z.array(z.string().trim().min(1).max(12000)).max(100)
    })
    .strict();
  router.post('/training', validate(exercise), addExercise);
  router.put('/training/:key', validate(exercise), editExercise);
  router.delete('/training/:key', removeExercise);
  router.get('/overview', async (req, res) => {
    const [active, pending, suspended, openTickets] = await Promise.all([
      User.countDocuments(activeMembers),
      User.countDocuments({ accessStatus: 'pending' }),
      User.countDocuments({ accessStatus: 'suspended' }),
      SupportTicket.countDocuments({ status: { $ne: 'resolved' } })
    ]);
    res.json({ active, pending, suspended, openTickets });
  });
  router.get('/members', validateQuery, async (req, res) => {
    const filter = z
      .enum(['all', 'pending', 'active', 'suspended'])
      .default('all')
      .parse(req.query.access);
    const query = { ...regularMember };
    if (filter === 'active') Object.assign(query, activeMembers);
    else if (filter !== 'all') query.accessStatus = filter;
    if (req.filters.q) {
      const match = { $regex: literalRegex(req.filters.q), $options: 'i' };
      query.$or = [{ name: match }, { username: match }, { email: match }];
    }
    const result = await list(User, query, req.filters);
    res.json({ ...result, items: result.items.map(publicUser) });
  });
  router.post('/members', validate(memberForm), async (req, res) => {
    const { password, fields } = await issueTemporaryPassword();
    const user = await User.create({
      ...req.body,
      ...fields,
      role: 'user',
      accessStatus: 'active'
    });
    res.status(201).json({ user: publicUser(user), temporaryPassword: password });
  });
  const member = Router({ mergeParams: true });
  router.use(
    '/members/:id',
    validId,
    async (req, res, next) => {
      req.member = requireResult(
        await User.findOne({ _id: req.params.id, ...regularMember }),
        'Member not found.'
      );
      next();
    },
    member
  );
  member.get('/', (req, res) => res.json({ user: publicUser(req.member) }));
  member.patch('/', validate(memberForm), async (req, res) => {
    const user = requireResult(
      await User.findOneAndUpdate(
        { _id: req.member._id, ...regularMember },
        { $set: req.body },
        { new: true }
      )
    );
    res.json({ user: publicUser(user) });
  });
  member.post(
    '/access',
    validate(
      z
        .object({
          action: z.enum(['approve', 'suspend', 'restore', 'reissue']),
          permissions: permissions.optional()
        })
        .strict()
    ),
    async (req, res) => {
      const { action } = req.body;
      const previous = {
        approve: 'pending',
        suspend: 'active',
        restore: 'suspended',
        reissue: 'active'
      }[action];
      if (req.member.accessStatus !== previous)
        throw new ApiError(409, 'Account status changed. Refresh the member list.');
      const issue = ['approve', 'reissue'].includes(action) ? await issueTemporaryPassword() : null;
      const query = {
        _id: req.member._id,
        ...regularMember,
        sessionVersion: req.member.sessionVersion,
        accessStatus: previous === 'active' ? activeMembers.accessStatus : previous
      };
      const user = await User.findOneAndUpdate(
        query,
        {
          $set: {
            accessStatus: action === 'suspend' ? 'suspended' : 'active',
            ...(issue?.fields || {}),
            ...(action === 'approve' && req.body.permissions
              ? { permissions: req.body.permissions }
              : {})
          },
          $inc: { sessionVersion: 1 }
        },
        { new: true }
      );
      if (!user) throw new ApiError(409, 'Account status changed. Refresh the member list.');
      res.json({ user: publicUser(user), ...(issue ? { temporaryPassword: issue.password } : {}) });
    }
  );
  member.post('/reject', async (req, res) => {
    const rejected = await User.findOneAndDelete({
      _id: req.member._id,
      ...regularMember,
      accessStatus: 'pending'
    });
    if (!rejected) throw new ApiError(409, 'This request has already been reviewed.');
    res.json({ message: 'Access request rejected.' });
  });
  member.delete('/', async (req, res) => {
    await removeUser(req.member, deps.media);
    res.json({ message: 'Member and related records removed.' });
  });
  // Only these owner-scoped operations may run for a selected member.
  const records = Router();
  records.use((req, res, next) => {
    if (req.member.accessStatus === 'pending')
      throw new ApiError(409, 'Approve this account before managing records.');
    req.user = req.member;
    next();
  });
  records.use(personalRecords(deps));
  records.get('/reports', validateQuery, report);
  records.get('/reminders', listReminders);
  records.post('/reminders', validate(reminderSchema), createReminder);
  records.put('/reminders/:id', validId, validate(reminderSchema), updateReminder);
  records.delete('/reminders/:id', validId, deleteReminder);
  records.patch(
    '/users/me/preferences',
    validate(preferencesSchema),
    userController(deps).preferences
  );
  records.use((req, res) => res.status(404).json({ message: 'Unknown member operation.' }));
  member.use('/records', records);

  router.get('/tickets', validateQuery, async (req, res) =>
    res.json(await list(SupportTicket, {}, req.filters, true))
  );
  router.patch(
    '/tickets/:id',
    validId,
    validate(z.object({ status: z.enum(['open', 'resolved']) })),
    async (req, res) => {
      requireResult(await SupportTicket.findByIdAndUpdate(req.params.id, req.body));
      res.json({ message: 'Ticket updated.' });
    }
  );
  router.delete('/tickets/:id', validId, async (req, res) => {
    requireResult(await SupportTicket.findOneAndDelete({ _id: req.params.id }));
    res.json({ message: 'Ticket deleted.' });
  });
  for (const [resource, model] of [
    ['posts', Post],
    ['replies', Reply]
  ]) {
    router.get('/' + resource, validateQuery, async (req, res) =>
      res.json(await list(model, {}, req.filters, true))
    );
    router.delete('/' + resource + '/:id', validId, async (req, res) => {
      if (model === Post)
        await Post.db.transaction(async (session) => {
          requireResult(await Post.findOneAndDelete({ _id: req.params.id }, { session }));
          await Reply.deleteMany({ postId: req.params.id }, { session });
        });
      else requireResult(await Reply.findOneAndDelete({ _id: req.params.id }));
      res.json({ message: 'Community content removed.' });
    });
  }
  return router;
}
