import { randomBytes } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import { getReport } from '../../lib/github.js';
import { enrich } from '../../lib/intelligence.js';
import { session, json } from '../../lib/session.js';

export const config = { path: '/api/report', method: 'POST', rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] } };

export default async req => {
  if (req.headers.get('origin') !== new URL(req.url).origin) return json({ error: 'Invalid origin' }, 403);
  const length = Number(req.headers.get('content-length') || 0);
  if (length > 8192) return json({ error: 'Request is too large.' }, 413);

  let body;
  try { body = await req.json(); }
  catch { return json({ error: 'Request body must be valid JSON.' }, 400); }

  if (body.consent !== true) return json({ error: 'Consent to AI analysis of your contribution summary and public repository metadata is required.' }, 400);
  const signedIn = session(req);
  const login = String(body.login || signedIn?.login || '').trim();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(login)) return json({ error: 'Enter a valid GitHub username.' }, 400);

  const token = signedIn?.token || process.env.GITHUB_TOKEN;
  if (!token) return json({ error: 'Connect GitHub first, or try the sample report.' }, 401);
  const publish = body.publish === true;
  if (publish && (!signedIn || signedIn.login.toLowerCase() !== login.toLowerCase())) {
    return json({ error: 'Connect your own GitHub account to publish.' }, 403);
  }

  try {
    const report = await getReport(login, token);
    try { report.ai = await enrich(report); }
    catch { report.aiError = 'AI analysis is temporarily unavailable. Your factual statistics and repository evidence are still available.'; }

    if (publish) {
      try {
        const database = getDatabase();
        const id = randomBytes(18).toString('hex');
        const rows = await database.sql`INSERT INTO wrapped_reports(id, owner_login, report) VALUES(${id}, ${signedIn.login.toLowerCase()}, ${JSON.stringify(report)}::jsonb) ON CONFLICT(owner_login) DO UPDATE SET report = EXCLUDED.report, updated_at = NOW() RETURNING id`;
        report.shareId = rows[0].id;
      } catch {
        report.publishError = 'Your report was generated, but the database could not publish it. Check that Netlify Database is provisioned and its migration has run.';
      }
    }

    return json(report);
  } catch (error) {
    const message = error.message || '';
    if (message.startsWith('GitHub')) return json({ error: message }, 502);
    return json({ error: 'Could not create your report. Please retry.' }, 502);
  }
};
