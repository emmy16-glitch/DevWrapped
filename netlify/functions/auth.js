import { randomBytes } from 'node:crypto';
import { cookie, setCookie, seal, session, json } from '../../lib/session.js';
import { github } from '../../lib/github.js';
import { isSecure, publicOrigin, sameOrigin } from '../../lib/http.js';

export const config = { path: '/api/auth/:action' };

function redirect(target, cookies = []) {
  const headers = new Headers({ Location: target, 'Cache-Control': 'no-store' });
  for (const value of cookies) headers.append('Set-Cookie', value);
  return new Response(null, { status: 302, headers });
}

export default async function handler(req, context) {
  const action = context.params.action;
  const url = new URL(req.url);
  const origin = publicOrigin(req);
  const secure = isSecure(req);

  try {
    if (req.method === 'GET' && action === 'me') {
      const current = session(req);
      const sessionConfigured = Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32);
      const oauthConfigured = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && sessionConfigured);
      return json({
        login: current?.login || null,
        name: current?.name || null,
        avatar: current?.avatar || (current?.login ? `https://avatars.githubusercontent.com/${current.login}?size=160` : null),
        oauthConfigured,
        sessionConfigured,
        publicLookupConfigured: Boolean(process.env.GITHUB_TOKEN),
        callbackUrl: `${origin}/api/auth/callback`,
      });
    }

    if (req.method === 'GET' && action === 'login') {
      if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET || !process.env.SESSION_SECRET) {
        return redirect('/?error=oauth-config');
      }
      const state = randomBytes(24).toString('base64url');
      const query = new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        redirect_uri: `${origin}/api/auth/callback`,
        scope: 'read:user',
        state,
      });
      return redirect(`https://github.com/login/oauth/authorize?${query}`, [setCookie('dw_state', state, 600, secure)]);
    }

    if (req.method === 'GET' && action === 'callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (!state || state !== cookie(req, 'dw_state') || !code) return redirect('/?error=oauth', [setCookie('dw_state', '', 0, secure)]);

      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${origin}/api/auth/callback`,
        }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await response.json();
      if (!response.ok || !data.access_token) throw Error('OAuth exchange failed');

      const profile = await github('/user', data.access_token);
      const sealed = seal({
        token: data.access_token,
        login: profile.login,
        avatar: profile.avatar_url || null,
        name: profile.name || profile.login,
        exp: Date.now() + 3600000,
      });

      return redirect('/?connected=1', [
        setCookie('dw_state', '', 0, secure),
        setCookie('dw_session', sealed, 3600, secure),
      ]);
    }

    if (req.method === 'POST' && action === 'logout') {
      if (!sameOrigin(req)) return json({ error: 'Invalid origin' }, 403);
      return new Response(null, {
        status: 204,
        headers: { 'Set-Cookie': setCookie('dw_session', '', 0, secure), 'Cache-Control': 'no-store' },
      });
    }
  } catch {
    return redirect('/?error=oauth', [setCookie('dw_state', '', 0, secure)]);
  }

  return json({ error: 'Not found' }, 404);
}
