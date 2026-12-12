import { getDatabase } from "@netlify/database";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getDatabase().sql`SELECT 1`;
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
