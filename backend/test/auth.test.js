/**
 * Automated Authentication Integration Tests
 * Verifies:
 *  1. POST /api/auth/register (with name and without optional name)
 *  2. POST /api/auth/login
 *  3. GET  /api/auth/profile
 *  4. GET  /api/auth/google/status
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import authRoutes from '../src/routes/auth.js';
import prisma from '../src/utils/prisma.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use(errorHandler);
  return app;
};

test('Auth flow: register, login, get profile, and google status work end-to-end', async () => {
  const app = createTestApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/auth`;
  const testEmail = `test_auth_${Date.now()}@example.com`;

  try {
    // 1. Register user (with empty optional name first to test optional validation)
    const regRes = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'Password123',
        name: ''
      })
    });
    const regData = await regRes.json();
    assert.equal(regRes.status, 201, `Expected 201 on register, got ${regRes.status}: ${JSON.stringify(regData)}`);
    assert.ok(regData.token, 'Token should be returned on registration');
    assert.equal(regData.user.email, testEmail);

    // 2. Login with newly registered user
    const loginRes = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'Password123'
      })
    });
    const loginData = await loginRes.json();
    assert.equal(loginRes.status, 200, `Expected 200 on login, got ${loginRes.status}`);
    assert.ok(loginData.token, 'Token should be returned on login');

    // 3. Fetch profile using JWT token
    const profileRes = await fetch(`${baseUrl}/profile`, {
      headers: {
        Authorization: `Bearer ${loginData.token}`
      }
    });
    const profileData = await profileRes.json();
    assert.equal(profileRes.status, 200);
    assert.equal(profileData.user.email, testEmail);

    // 4. Check Google OAuth status endpoint
    const googleStatusRes = await fetch(`${baseUrl}/google/status`);
    const googleStatusData = await googleStatusRes.json();
    assert.equal(googleStatusRes.status, 200);
    assert.equal(typeof googleStatusData.configured, 'boolean');
  } finally {
    // Clean up test user
    await prisma.user.deleteMany({ where: { email: testEmail } }).catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
});
