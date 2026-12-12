import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export const cookie = (req, name) => req.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1);

export function setCookie(name, value, age, secure = true) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax;${secure ? ' Secure;' : ''} Max-Age=${age}`;
}

function key() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw Error('SESSION_SECRET must be at least 32 characters.');
  }
  return createHash('sha256').update(process.env.SESSION_SECRET).digest();
}

export function seal(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

export function session(req) {
  try {
    const raw = Buffer.from(cookie(req, 'dw_session') || '', 'base64url');
    if (raw.length < 29) return null;
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const value = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]));
    return value.exp > Date.now() ? value : null;
  } catch {
    return null;
  }
}

export const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
