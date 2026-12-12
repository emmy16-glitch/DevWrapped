import { ImageResponse } from "next/og";
import { getDatabase } from "@netlify/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let login = "developer", total = 0, repos: number | null = 0, longest = 0;
  if (/^[0-9a-f]{36}$/.test(id)) {
    try {
      const rows = await getDatabase().sql`SELECT report FROM wrapped_reports WHERE id = ${id}`;
      const report = rows[0]?.report as { user?: { login?: string }; stats?: { total?: number; longest?: number }; repos?: unknown[]; visibility?: { projects?: boolean } } | undefined;
      if (report) {
        login = report.user?.login || login;
        total = Number(report.stats?.total || 0);
        repos = report.visibility?.projects === false ? null : Array.isArray(report.repos) ? report.repos.length : 0;
        longest = Number(report.stats?.longest || 0);
      }
    } catch { /* fall back to a generic share card if the database is unavailable */ }
  }

  const tile = (value: string, label: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "rgba(255,255,255,.92)", borderRadius: 32, padding: "26px 40px", minWidth: 250 }}>
      <div style={{ fontSize: 76, fontWeight: 800, color: "#2a1457" }}>{value}</div>
      <div style={{ fontSize: 28, color: "#6b52a8" }}>{label}</div>
    </div>
  );

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, background: "linear-gradient(180deg,#2a86f2 0%,#a8dcff 55%,#3fbf4e 56%,#238a3b 100%)", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", fontSize: 92, fontWeight: 800, color: "#fff4d6" }}>DevWrapped <span style={{ color: "#ffc83d", marginLeft: 22 }}>2026</span></div>
      <div style={{ fontSize: 44, color: "#2a1457", fontWeight: 700, background: "rgba(255,255,255,.85)", padding: "8px 36px", borderRadius: 40 }}>{`@${login}`}</div>
      <div style={{ display: "flex", gap: 24 }}>{tile(total.toLocaleString("en-US"), "Contributions")}{tile(repos === null ? "Hidden" : String(repos), repos === null ? "Projects hidden" : "Projects")}{tile(`${longest}d`, "Longest streak")}</div>
    </div>,
    size,
  );
}
