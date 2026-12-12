import { randomBytes } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import { getReport } from '../../lib/github.js';
import { enrich } from '../../lib/intelligence.js';
import { session, json } from '../../lib/session.js';
import { redactReport } from '../../lib/redact.js';

export const config = {
  path: '/api/report',
  method: 'POST',
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

async function readJsonLimited(request, maxBytes = 8192) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
  if (!request.body) throw Object.assign(new Error('Request body is required.'), { status: 400 });
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw Object.assign(new Error('Request is too large.'), { status: 413 });
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
}

export default async (req) => {
  const url = new URL(req.url);
  if (req.headers.get('origin') !== url.origin) return json({ error: 'Invalid origin.' }, 403);

  let body;
  try { body = await readJsonLimited(req); }
  catch (error) { return json({ error: error.message }, error.status || 400); }

  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Request body must be a JSON object.' }, 400);

  const signedIn = session(req);
  const login = String(body.login || signedIn?.login || '').trim();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(login)) return json({ error: 'Enter a valid GitHub username.' }, 400);

  // OAuth sessions can analyse any public profile; publishing remains owner-only.
  const token = signedIn?.token || process.env.GITHUB_TOKEN;
  if (!token) return json({ error: 'Connect GitHub first, or configure a read-only GITHUB_TOKEN for public profile lookups.' }, 401);

  const publish = body.publish === true;
  const isOwner = Boolean(signedIn && signedIn.login.toLowerCase() === login.toLowerCase());
  if (publish && !isOwner) return json({ error: 'Connect your own GitHub account to publish.' }, 403);
  const consent = body.consent === true;
  const visibility = {
    projects: body.visibility?.projects !== false,
    commits: body.visibility?.commits === true && body.visibility?.projects !== false,
    skills: body.visibility?.skills !== false,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)); }
        catch { closed = true; }
      };
      try {
        const report = await getReport(login, token, (stage, details = {}) => send({ type: 'stage', stage, ...details }));
        report.connected = isOwner;
        report.aiConsent = consent;

        if (consent) {
          try { report.ai = await enrich(report); }
          catch (error) {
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
              report.aiError = 'AI analysis could not be completed. Check the Netlify Function logs for the AI provider error. Your factual statistics and repository evidence are still available.';
            }
          }
        }

        if (publish) {
          try {
            const publicReport = redactReport(report, visibility);
            const id = randomBytes(18).toString('hex');
            const database = getDatabase();
            const rows = await database.sql`
              INSERT INTO wrapped_reports(id, owner_login, report)
              VALUES(${id}, ${signedIn.login.toLowerCase()}, ${JSON.stringify(publicReport)}::jsonb)
              ON CONFLICT(owner_login) DO UPDATE
              SET report = EXCLUDED.report, updated_at = NOW()
              RETURNING id
            `;
            report.shareId = rows[0].id;
            report.visibility = visibility;
          } catch {
            report.publishError = 'Your report was generated, but publishing failed. Check that the Netlify Database is provisioned and its migration has run.';
          }
        }

        send({ type: 'report', report });
      } catch (error) {
        const message = error?.message || '';
        const safe = message.startsWith('GitHub') || message === 'GitHub user not found.'
          ? message
          : 'Could not create your report. Please retry.';
        send({ type: 'error', message: safe });
      } finally {
        if (!closed) {
          try { controller.close(); } catch { /* client disconnected */ }
        }
      }
    },
    cancel() { /* the client may leave while GitHub is still processing */ },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
