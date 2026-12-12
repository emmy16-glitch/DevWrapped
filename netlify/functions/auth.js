import { randomBytes } from 'node:crypto';
import { cookie, setCookie, seal, session, json } from '../../lib/session.js';
import { github } from '../../lib/github.js';

export const config = { path: '/api/auth/:action' };

export default async (req, context) => {
  const action = context.params.action;
  const url = new URL(req.url);
  const siteOrigin = new URL(process.env.PUBLIC_URL || url.origin).origin;
  const secure = url.protocol === 'https:';
  const redirect = (target, cookies = []) => {
    const headers = new Headers({ Location: target, 'Cache-Control': 'no-store' });
    for (const value of cookies) headers.append('Set-Cookie', value);
    return new Response(null, { status: 302, headers });
  };

  try {
    if (action === 'me' && req.method === 'GET') {
      const current = session(req);
      return json(current ? { login: current.login, avatar: current.avatar || null } : { login: null, avatar: null });
    }

    if (action === 'logout' && req.method === 'POST') {
      if (req.headers.get('origin') !== url.origin) return json({ error: 'Invalid origin.' }, 403);
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', 'Set-Cookie': setCookie('dw_session', '', 0, secure) } });
    }

    if (action === 'login' && req.method === 'GET') {
      if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET || !process.env.SESSION_SECRET) {
        return redirect('/?error=oauth-config');
      }
      const state = randomBytes(24).toString('base64url');
      const params = new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        redirect_uri: `${siteOrigin}/api/auth/callback`,
        scope: 'read:user',
        state,
      });
      return redirect(`https://github.com/login/oauth/authorize?${params}`, [setCookie('dw_state', state, 600, secure)]);
    }

    if (action === 'callback' && req.method === 'GET') {
      const state = url.searchParams.get('state');
      const code = url.searchParams.get('code');
      const savedState = cookie(req, 'dw_state');
      if (!state || !savedState || state !== savedState || !code) return redirect('/?error=oauth', [setCookie('dw_state', '', 0, secure)]);

      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${siteOrigin}/api/auth/callback`,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('OAuth token exchange failed.');
      const data = await response.json();
      if (!data.access_token) throw new Error('OAuth token exchange failed.');
      const user = await github('/user', data.access_token);
      const payload = {
        token: data.access_token,
        login: user.login,
        avatar: user.avatar_url || null,
        exp: Date.now() + 60 * 60 * 1000,
      };
      return redirect('/', [
        setCookie('dw_state', '', 0, secure),
        setCookie('dw_session', seal(payload), 3600, secure),
      ]);
    }

    return json({ error: 'Not found.' }, 404);
  } catch {
    return redirect('/?error=oauth', [setCookie('dw_state', '', 0, secure)]);
  }
};
