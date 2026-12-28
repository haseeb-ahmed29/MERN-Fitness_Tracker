import User from '../models/User.js';
import AuthToken from '../models/AuthToken.js';
import { ApiError } from '../utils/errors.js';
import { hashPassword, verifyPassword, randomToken, tokenHash } from '../utils/password.js';
import { isOriginAllowed } from '../middleware/auth.js';
import { accountSetupEmail, passwordResetEmail } from '../services/emailTemplates.js';
import { issueTemporaryPassword } from '../services/accountAccess.js';
import { resolveEmailAppUrl } from '../config/env.js';

export function publicUser(user) {
  const data = user.toObject ? user.toObject() : { ...user };
  delete data.passwordHash;
  delete data.sessionVersion;
  delete data.emailVerifiedAt;
  delete data.__v;
  delete data.temporaryUsed;
  delete data.temporaryExpiresAt;
  data.avatarUrl = data.avatar?.publicId
    ? '/api/users/' + data._id + '/avatar?v=' + data.avatar.version
    : '';
  delete data.avatar;
  return data;
}

async function signInSession(req, user) {
  await new Promise((resolve, reject) =>
    req.session.regenerate((error) => (error ? reject(error) : resolve()))
  );
  req.session.userId = user._id.toString();
  req.session.version = user.sessionVersion;
  req.session.csrfToken = randomToken();
  await new Promise((resolve, reject) =>
    req.session.save((error) => (error ? reject(error) : resolve()))
  );
}

export function authController({ config, email }) {
  async function issueToken(user, purpose) {
    const token = randomToken();
    await AuthToken.findOneAndUpdate(
      { userId: user._id, purpose },
      {
        digest: tokenHash(token),
        expiresAt: new Date(Date.now() + (purpose === 'reset' ? 30 : 1440) * 60000),
        sessionVersion: user.sessionVersion,
        email: user.email
      },
      { upsert: true }
    );
    return token;
  }
  return {
    session: async (req, res) => {
      if (!req.session.csrfToken) req.session.csrfToken = randomToken();
      let user = req.session.userId ? await User.findById(req.session.userId) : null;
      if (user && (user.accessStatus !== 'active' || user.sessionVersion !== req.session.version)) user = null;
      if (req.session.userId && !user) {
        delete req.session.userId;
        delete req.session.version;
      }
      res.json({
        user: user ? publicUser(user) : null,
        csrfToken: req.session.csrfToken,
        services: {
          email: email.enabled,
          media: Boolean(
            config.cloudinary.cloud_name &&
              config.cloudinary.api_key &&
              config.cloudinary.api_secret
          )
        }
      });
    },
    register: async (req, res) => {
      email.requireConfigured();
      const { name, username, email: address } = req.body;
      const { fields } = await issueTemporaryPassword();
      let user;
      try {
        user = await User.create({
          name,
          username,
          email: address,
          ...fields,
          consentAt: new Date(),
          role: 'user',
          accessStatus: 'active',
          permissions: { reports: true, community: true }
        });
        const token = await issueToken(user, 'setup');
        const requestOrigin = req.headers.origin;
        const appUrl = resolveEmailAppUrl(
          requestOrigin && isOriginAllowed(requestOrigin, config.clientUrl, config.nodeEnv, config.port)
            ? requestOrigin
            : config.clientUrl
        );
        const setupMail = accountSetupEmail({
          name: user.name,
          username: user.username,
          setupUrl: appUrl + '/set-password?token=' + token,
          expiresHours: 24
        });
        await email.send(user.email, setupMail.subject, setupMail);
      } catch (error) {
        if (user) {
          await AuthToken.deleteMany({ userId: user._id, purpose: 'setup' }).catch(() => {});
          await User.deleteOne({ _id: user._id }).catch(() => {});
        }
        if (error?.code === 11000 || error instanceof ApiError) throw error;
        console.error('Registration setup email could not be delivered:', error?.message || error);
        throw new ApiError(502, 'We could not send your access email right now. Please try again in a moment.');
      }
      res.status(201).json({
        message: 'Registration successful',
        email: user.email,
        detail: 'Check your email for your login access link to set your password.'
      });
    },
    verifySetupToken: async (req, res) => {
      const rawToken = String(req.query.token || '');
      if (!/^[a-f0-9]{64}$/.test(rawToken))
        throw new ApiError(400, 'This setup link is invalid or incomplete.');
      const record = await AuthToken.findOne({
        digest: tokenHash(rawToken),
        purpose: 'setup',
        expiresAt: { $gt: new Date() }
      });
      if (!record)
        throw new ApiError(400, 'This setup link is invalid or expired.');
      const user = await User.findOne({
        _id: record.userId,
        sessionVersion: record.sessionVersion,
        accessStatus: 'active'
      });
      if (!user) throw new ApiError(400, 'This setup link is no longer valid.');
      res.json({ name: user.name, username: user.username, email: user.email });
    },
    setupAccount: async (req, res) => {
      const { token: rawToken, password, username, email: newEmail } = req.body;
      const digest = tokenHash(rawToken);
      const tokenRecord = await AuthToken.findOne({
        digest,
        purpose: 'setup',
        expiresAt: { $gt: new Date() }
      });
      if (!tokenRecord)
        throw new ApiError(400, 'This setup link is invalid or expired.');
      const user = await User.findOne({
        _id: tokenRecord.userId,
        sessionVersion: tokenRecord.sessionVersion,
        accessStatus: 'active'
      });
      if (!user) throw new ApiError(400, 'This setup link is no longer valid.');
      if (username && username !== user.username) {
        const taken = await User.exists({ username, _id: { $ne: user._id } });
        if (taken) throw new ApiError(409, 'That username is already in use. Choose a different one.');
      }
      if (newEmail && newEmail !== user.email) {
        const taken = await User.exists({ email: newEmail, _id: { $ne: user._id } });
        if (taken) throw new ApiError(409, 'That email address is already in use. Choose a different one.');
      }
      const consumed = await AuthToken.findOneAndDelete({
        _id: tokenRecord._id,
        digest,
        expiresAt: { $gt: new Date() }
      });
      if (!consumed)
        throw new ApiError(400, 'This setup link has already been used or expired.');
      const passwordHash = await hashPassword(password);
      const updated = await User.findOneAndUpdate(
        { _id: user._id, sessionVersion: tokenRecord.sessionVersion, accessStatus: 'active' },
        {
          $set: {
            passwordHash,
            mustChangePassword: false,
            temporaryUsed: false,
            ...(username ? { username } : {}),
            ...(newEmail ? { email: newEmail } : {})
          },
          $unset: { temporaryExpiresAt: '' },
          $inc: { sessionVersion: 1 }
        },
        { new: true }
      );
      if (!updated) throw new ApiError(400, 'This setup link is no longer valid.');
      await signInSession(req, updated);
      res.json({
        user: publicUser(updated),
        csrfToken: req.session.csrfToken,
        message: 'Account setup complete. Welcome to CoreX!'
      });
    },
    login: async (req, res) => {
      const identifier = req.body.identifier.trim().toLowerCase();
      let user = await User.findOne({
        $or: [{ email: identifier }, { username: identifier }]
      }).select('+passwordHash');
      if (!user || !(await verifyPassword(req.body.password, user.passwordHash)))
        throw new ApiError(401, 'Email, username or password is incorrect.');
      if (user.accessStatus !== 'active')
        throw new ApiError(403, 'Your account is not active. Contact your administrator.');
      if (user.mustChangePassword) {
        const eligible = {
          _id: user._id, sessionVersion: user.sessionVersion, accessStatus: 'active',
          mustChangePassword: true, temporaryUsed: false
        };
        if (user.temporaryExpiresAt) eligible.temporaryExpiresAt = { $gt: new Date() };
        user = await User.findOneAndUpdate(eligible, { $set: { temporaryUsed: true } }, { new: true });
        if (!user) throw new ApiError(401, 'This one-time password was used or expired. Request a new one.');
      }
      await signInSession(req, user);
      res.json({ user: publicUser(user), csrfToken: req.session.csrfToken });
    },
    logout: async (req, res) => {
      await new Promise((resolve, reject) =>
        req.session.destroy((error) => (error ? reject(error) : resolve()))
      );
      res.clearCookie('corex.sid', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: config.nodeEnv === 'production' && config.clientUrl.startsWith('https://')
      });
      res.json({ message: 'Signed out.' });
    },
    forgot: async (req, res) => {
      email.requireConfigured();
      const user = await User.findOne({ email: req.body.email });
      if (user && user.accessStatus === 'active' && !user.mustChangePassword) {
        const token = await issueToken(user, 'reset');
        const requestOrigin = req.headers.origin;
        const appUrl = resolveEmailAppUrl(
          requestOrigin && isOriginAllowed(requestOrigin, config.clientUrl, config.nodeEnv, config.port)
            ? requestOrigin
            : config.clientUrl
        );
        const resetMail = passwordResetEmail({
          name: user.name,
          resetUrl: appUrl + '/reset-password?token=' + token,
          expiresMinutes: 30
        });
        try {
          await email.send(user.email, resetMail.subject, resetMail);
        } catch (error) {
          console.error('Password reset email could not be delivered:', error?.message || error);
        }
      }
      res.json({ message: 'If an account matches that email, a reset link has been sent.' });
    },
    reset: async (req, res) => {
      const passwordHash = await hashPassword(req.body.password);
      const token = await AuthToken.findOneAndDelete({
        digest: tokenHash(req.body.token),
        purpose: 'reset',
        expiresAt: { $gt: new Date() }
      });
      if (!token)
        throw new ApiError(400, 'This reset link is invalid or expired. Request a new one.');
      const user = await User.findOneAndUpdate(
        { _id: token.userId, sessionVersion: token.sessionVersion, email: token.email },
        { $set: { passwordHash }, $inc: { sessionVersion: 1 } }
      );
      if (!user) throw new ApiError(400, 'This reset link is no longer valid.');
      res.json({ message: 'Password updated. Sign in with your new password.' });
    }
  };
}
