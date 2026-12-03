import { open } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { getConfig } from '../src/config/env.js';
import { connectDatabase } from '../src/config/database.js';
import { issueTemporaryPassword } from '../src/services/accountAccess.js';
import User from '../src/models/User.js';

// Local operator recovery when a first-login session or administrator password is lost.
try {
  await connectDatabase(getConfig().mongoUri);
  const user = await User.findOne({ role: 'admin' });
  if (!user) throw new Error('Start the application once to initialize the administrator.');
  const { password, fields } = await issueTemporaryPassword();
  const file = new URL(
    '../../credentials-recovery-' + randomBytes(6).toString('hex') + '.md',
    import.meta.url
  );
  const handle = await open(file, 'wx', 0o600);
  try {
    await handle.writeFile(
      '# CoreX administrator recovery\n\nUsername: `' +
        user.username +
        '`\n\nOne-time password: `' +
        password +
        '`\n\nValid for 48 hours. Change it at first sign-in.\n'
    );
  } finally {
    await handle.close();
  }
  const updated = await User.findOneAndUpdate(
    { _id: user._id, sessionVersion: user.sessionVersion },
    { $set: fields, $inc: { sessionVersion: 1 } }
  );
  if (!updated) throw new Error('Account changed during recovery. Run recovery again.');
  console.log('Administrator recovery credentials saved to ' + file.pathname.split('/').pop());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
