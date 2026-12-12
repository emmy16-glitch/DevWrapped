import { getDatabase } from '@netlify/database';
import { shell } from '../../lib/shell.js';

export const config = { path: '/wrapped/:id' };

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export default async (req, context) => {
  const id = context.params.id;
  if (!/^[0-9a-f]{36}$/.test(id)) return new Response('Report not found.', { status: 404 });
  try {
    const rows = await getDatabase().sql`SELECT report FROM wrapped_reports WHERE id = ${id}`;
    if (!rows.length) return new Response('Report not found.', { status: 404 });
    const report = rows[0].report;
    const origin = new URL(process.env.PUBLIC_URL || new URL(req.url).origin).origin;
    const link = `${origin}/wrapped/${id}`;
    const image = `${origin}/social-preview.png`;
    const title = `@${report.user.login} — DevWrapped 2026`;
    const repoCount = report.publicSummary?.repositories ?? report.repos?.length ?? 0;
    const description = `${Number(report.stats?.total || 0).toLocaleString('en-US')} contributions · ${repoCount} repositories · Explore the interactive developer journey.`;
    const meta = `
      <meta property="og:url" content="${esc(link)}">
      <meta property="og:image" content="${esc(image)}">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
      <meta property="og:image:alt" content="DevWrapped 2026 developer year in review">
      <meta name="twitter:title" content="${esc(title)}">
      <meta name="twitter:description" content="${esc(description)}">
      <meta name="twitter:image" content="${esc(image)}">
      <link rel="canonical" href="${esc(link)}">
    `;
    const html = shell
      .replace(/<title>[^<]+<\/title>/, `<title>${esc(title)}</title>`)
      .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}">`)
      .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(description)}">`)
      .replace('</head>', `${meta}\n</head>`);
    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://avatars.githubusercontent.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      },
    });
  } catch {
    return new Response('Public report is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
