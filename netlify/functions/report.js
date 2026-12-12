import { randomBytes } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import { getReport } from '../../lib/github.js';
import { enrich } from '../../lib/intelligence.js';
import { session } from '../../lib/session.js';
import { json, sameOrigin } from '../../lib/http.js';
import { redact } from '../../lib/redact.js';

// Netlify enforces this limit at the platform edge, rather than relying on
// process-local memory inside a serverless function instance.
export const config = {
  path: '/api/report',
  method: 'POST',
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

const validLogin = value => /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(value);

export default async function handler(req) {
  if (!sameOrigin(req)) return json({ error: 'Invalid origin' }, 403);
  const length = Number(req.headers.get('content-length') || 0);
  if (length > 8192) return json({ error: 'Request is too large.' }, 413);

  let body;
  try { body = await req.json(); }
  catch { return json({ error: 'Request body must be valid JSON.' }, 400); }

  if (body.consent !== true) {
    return json({ error: 'Consent to AI analysis of your contribution summary and public repository metadata is required.' }, 400);
  }

  const signedIn = session(req);
  const login = String(body.login || signedIn?.login || '').trim();
  if (!validLogin(login)) return json({ error: 'Enter a valid GitHub username.' }, 400);

  const own = Boolean(signedIn && signedIn.login.toLowerCase() === login.toLowerCase());
  const publish = body.publish === true;
  if (publish && !own) return json({ error: 'Connect your own GitHub account to publish.' }, 403);

  const token = (own ? signedIn.token : undefined) || process.env.GITHUB_TOKEN;
  if (!token) {
    return json({ error: 'Public profile lookup needs a server-side read-only GITHUB_TOKEN, which is not configured. Connect GitHub instead, or try the demo.' }, 401);
  }

  const requested = body.visibility || {};
  const visibility = {
    projects: requested.projects !== false,
    commits: requested.commits !== false,
    skills: requested.skills !== false,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = value => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`)); }
        catch { closed = true; }
      };

      try {
        const report = await getReport(login, token, (stage, payload) => send({ type: 'stage', stage, ...payload }));
        try {
          report.ai = await enrich(report);
        } catch (error) {
          const status = Number(error?.status || 0);
          const code = String(error?.code || '');
          const message = String(error?.message || '').slice(0, 240);
          console.error('[DevWrapped] AI enrichment failed', { name: error?.name, status, code, message });
          if (status === 401 || status === 403 || /api.?key|credential|authentication/i.test(message)) {
            report.aiError = 'AI credentials are unavailable. Enable Netlify AI Gateway or configure OPENAI_API_KEY for Functions.';
          } else if (status === 402 || status === 429 || /insufficient_quota|credit balance/i.test(message)) {
            report.aiError = 'AI usage is currently rate-limited or out of credits. Check Netlify AI Gateway usage and credits.';
          } else if (status === 404) {
            report.aiError = 'The configured AI model was not found. Check AI_MODEL in your deployment settings.';
          } else {
            report.aiError = 'AI analysis could not be completed. Check the Netlify Function logs for the AI provider error. Your factual statistics, monthly chapters and repository evidence are still available.';
          }
        }
        report.connected = own;

        if (publish && signedIn) {
          try {
            const id = randomBytes(18).toString('hex');
            const publicReport = redact(report, visibility);
            const rows = await getDatabase().sql`
              INSERT INTO wrapped_reports (id, owner_login, report)
              VALUES (${id}, ${signedIn.login.toLowerCase()}, ${JSON.stringify(publicReport)}::jsonb)
              ON CONFLICT (owner_login)
              DO UPDATE SET report = EXCLUDED.report, updated_at = NOW()
              RETURNING id
            `;
            report.shareId = rows[0].id;
            report.visibility = visibility;
          } catch {
            report.publishError = 'Your report was generated, but Netlify Database could not publish it. Check that the database is provisioned and its migration has run.';
          }
        }

        send({ type: 'report', report });
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        send({ type: 'error', message: message.startsWith('GitHub') ? message : 'Could not create your report. Please retry.' });
      } finally {
        if (!closed) {
          try { controller.close(); } catch { /* client may have disconnected */ }
        }
      }
    },
    cancel() { /* GitHub requests are individually time-bounded. */ },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  });
}
