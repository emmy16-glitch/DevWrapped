import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/auth.js';

const keys = ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'SESSION_SECRET', 'GITHUB_TOKEN'];
const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

async function authStatus() {
  const response = await handler(
    new Request('https://devwrapped.example/api/auth/me'),
    { params: { action: 'me' } },
  );
  assert.equal(response.status, 200);
  return response.json();
}

test('auth status explains when GitHub OAuth is not configured without exposing secrets', async () => {
  for (const key of keys) delete process.env[key];
  const status = await authStatus();
  assert.equal(status.login, null);
  assert.equal(status.oauthConfigured, false);
  assert.equal(status.sessionConfigured, false);
  assert.equal(status.publicLookupConfigured, false);
  assert.equal(Object.hasOwn(status, 'token'), false);
  assert.equal(Object.hasOwn(status, 'clientSecret'), false);
});

test('auth status reports configured OAuth and public lookup capabilities', async () => {
  process.env.GITHUB_CLIENT_ID = 'test-client-id';
  process.env.GITHUB_CLIENT_SECRET = 'test-client-secret';
  process.env.SESSION_SECRET = 'a-session-secret-that-is-at-least-thirty-two-characters';
  process.env.GITHUB_TOKEN = 'test-read-only-token';
  const status = await authStatus();
  assert.equal(status.oauthConfigured, true);
  assert.equal(status.sessionConfigured, true);
  assert.equal(status.publicLookupConfigured, true);
  assert.equal(status.login, null);
});

after(() => {
  for (const key of keys) {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  }
});
