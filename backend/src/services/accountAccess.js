import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import User from '../models/User.js';
import { hashPassword } from '../utils/password.js';

export async function issueTemporaryPassword() {
  const password = randomBytes(18).toString('base64url');
  return {
    password,
    fields: {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      temporaryUsed: false,
      temporaryExpiresAt: new Date(Date.now() + 48 * 3600000)
    }
  };
}

export async function ensureAdministrator() {
  if (await User.exists({ role: 'admin' })) return;
  const adminFile = new URL('../../data/administrator.json', import.meta.url);
  if (!existsSync(adminFile)) return;
  const identity = JSON.parse(await readFile(adminFile, 'utf8'));
  try {
    await User.create({
      ...identity,
      role: 'admin',
      accessStatus: 'active',
      mustChangePassword: true
    });
  } catch (error) {
    // Two API processes may be starting against the same database.
    if (error.code !== 11000 || !(await User.exists({ role: 'admin' }))) throw error;
  }
}
