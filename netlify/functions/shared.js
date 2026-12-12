import { getDatabase } from '@netlify/database';
import { session, json } from '../../lib/session.js';

export const config = { path: '/api/shared/:id' };

export default async (req, context) => {
  const id = context.params.id;
  if (!/^[0-9a-f]{36}$/.test(id)) return json({ error: 'Report not found.' }, 404);
  try {
    const database = getDatabase();
    if (req.method === 'DELETE') {
      const current = session(req);
      if (!current || req.headers.get('origin') !== new URL(req.url).origin) return json({ error: 'Forbidden.' }, 403);
      const rows = await database.sql`
        DELETE FROM wrapped_reports
        WHERE id = ${id} AND owner_login = ${current.login.toLowerCase()}
        RETURNING id
      `;
      return rows.length ? json({ deleted: true }) : json({ error: 'Report not found.' }, 404);
    }
    if (req.method !== 'GET') return json({ error: 'Method not allowed.' }, 405);
    const rows = await database.sql`SELECT report FROM wrapped_reports WHERE id = ${id}`;
    return rows.length ? json({ ...rows[0].report, shareId: id }) : json({ error: 'Report not found.' }, 404);
  } catch {
    return json({ error: 'Shared reports are temporarily unavailable.' }, 503);
  }
};
