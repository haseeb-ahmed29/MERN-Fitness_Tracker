import request from 'supertest';
import User from '../../src/models/User.js';
import { hashPassword } from '../../src/utils/password.js';

// Fixture for exercising the same private-record contracts on an approved member.
export async function createTestAdmin(app) {
  const username = 'test_workspace_admin';
  const password = 'Local-admin-fixture-2026';
  await User.create({
    name: 'Test admin',
    username,
    email: username + '@example.com',
    passwordHash: await hashPassword(password),
    role: 'admin',
    consentAt: new Date()
  });
  const admin = request.agent(app);
  const session = await admin.get('/api/auth/session');
  const login = await admin
    .post('/api/auth/login')
    .set('X-CSRF-Token', session.body.csrfToken)
    .send({ identifier: username, password })
    .expect(200);
  return { admin, token: login.body.csrfToken };
}

export async function onboardMember(agent, name, password, operator) {
  const username = name.toLowerCase();
  const { admin, token } = operator;
  const guest = await agent.get('/api/auth/session');
  await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', guest.body.csrfToken)
    .send({ name, username, email: username + '@example.com', consent: true })
    .expect(202);
  const member = await User.findOne({ username });
  const approved = await admin
    .post('/api/admin/members/' + member.id + '/access')
    .set('X-CSRF-Token', token)
    .send({ action: 'approve', permissions: { reports: true, community: true } })
    .expect(200);
  const temporary = approved.body.temporaryPassword;
  const login = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', guest.body.csrfToken)
    .send({ identifier: username, password: temporary })
    .expect(200);
  await agent
    .patch('/api/users/me/password')
    .set('X-CSRF-Token', login.body.csrfToken)
    .send({ currentPassword: temporary, newPassword: password })
    .expect(200);
  return agent.get('/api/auth/session').expect(200);
}
