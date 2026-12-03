import assert from 'node:assert/strict';
import request from 'supertest';
import User from '../../src/models/User.js';
import Progress from '../../src/models/Progress.js';
import { Post, Reply } from '../../src/models/Community.js';

export async function exerciseAccessControls(app, { admin, token }) {
  const prefix = '/api/admin/members';
  const manage = (method, path, body) => admin[method](path).set('X-CSRF-Token', token).send(body);
  const identity = { name: 'Access check', username: 'access_check', email: 'access@example.test' };
  const permissions = { reports: false, community: false };
  const created = await manage('post', prefix, { ...identity, permissions }).expect(201);
  const id = created.body.user._id;
  const path = prefix + '/' + id;
  const temporary = created.body.temporaryPassword;
  assert.ok(temporary && !created.body.user.passwordHash);
  assert.equal(created.body.user.role, 'user');
  await manage('post', path + '/reject').expect(409);
  const pending = await User.create({
    name: 'Pending',
    username: 'pending_check',
    email: 'pending@example.test',
    passwordHash: 'pending',
    accessStatus: 'pending'
  });
  await admin.get(prefix + '/' + pending.id + '/records/workouts').expect(409);
  await manage('post', prefix + '/' + pending.id + '/reject').expect(200);
  assert.equal(await User.countDocuments({ _id: pending.id }), 0);
  const profile = await admin.get(path).expect(200);
  assert.equal(profile.body.temporaryPassword, undefined);

  async function login(identifier, password, status) {
    const agent = request.agent(app);
    const guest = (await agent.get('/api/auth/session')).body;
    const result = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', guest.csrfToken)
      .send({ identifier, password })
      .expect(status);
    return { agent, csrf: result.body.csrfToken };
  }

  const first = await login(identity.username, temporary, 200);
  await first.agent.get('/api/dashboard').expect(403);
  await first.agent.get('/api/admin/overview').expect(403);
  await login(identity.username, temporary, 401);
  const permanent = 'Access-member-password-2026';
  await first.agent
    .patch('/api/users/me/password')
    .set('X-CSRF-Token', first.csrf)
    .send({ currentPassword: temporary, newPassword: permanent, consent: true })
    .expect(200);
  await login(identity.username, temporary, 401);
  await first.agent.get('/api/admin/overview').expect(403);
  await first.agent.get('/api/reports?format=json').expect(403);
  await first.agent.get('/api/community/posts').expect(403);
  const measurement = { date: '2026-12-02', metric: 'weight', value: 66, notes: '' };
  const entry = await manage('post', path + '/records/progress', measurement).expect(201);
  assert.equal(entry.body.item.userId, id);
  assert.equal((await first.agent.get('/api/progress')).body.items.length, 1);
  await manage('put', path + '/records/progress/' + entry.body.item._id, {
    ...measurement,
    value: 68
  }).expect(200);
  await admin.get(path + '/records/reports?format=json').expect(200);
  await manage('patch', path, {
    ...identity,
    permissions: { reports: true, community: true }
  }).expect(200);
  await first.agent.get('/api/reports?format=json').expect(200);

  const exercise = {
    name: 'Check catalogue',
    group: 'Arms',
    muscles: ['Biceps'],
    secondary: [],
    tools: [],
    steps: ['Check form.']
  };
  const added = await manage('post', '/api/admin/training', exercise).expect(201);
  const exercisePath = '/api/admin/training/' + added.body.id;
  assert.deepEqual(
    (await first.agent.get('/api/training/names?search=Check%20catalogue')).body.names,
    [exercise.name]
  );
  await first.agent.delete(exercisePath).set('X-CSRF-Token', first.csrf).expect(403);
  await manage('put', exercisePath, { ...exercise, name: 'Catalogue edit' }).expect(200);
  await manage('delete', exercisePath).expect(200);
  assert.equal((await first.agent.get('/api/training?search=Catalogue%20edit')).body.total, 0);
  const original = (await first.agent.get('/api/training?page=1')).body.exercises[0];
  await manage('put', '/api/admin/training/' + original.id, {
    ...exercise,
    name: 'Edited original'
  }).expect(200);
  const revised = (await first.agent.get('/api/training?search=Edited%20original')).body
    .exercises[0];
  assert.deepEqual(revised.videos, original.videos);
  await manage('delete', '/api/admin/training/' + original.id).expect(200);
  assert.equal((await first.agent.get('/api/training?search=Edited%20original')).body.total, 0);

  const ticket = await first.agent
    .post('/api/support')
    .set('X-CSRF-Token', first.csrf)
    .send({ topic: 'question', subject: 'Account question', message: 'Please review.' })
    .expect(201);
  await admin.get('/api/admin/tickets').expect(200);
  await manage('patch', '/api/admin/tickets/' + ticket.body.ticketId, {
    status: 'resolved'
  }).expect(200);
  await manage('delete', '/api/admin/tickets/' + ticket.body.ticketId).expect(200);
  const post = await Post.create({ userId: id, title: 'Check', body: 'Moderation test' });
  await Reply.create({ userId: id, postId: post._id, body: 'Example reply' });
  await manage('delete', '/api/admin/posts/' + post.id).expect(200);
  assert.equal(await Reply.countDocuments({ postId: post._id }), 0);

  await manage('post', path + '/access', { action: 'suspend' }).expect(200);
  await first.agent.get('/api/workouts').expect(401);
  await login(identity.username, permanent, 403);
  await manage('post', path + '/access', { action: 'restore' }).expect(200);
  const restored = await login(identity.username, permanent, 200);
  const replacement = await manage('post', path + '/access', { action: 'reissue' }).expect(200);
  await restored.agent.get('/api/dashboard').expect(401);
  await login(identity.username, permanent, 401);
  await User.updateOne({ _id: id }, { $set: { temporaryExpiresAt: new Date(Date.now() - 60000) } });
  await login(identity.username, replacement.body.temporaryPassword, 401);
  await manage('delete', path).expect(200);
  assert.equal(await Progress.countDocuments({ userId: id }), 0);
  const adminId = (await admin.get('/api/auth/session')).body.user._id;
  await manage('delete', prefix + '/' + adminId).expect(404);
  await admin.get('/api/admin/overview').expect(200);
}
