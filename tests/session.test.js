import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seal, session, setCookie } from '../lib/session.js';

const previous = process.env.SESSION_SECRET;
process.env.SESSION_SECRET = 'test-only-session-secret-with-more-than-32-characters';

test('session payload is encrypted and round-trips from an HTTP-only cookie', () => {
  const value = { login: 'octocat', token: 'test-token', exp: Date.now() + 60_000 };
  const sealed = seal(value);
  const req = new Request('https://example.test/', { headers: { cookie: `dw_session=${sealed}` } });
  assert.deepEqual(session(req), value);
  assert.match(setCookie('dw_session', sealed, 60), /HttpOnly/);
  assert.match(setCookie('dw_session', sealed, 60), /Secure/);
});

test('expired or tampered session cookies are rejected', () => {
  const expired = seal({ login: 'octocat', exp: Date.now() - 1000 });
  const expiredReq = new Request('https://example.test/', { headers: { cookie: `dw_session=${expired}` } });
  assert.equal(session(expiredReq), null);
  const tampered = `${expired.slice(0, -2)}aa`;
  const tamperedReq = new Request('https://example.test/', { headers: { cookie: `dw_session=${tampered}` } });
  assert.equal(session(tamperedReq), null);
});

test.after(() => {
  if (previous === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = previous;
});
