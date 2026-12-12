import { SHORT, timelineHighlights, archetype } from "../../lib/chapters.js";
import type { Report } from "./types";

export type Theme = "classic" | "night" | "cyber" | "forest" | "sunset";
export type Format = "square" | "story" | "landscape";
export type Kind = "summary" | "stats" | "skills" | "projects" | "timeline";
export type StatKey = "contributions" | "commits" | "pullRequests" | "issues" | "reviews" | "repos" | "activeDays" | "streak" | "stars";

export const SIZES: Record<Format, [number, number]> = { square: [1080, 1080], story: [1080, 1920], landscape: [1200, 630] };
export const THEMES: { id: Theme; label: string }[] = [
  { id: "classic", label: "Classic" }, { id: "night", label: "Night" }, { id: "cyber", label: "Cyber" }, { id: "forest", label: "Forest" }, { id: "sunset", label: "Sunset" },
];
export const KINDS: { id: Kind; label: string }[] = [
  { id: "summary", label: "Wrapped summary" }, { id: "stats", label: "Developer statistics" }, { id: "skills", label: "Skills & technologies" }, { id: "projects", label: "Featured projects" }, { id: "timeline", label: "Timeline highlights" },
];
export const STAT_LABELS: Record<StatKey, string> = { contributions: "Contributions", commits: "Commits", pullRequests: "Pull requests", issues: "Issues", reviews: "Reviews", repos: "Repositories", activeDays: "Active days", streak: "Longest streak", stars: "Current stars" };

type Palette = { sky: [string, string]; hills: [string, string]; panel: string; ink: string; sub: string; accent: string; tile: string; deco: "sun" | "moon" | "city" | "pines" | "sunset" };
const PALETTES: Record<Theme, Palette> = {
  classic: { sky: ["#2a86f2", "#a8dcff"], hills: ["#3fbf4e", "#238a3b"], panel: "rgba(255,255,255,.88)", ink: "#2a1457", sub: "#6b52a8", accent: "#ff2f9c", tile: "rgba(237,230,255,.95)", deco: "sun" },
  night: { sky: ["#0c0f3a", "#3b2a8c"], hills: ["#2c2f7a", "#171a4d"], panel: "rgba(20,18,64,.82)", ink: "#f4f0ff", sub: "#b9acff", accent: "#ffd34d", tile: "rgba(255,255,255,.1)", deco: "moon" },
  cyber: { sky: ["#12002e", "#3a0a6b"], hills: ["#0a2a4a", "#061a33"], panel: "rgba(10,6,38,.82)", ink: "#e9fbff", sub: "#7ff0ff", accent: "#ff3df0", tile: "rgba(0,240,255,.1)", deco: "city" },
  forest: { sky: ["#bfe9c9", "#f2fbd6"], hills: ["#2e8b57", "#14532d"], panel: "rgba(250,255,244,.9)", ink: "#12361f", sub: "#3f7a53", accent: "#e8892b", tile: "rgba(214,240,205,.95)", deco: "pines" },
  sunset: { sky: ["#ff7a59", "#ffd28a"], hills: ["#8e3a8f", "#4b1f6b"], panel: "rgba(255,246,236,.9)", ink: "#4a1a4a", sub: "#9a4d7a", accent: "#d6246e", tile: "rgba(255,226,200,.95)", deco: "sunset" },
};

export type CardOptions = { format: Format; theme: Theme; kind: Kind; stats: StatKey[]; showAvatar: boolean; showName: boolean; glow: boolean; frame: boolean; avatar: HTMLImageElement | null; url: string };

export function statValues(r: Report): Record<StatKey, { value: string; label: string }> {
  const f = (n: number) => Number(n || 0).toLocaleString("en-US");
  return {
    contributions: { value: f(r.stats.total), label: STAT_LABELS.contributions },
    commits: { value: f(r.counts.commits), label: STAT_LABELS.commits },
    pullRequests: { value: f(r.counts.pullRequests), label: STAT_LABELS.pullRequests },
    issues: { value: f(r.counts.issues), label: STAT_LABELS.issues },
    reviews: { value: f(r.counts.reviews), label: STAT_LABELS.reviews },
    repos: { value: r.visibility?.projects === false ? "Hidden" : f(r.repos.length), label: r.visibility?.projects === false ? "Projects hidden" : STAT_LABELS.repos },
    activeDays: { value: f(r.stats.active), label: STAT_LABELS.activeDays },
    streak: { value: `${f(r.stats.longest)}d`, label: STAT_LABELS.streak },
    stars: { value: r.visibility?.projects === false ? "Hidden" : f(r.repos.reduce((a, x) => a + (x.stars || 0), 0)), label: r.visibility?.projects === false ? "Project stars hidden" : STAT_LABELS.stars },
  };
}

export function loadAvatar(url: string | null | undefined): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

type Ctx = CanvasRenderingContext2D;
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
let FONT = "system-ui, sans-serif";
const font = (c: Ctx, size: number, weight = 700) => { c.font = `${weight} ${Math.round(size)}px ${FONT}`; };
function fit(c: Ctx, text: string, maxW: number, size: number, weight = 700, min = 18) {
  let s = size;
  font(c, s, weight);
  while (c.measureText(text).width > maxW && s > min) { s -= 2; font(c, s, weight); }
  let t = text;
  while (c.measureText(t).width > maxW && t.length > 2) t = t.slice(0, -2);
  return t === text ? text : t + "…";
}

function mascot(c: Ctx, cx: number, cy: number, r: number) {
  c.fillStyle = "#15111c";
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * r * 0.85, cy - r * 0.2); c.lineTo(cx + s * r * 0.8, cy - r * 1.0); c.lineTo(cx + s * r * 0.25, cy - r * 0.75); c.fill(); }
  c.beginPath(); c.ellipse(cx, cy, r, r * 0.88, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff4e6"; c.beginPath(); c.ellipse(cx, cy + r * 0.18, r * 0.62, r * 0.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#15111c";
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * r * 0.3, cy - r * 0.05, r * 0.1, r * 0.14, 0, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = "#15111c"; c.lineWidth = r * 0.05; c.lineCap = "round"; c.beginPath(); c.arc(cx, cy + r * 0.22, r * 0.12, 0.2, Math.PI - 0.2); c.stroke();
}

function avatar(c: Ctx, o: CardOptions, cx: number, cy: number, r: number, p: Palette) {
  if (o.glow) { const g = c.createRadialGradient(cx, cy, r, cx, cy, r * 1.7); g.addColorStop(0, "rgba(255,120,220,.55)"); g.addColorStop(1, "rgba(255,120,220,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 1.7, 0, Math.PI * 2); c.fill(); }
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = "#cdbbff"; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (o.avatar) c.drawImage(o.avatar, cx - r, cy - r, r * 2, r * 2); else mascot(c, cx, cy + r * 0.05, r * 0.72);
  c.restore();
  c.lineWidth = Math.max(6, r * 0.07); c.strokeStyle = p.accent; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
}

function scene(c: Ctx, w: number, h: number, p: Palette) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p.sky[0]); g.addColorStop(1, p.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save();
  if (p.deco === "moon" || p.deco === "city") {
    c.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 70; i++) { const x = (i * 193) % w, y = ((i * 97) % (h * 0.6)); c.globalAlpha = 0.3 + ((i * 7) % 6) / 10; c.beginPath(); c.arc(x, y, 1.5 + (i % 3), 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  if (p.deco === "moon") { c.fillStyle = "#fff6c8"; c.beginPath(); c.arc(w * 0.84, h * 0.12, w * 0.05, 0, 7); c.fill(); c.fillStyle = p.sky[0]; c.beginPath(); c.arc(w * 0.86, h * 0.105, w * 0.045, 0, 7); c.fill(); }
  if (p.deco === "sun" || p.deco === "sunset") { const sx = w * 0.18, sy = h * (p.deco === "sunset" ? 0.62 : 0.1); const sg = c.createRadialGradient(sx, sy, 0, sx, sy, w * 0.3); sg.addColorStop(0, "rgba(255,244,170,.95)"); sg.addColorStop(0.3, "rgba(255,230,120,.5)"); sg.addColorStop(1, "rgba(255,230,120,0)"); c.fillStyle = sg; c.fillRect(0, 0, w, h); c.fillStyle = "#fff3a8"; c.beginPath(); c.arc(sx, sy, w * 0.045, 0, 7); c.fill(); }
  if (p.deco === "city") { c.fillStyle = "rgba(0,240,255,.16)"; for (let i = 0; i < 14; i++) { const bw = w / 14, bh = h * (0.12 + ((i * 37) % 17) / 100); c.fillRect(i * bw + 4, h * 0.72 - bh, bw - 8, bh); } }
  c.restore();
  for (let k = 0; k < 2; k++) {
    c.fillStyle = p.hills[k]; c.beginPath(); c.moveTo(0, h);
    const base = h * (0.86 - k * 0.05);
    c.lineTo(0, base); c.bezierCurveTo(w * 0.25, base - h * 0.07, w * 0.5, base + h * 0.04, w * 0.75, base - h * 0.04); c.bezierCurveTo(w * 0.9, base - h * 0.07, w, base - h * 0.02, w, base); c.lineTo(w, h); c.fill();
  }
  if (p.deco === "pines") { c.fillStyle = "rgba(15,70,40,.7)"; for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9), b = h * 0.9, s = w * 0.035 * (1 + (i % 3) * 0.4); c.beginPath(); c.moveTo(x, b - s * 3.4); c.lineTo(x + s, b); c.lineTo(x - s, b); c.fill(); } }
  // golden path
  c.strokeStyle = "rgba(255,213,110,.9)"; c.lineWidth = w * 0.018; c.lineCap = "round"; c.beginPath(); c.moveTo(w * 0.42, h); c.bezierCurveTo(w * 0.5, h * 0.94, w * 0.4, h * 0.9, w * 0.55, h * 0.86); c.stroke();
}

function tiles(c: Ctx, items: { value: string; label: string }[], x: number, y: number, w: number, cols: number, rowH: number, gap: number, p: Palette, vs: number) {
  const tw = (w - gap * (cols - 1)) / cols;
  items.forEach((it, i) => {
    const tx = x + (i % cols) * (tw + gap), ty = y + Math.floor(i / cols) * (rowH + gap);
    c.fillStyle = p.tile; rr(c, tx, ty, tw, rowH, rowH * 0.22); c.fill();
    c.fillStyle = p.ink; c.textAlign = "center"; c.textBaseline = "alphabetic";
    const v = fit(c, it.value, tw - 24, vs, 800, 20); c.fillText(v, tx + tw / 2, ty + rowH * 0.56);
    c.fillStyle = p.sub; font(c, vs * 0.4, 600); c.fillText(fit(c, it.label, tw - 20, vs * 0.4, 600, 14), tx + tw / 2, ty + rowH * 0.84);
  });
  c.textAlign = "left";
  return y + Math.ceil(items.length / cols) * (rowH + gap) - gap;
}

function chips(c: Ctx, labels: string[], x: number, y: number, w: number, size: number, p: Palette, maxRows = 3) {
  font(c, size, 700);
  let cx = x, cy = y, row = 1;
  for (const l of labels) {
    const cw = c.measureText(l).width + size * 1.1;
    if (cx + cw > x + w) { row++; if (row > maxRows) break; cx = x; cy += size * 2; }
    c.fillStyle = p.tile; rr(c, cx, cy, cw, size * 1.6, size * 0.8); c.fill();
    c.fillStyle = p.ink; c.textBaseline = "middle"; c.fillText(l, cx + size * 0.55, cy + size * 0.82); c.textBaseline = "alphabetic";
    cx += cw + size * 0.4;
  }
  return cy + size * 1.6;
}

export function drawCard(canvas: HTMLCanvasElement, r: Report, o: CardOptions) {
  const [w, h] = SIZES[o.format];
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) return;
  FONT = (getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "").trim() || "system-ui, sans-serif";
  const p = PALETTES[o.theme];
  const land = o.format === "landscape";
  const s = land ? 0.62 : o.format === "square" ? 0.92 : 1;
  scene(c, w, h, p);
  if (o.frame) { c.lineWidth = 10; c.strokeStyle = "rgba(255,255,255,.85)"; rr(c, 18, 18, w - 36, h - 36, 40); c.stroke(); }
  const pad = land ? 44 : 64;
  c.textBaseline = "alphabetic";

  // Brand
  font(c, 54 * s, 800); c.lineJoin = "round"; c.lineWidth = 12 * s; c.strokeStyle = "#4b1fa8"; c.fillStyle = "#fff4d6"; c.textAlign = land ? "left" : "center";
  const bx = land ? pad : w / 2, by = pad + 48 * s;
  c.strokeText("DevWrapped", bx, by); c.fillText("DevWrapped", bx, by);
  const yw = c.measureText("DevWrapped").width;
  font(c, 40 * s, 800); c.strokeStyle = "#4b1fa8"; c.lineWidth = 9 * s; c.fillStyle = "#ffc83d";
  const yx = land ? bx + yw + 18 * s : bx + yw / 2 + 24 * s;
  c.textAlign = "left"; c.strokeText("2026", yx, by); c.fillText("2026", yx, by);

  const handle = `@${r.user.login}`;
  const arch = archetype(r).name as string;
  let top: number;
  const colX = land ? pad : pad;
  const colW = land ? w * 0.3 : w - pad * 2;
  if (land) {
    const cx = pad + colW / 2;
    let y = by + 110 * s;
    if (o.showAvatar) { avatar(c, o, cx, y + 40, 100 * s + 10, p); y += 100 * s + 120; }
    c.fillStyle = "#fff"; c.textAlign = "center";
    if (o.showName) { font(c, 40, 800); c.fillStyle = "#fff"; c.fillText(fit(c, handle, colW, 40, 800, 22), cx, y); y += 40; font(c, 24, 600); c.fillText(fit(c, arch, colW, 24, 600, 16), cx, y); }
    c.textAlign = "left";
    top = pad;
    var px = w * 0.38, pw = w - px - pad, py = pad, ph = h - pad * 2; // eslint-disable-line no-var
  } else {
    let y = by + 40 * s;
    const ar = (o.format === "story" ? 120 : 92) * 1;
    if (o.showAvatar) { avatar(c, o, w / 2, y + ar + 10, ar, p); y += ar * 2 + 40; }
    if (o.showName) {
      c.textAlign = "center"; font(c, 46 * s, 800);
      const label = fit(c, handle, colW - 80, 46 * s, 800, 24);
      const tw = c.measureText(label).width + 70;
      c.fillStyle = "rgba(255,255,255,.92)"; rr(c, w / 2 - tw / 2, y, tw, 70 * s, 35 * s); c.fill();
      c.fillStyle = "#2a1457"; c.fillText(label, w / 2, y + 48 * s); c.textAlign = "left";
      y += 70 * s + 20;
    }
    top = y; var px = pad, pw = w - pad * 2, py = top, ph = h - top - (o.format === "story" ? 190 : 130); // eslint-disable-line no-var
  }
  void colX; void top;

  // Panel
  c.save();
  if (o.glow) { c.shadowColor = "rgba(255,120,220,.55)"; c.shadowBlur = 40; }
  c.fillStyle = p.panel; rr(c, px, py, pw, ph, 44); c.fill();
  c.restore();
  const ix = px + 36 * (land ? 0.8 : 1), iw = pw - 72 * (land ? 0.8 : 1);
  let y = py + (land ? 52 : 70);
  const vs = land ? 46 : o.format === "story" ? 74 : 54;
  const stats = statValues(r);
  const picked = o.stats.map((k) => stats[k]);
  const heading = (t: string) => { c.fillStyle = p.sub; font(c, land ? 22 : 30, 800); c.fillText(t.toUpperCase(), ix, y); y += land ? 22 : 38; };

  if (o.kind === "summary") {
    c.fillStyle = p.ink; font(c, land ? 40 : 66, 800); c.fillText(fit(c, arch, iw, land ? 40 : 66, 800, 30), ix, y + (land ? 8 : 20)); y += land ? 32 : 62;
    c.fillStyle = p.sub; font(c, land ? 20 : 28, 600); c.fillText(`Contributions through ${r.asOf}${r.sample ? " · FICTIONAL DEMO" : ""}`, ix, y + 10); y += land ? 30 : 56;
    if (picked.length) y = tiles(c, picked.slice(0, land ? 4 : 6), ix, y, iw, land ? 4 : 3, land ? 104 : o.format === "story" ? 190 : 112, 16, p, vs) + 28;
    else { c.fillStyle = p.sub; font(c, 26, 600); c.fillText("Select statistics to show them here.", ix, y + 30); y += 70; }
    if (r.languages.length && r.visibility?.skills !== false) { heading("Top languages"); chips(c, r.languages.slice(0, 5).map(([n]) => n), ix, y - 8, iw, land ? 20 : 30, p, 2); }
    if (o.format === "story") {
      const bY = py + ph - 64, bH = 200, bw = iw / 12, mx = Math.max(1, ...r.monthly.map((m) => m.total));
      c.fillStyle = p.sub; font(c, 26, 800); c.fillText("CONTRIBUTIONS BY MONTH", ix, bY - bH - 30);
      r.monthly.forEach((m, i) => { const bh = Math.max(5, (m.total / mx) * bH); c.fillStyle = m.available ? p.accent : p.tile; rr(c, ix + i * bw + 4, bY - bh, bw - 8, bh, 8); c.fill(); c.fillStyle = p.sub; c.textAlign = "center"; font(c, 22, 700); c.fillText(SHORT[i][0], ix + i * bw + bw / 2, bY + 30); c.textAlign = "left"; });
    }
  } else if (o.kind === "stats") {
    heading("Developer statistics");
    if (picked.length) tiles(c, picked.slice(0, land ? 8 : 9), ix, y, iw, land ? 4 : 3, land ? 120 : o.format === "story" ? 230 : 120, 16, p, vs);
    else { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("Select statistics to show them here.", ix, y + 30); }
  } else if (o.kind === "skills") {
    heading("Technology signals");
    const names = r.skills.slice(0, land ? 10 : 16).map((k) => k.name);
    if (r.visibility?.skills === false) { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("The owner chose not to share technology signals.", ix, y + 30); y += 60; }
    else if (names.length) y = chips(c, names, ix, y, iw, land ? 22 : 36, p, land ? 4 : 9) + 30; else { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("No technology signals were detected.", ix, y + 30); y += 60; }
    c.fillStyle = p.sub; font(c, land ? 16 : 24, 600); c.fillText(r.visibility?.skills === false ? "Technology details are hidden by the owner." : "Detected in public repos · not proof of mastery", ix, Math.min(py + ph - 34, y + 20));
  } else if (o.kind === "projects") {
    heading("Featured projects");
    const list = [...r.repos].sort((a, b) => b.activity - a.activity).slice(0, land ? 3 : 5);
    const rowH = land ? 100 : 120;
    if (r.visibility?.projects === false) { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("The owner chose not to share project details.", ix, y + 30); }
    else if (!list.length) { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("No public projects with 2026 activity.", ix, y + 30); }
    list.forEach((repo, i) => {
      const ry = y + i * (rowH + 12);
      c.fillStyle = p.tile; rr(c, ix, ry, iw, rowH, 24); c.fill();
      c.fillStyle = p.ink; c.fillText(fit(c, repo.name.split("/")[1] || repo.name, iw * 0.62, land ? 30 : 40, 800, 20), ix + 24, ry + rowH * 0.46);
      c.fillStyle = p.sub; font(c, land ? 20 : 26, 600); c.fillText(fit(c, repo.language || repo.category || "", iw * 0.6, land ? 20 : 26, 600, 14), ix + 24, ry + rowH * 0.8);
      c.textAlign = "right"; c.fillStyle = p.ink; font(c, land ? 26 : 34, 800); c.fillText(`${repo.activity.toLocaleString("en-US")}`, ix + iw - 24, ry + rowH * 0.5);
      c.fillStyle = p.sub; font(c, land ? 16 : 22, 600); c.fillText("contributions", ix + iw - 24, ry + rowH * 0.82); c.textAlign = "left";
    });
  } else {
    heading("2026 timeline");
    const hl = timelineHighlights(r) as { short: string; note: string }[];
    hl.forEach((it, i) => {
      const ry = y + i * (land ? 62 : 92);
      c.fillStyle = p.accent; rr(c, ix, ry, land ? 76 : 110, land ? 46 : 64, 22); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; font(c, land ? 24 : 34, 800); c.fillText(it.short, ix + (land ? 38 : 55), ry + (land ? 32 : 44)); c.textAlign = "left";
      c.fillStyle = p.ink; font(c, land ? 22 : 30, 700); c.fillText(fit(c, it.note, iw - (land ? 96 : 140), land ? 22 : 30, 700, 16), ix + (land ? 92 : 130), ry + (land ? 32 : 44));
    });
    if (!hl.length) { c.fillStyle = p.sub; font(c, 28, 600); c.fillText("No recorded activity yet.", ix, y + 30); }
    const barsY = py + ph - (land ? 36 : 56), barH = land ? 80 : 150, bw = iw / 12, max = Math.max(1, ...r.monthly.map((m) => m.total));
    r.monthly.forEach((m, i) => { const bh = Math.max(4, (m.total / max) * barH); c.fillStyle = m.available ? p.accent : p.tile; rr(c, ix + i * bw + 4, barsY - bh, bw - 8, bh, 6); c.fill(); c.fillStyle = p.sub; c.textAlign = "center"; font(c, land ? 12 : 18, 700); c.fillText(SHORT[i][0], ix + i * bw + bw / 2, barsY + (land ? 16 : 24)); c.textAlign = "left"; });
  }

  // Footer
  c.textAlign = land ? "left" : "center";
  c.fillStyle = "#fff"; font(c, land ? 20 : 28, 700);
  const fx = land ? pad : w / 2;
  const fy = h - (land ? 40 : 56);
  const foot = r.sample ? "FICTIONAL DEMO · DevWrapped 2026" : "DevWrapped 2026 · from public GitHub data";
  if (!land) { c.fillText(foot, fx, fy); font(c, 22, 600); c.fillStyle = "rgba(255,255,255,.9)"; c.fillText(fit(c, o.url.replace(/^https?:\/\//, ""), w - pad * 2, 22, 600, 14), fx, fy + 36); }
  else { c.fillText(fit(c, foot, w * 0.32, 20, 700, 12), fx, fy); font(c, 16, 600); c.fillText(fit(c, o.url.replace(/^https?:\/\//, ""), w * 0.32, 16, 600, 11), fx, fy + 24); }
  c.textAlign = "left";
}
