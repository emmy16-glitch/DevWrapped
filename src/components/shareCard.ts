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
export const STAT_LABELS: Record<StatKey, string> = { contributions: "Contributions", commits: "Commits", pullRequests: "Pull requests", issues: "Issues", reviews: "Reviews", repos: "Repositories", activeDays: "Active days", streak: "Longest streak", stars: "Stars across all public repos" };

type Palette = { sky: [string, string]; hills: [string, string]; panel: string; ink: string; sub: string; accent: string; tile: string; deco: "sun" | "moon" | "city" | "pines" | "sunset" };
const PALETTES: Record<Theme, Palette> = {
  classic: { sky: ["#2a86f2", "#a8dcff"], hills: ["#3fbf4e", "#238a3b"], panel: "rgba(255,255,255,.88)", ink: "#2a1457", sub: "#6b52a8", accent: "#ff2f9c", tile: "rgba(237,230,255,.95)", deco: "sun" },
  night: { sky: ["#080b27", "#29215f"], hills: ["#343b86", "#202452"], panel: "rgba(10,12,42,.96)", ink: "#fbfaff", sub: "#e0d9ff", accent: "#ffd34d", tile: "rgba(255,255,255,.17)", deco: "moon" },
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
    repos: { value: f(r.publicSummary?.repositories ?? r.repos.length), label: STAT_LABELS.repos },
    activeDays: { value: f(r.stats.active), label: STAT_LABELS.activeDays },
    streak: { value: `${f(r.stats.longest)}d`, label: STAT_LABELS.streak },
    stars: { value: f(r.publicSummary?.stars ?? r.repos.reduce((a, x) => a + (x.stars || 0), 0)), label: STAT_LABELS.stars },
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

// Word-wrap into at most maxLines lines at the given size, shrinking first.
// Used for the archetype headline so it never ellipsizes mid-thought.
function wrapLines(c: Ctx, text: string, maxW: number, size: number, weight = 800, maxLines = 2, min = 22) {
  let s = size;
  const linesAt = (sz: number) => {
    font(c, sz, weight);
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width > maxW && line) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  let lines = linesAt(s);
  while (lines.length > maxLines && s > min) { s -= 3; lines = linesAt(s); }
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = fit(c, lines[maxLines - 1], maxW, s, weight, min);
  }
  font(c, s, weight);
  return { lines, size: s };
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
  for (const raw of labels) {
    const label = fit(c, raw, Math.max(28, w - size * 1.1), size, 700, Math.max(12, Math.round(size * 0.55)));
    const cw = Math.min(w, c.measureText(label).width + size * 1.1);
    if (cx + cw > x + w && cx > x) { row++; if (row > maxRows) break; cx = x; cy += size * 2; }
    if (row > maxRows) break;
    c.fillStyle = p.tile; rr(c, cx, cy, cw, size * 1.6, size * 0.8); c.fill();
    c.fillStyle = p.ink; c.textBaseline = "middle"; c.fillText(label, cx + size * 0.55, cy + size * 0.82); c.textBaseline = "alphabetic";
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
  const story = o.format === "story";
  const pad = land ? 46 : 64;
  const footerY = h - (land ? 38 : 54);
  scene(c, w, h, p);
  if (o.frame) { c.lineWidth = 10; c.strokeStyle = "rgba(255,255,255,.85)"; rr(c, 18, 18, w - 36, h - 36, 40); c.stroke(); }

  // Brand lockup
  const bx = land ? pad : w / 2;
  const by = pad + (land ? 38 : 44);
  c.textAlign = land ? "left" : "center";
  c.lineJoin = "round";
  font(c, land ? 38 : 54, 800);
  c.lineWidth = land ? 9 : 12;
  c.strokeStyle = "#4b1fa8";
  c.fillStyle = "#fff4d6";
  c.strokeText("DevWrapped", bx, by);
  c.fillText("DevWrapped", bx, by);
  const brandWidth = c.measureText("DevWrapped").width;
  font(c, land ? 28 : 40, 800);
  c.lineWidth = land ? 7 : 9;
  c.fillStyle = "#ffc83d";
  const yearX = land ? bx + brandWidth + 12 : bx + brandWidth / 2 + 22;
  c.strokeText("2026", yearX, by);
  c.fillText("2026", yearX, by);

  const handle = "@" + r.user.login;
  const arch = archetype(r).name as string;
  const asDate = new Date((r.asOf || "2026-12-31") + "T00:00:00Z");
  const dateLabel = Number.isNaN(asDate.getTime()) ? r.asOf : asDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const periodLabel = (r.asOf || "").slice(5, 7) === "12" ? "through " + dateLabel : "as of " + dateLabel;

  let px: number, py: number, pw: number, ph: number;
  if (land) {
    const leftW = w * 0.29;
    const cx = pad + leftW / 2;
    let identityY = by + 76;
    if (o.showAvatar) {
      avatar(c, o, cx, identityY + 58, 58, p);
      identityY += 142;
    }
    if (o.showName) {
      c.textAlign = "center"; c.fillStyle = p.ink; font(c, 27, 800);
      c.fillText(fit(c, handle, leftW, 27, 800, 17), cx, identityY + 8);
    }
    c.textAlign = "left";
    px = w * 0.37; py = pad + 8; pw = w - px - pad; ph = h - pad * 2 - 8;
  } else {
    let identityY = by + 20;
    const avatarR = story ? 76 : 56;
    if (o.showAvatar) {
      avatar(c, o, w / 2, identityY + avatarR, avatarR, p);
      identityY += avatarR * 2 + 18;
    }
    if (o.showName) {
      c.textAlign = "center"; font(c, story ? 44 : 36, 800);
      const label = fit(c, handle, w - pad * 2 - 40, story ? 44 : 36, 800, 20);
      const pillW = Math.min(w - pad * 2, c.measureText(label).width + 54);
      const pillH = story ? 64 : 54;
      c.fillStyle = "rgba(255,255,255,.94)";
      rr(c, w / 2 - pillW / 2, identityY, pillW, pillH, pillH / 2); c.fill();
      c.fillStyle = "#2a1457"; c.fillText(label, w / 2, identityY + pillH * 0.67);
      identityY += pillH + 16;
    }
    c.textAlign = "left";
    px = pad; py = identityY + 16; pw = w - pad * 2; ph = footerY - py - 18;
  }

  c.save();
  if (o.glow) { c.shadowColor = "rgba(255,120,220,.45)"; c.shadowBlur = 34; }
  c.fillStyle = p.panel; rr(c, px, py, pw, ph, land ? 30 : 42); c.fill();
  c.restore();

  if (r.sample) {
    const badgeW = land ? 138 : 164;
    const badgeH = land ? 28 : 34;
    c.fillStyle = p.accent; rr(c, px + pw - badgeW - 18, py + 14, badgeW, badgeH, badgeH / 2); c.fill();
    c.fillStyle = "#24144d"; c.textAlign = "center"; font(c, land ? 13 : 16, 800);
    c.fillText("FICTIONAL DEMO", px + pw - badgeW / 2 - 18, py + badgeH + 8);
  }

  const ix = px + (land ? 28 : 36);
  const iw = pw - (land ? 56 : 72);
  let y = py + (land ? 44 : story ? 60 : 46) + (r.sample && !land ? 20 : 0);
  const titleSize = land ? 22 : story ? 30 : 24;
  const valueSize = land ? 34 : story ? 62 : 46;
  const heading = (label: string) => {
    c.fillStyle = p.sub; font(c, titleSize, 800); c.textAlign = "left";
    c.fillText(label.toUpperCase(), ix, y);
    y += land ? 30 : story ? 42 : 34;
  };
  const stats = statValues(r);
  const picked = o.stats.map((key) => stats[key]);

  if (o.kind === "summary") {
    heading("Your year in code");
    c.fillStyle = p.ink;
    const archSize = land ? 36 : story ? 64 : 46;
    const wrapped = wrapLines(c, arch, iw, archSize, 800, 2, 24);
    wrapped.lines.forEach((line, i) => c.fillText(line, ix, y + (land ? 0 : 8) + i * wrapped.size * 1.12));
    y += (land ? 46 : story ? 78 : 56) + (wrapped.lines.length - 1) * wrapped.size * 1.12;
    c.fillStyle = p.sub; font(c, land ? 18 : story ? 28 : 21, 600);
    c.fillText(fit(c, "Contributions " + periodLabel, iw, land ? 18 : story ? 28 : 21, 600, 15), ix, y);
    y += land ? 26 : story ? 42 : 32;
    if (picked.length) {
      y = tiles(c, picked.slice(0, land ? 4 : 6), ix, y, iw, land ? 4 : 3, land ? 104 : story ? 142 : 88, land ? 10 : 14, p, valueSize) + (land ? 12 : 18);
    } else {
      c.fillStyle = p.sub; font(c, 22, 600); c.fillText("Choose statistics to include in your card.", ix, y + 24); y += 52;
    }
    if (r.languages.length && y < py + ph - 100) {
      c.fillStyle = p.sub; font(c, land ? 17 : story ? 26 : 20, 800); c.fillText("TOP LANGUAGES", ix, y + 4); y += land ? 22 : 32;
      y = chips(c, r.languages.slice(0, land ? 4 : 5).map(([name]) => name), ix, y, iw, land ? 18 : story ? 30 : 23, p, land ? 2 : story ? 3 : 2) + 8;
    }
  } else if (o.kind === "stats") {
    heading("Developer statistics");
    if (picked.length) {
      const shown = picked.slice(0, land ? 8 : 9);
      const rows = Math.ceil(shown.length / (land ? 4 : 3));
      const landRowH = Math.max(94, Math.floor((py + ph - 150 - y) / Math.max(1, rows)) - 10);
      y = tiles(c, shown, ix, y, iw, land ? 4 : 3, land ? landRowH : story ? 170 : 100, land ? 10 : 14, p, valueSize);
    }
    else { c.fillStyle = p.sub; font(c, 24, 600); c.fillText("Choose statistics to include in your card.", ix, y + 24); }
  } else if (o.kind === "skills") {
    heading("Technology signals");
    const names = r.skills.slice(0, land ? 10 : 16).map((skill) => skill.name);
    if (names.length) y = chips(c, names, ix, y, iw, land ? 23 : story ? 34 : 26, p, land ? 4 : story ? 8 : 4) + 20;
    else { c.fillStyle = p.sub; font(c, 24, 600); c.fillText("No technology signals were detected.", ix, y + 24); y += 52; }
    c.fillStyle = p.sub; font(c, land ? 15 : story ? 23 : 17, 600);
    c.fillText(fit(c, "Detected in public repository metadata · not proof of mastery", iw, land ? 15 : story ? 23 : 17, 600, 13), ix, Math.min(py + ph - 26, y + 18));
  } else if (o.kind === "projects") {
    heading("Featured projects");
    const list = [...r.repos].sort((a, b) => b.activity - a.activity).slice(0, land ? 3 : story ? 5 : 4);
    const rowH = land ? Math.max(96, Math.floor((py + ph - 150 - y) / Math.max(1, list.length)) - 8) : story ? 142 : 104;
    if (!list.length) { c.fillStyle = p.sub; font(c, 22, 600); c.fillText("No public projects with 2026 activity.", ix, y + 24); }
    list.forEach((repo, i) => {
      const ry = y + i * (rowH + (land ? 8 : 12));
      c.fillStyle = p.tile; rr(c, ix, ry, iw, rowH, 22); c.fill();
      c.fillStyle = p.ink; font(c, land ? 25 : story ? 38 : 28, 800);
      c.fillText(fit(c, repo.name.split("/")[1] || repo.name, iw * 0.66, land ? 25 : story ? 38 : 28, 800, 18), ix + 20, ry + rowH * 0.42);
      c.fillStyle = p.sub; font(c, land ? 17 : story ? 24 : 18, 600);
      c.fillText(fit(c, repo.language || repo.category || "Public project", iw * 0.62, land ? 17 : story ? 24 : 18, 600, 13), ix + 20, ry + rowH * 0.76);
      c.textAlign = "right"; c.fillStyle = p.ink; font(c, land ? 24 : story ? 34 : 26, 800);
      c.fillText(repo.activity.toLocaleString("en-US"), ix + iw - 20, ry + rowH * 0.46);
      c.fillStyle = p.sub; font(c, land ? 14 : story ? 19 : 15, 600);
      const starNote = repo.stars > 0 ? " · " + repo.stars.toLocaleString("en-US") + "★ current" : "";
      c.fillText(fit(c, "2026 contributions" + starNote, iw * 0.38, land ? 14 : story ? 19 : 15, 600, 11), ix + iw - 20, ry + rowH * 0.76);
      c.textAlign = "left";
    });
    y += list.length * (rowH + (land ? 8 : 12));
  } else {
    heading("Timeline highlights");
    const highlights = timelineHighlights(r) as { short: string; note: string }[];
    const shown = highlights.slice(0, land ? 4 : 5);
    shown.forEach((item, i) => {
      const rowH = land ? Math.max(60, Math.floor((py + ph - 150 - y) / Math.max(1, shown.length)) - 8) : story ? 88 : 62;
      const ry = y + i * (rowH + 8);
      const badgeH = land ? 42 : 54;
      const badgeY = ry + Math.max(0, (rowH - badgeH) / 2);
      c.fillStyle = p.accent; rr(c, ix, badgeY, land ? 64 : 88, badgeH, 18); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; font(c, land ? 19 : story ? 28 : 21, 800);
      c.fillText(item.short, ix + (land ? 32 : 44), badgeY + (land ? 28 : 36));
      c.textAlign = "left"; c.fillStyle = p.ink; font(c, land ? 18 : story ? 26 : 19, 700);
      c.fillText(fit(c, item.note, iw - (land ? 82 : 108), land ? 18 : story ? 26 : 19, 700, 13), ix + (land ? 78 : 104), badgeY + (land ? 28 : 36));
    });
    if (!highlights.length) { c.fillStyle = p.sub; font(c, 22, 600); c.fillText("No recorded activity yet.", ix, y + 24); }
    y += shown.length * ((land ? Math.max(60, Math.floor((py + ph - 150 - y) / Math.max(1, shown.length)) - 8) : story ? 88 : 62) + 8);
  }

  // A compact monthly activity chart uses the unused lower space in every format.
  {
    const chartTop = land
      ? Math.max(y + 18, py + ph - 132)
      : Math.max(y + 28, py + ph * (story ? 0.52 : 0.62));
    const chartH = land
      ? py + ph - chartTop - 14
      : Math.max(92, footerY - chartTop - 46);
    if (chartH >= 84) {
    const baseY = chartTop + chartH - 24;
    const barH = Math.max(24, chartH - 64);
    const barW = iw / 12;
    const max = Math.max(1, ...r.monthly.map((m) => m.total));
    c.fillStyle = p.sub; font(c, story ? 25 : 17, 800); c.textAlign = "left";
    c.fillText("MONTHLY ACTIVITY", ix, chartTop + 22);
    r.monthly.forEach((month, index) => {
      const height = Math.max(3, (month.total / max) * barH);
      const x = ix + index * barW + 3;
      c.fillStyle = month.available ? p.accent : p.tile;
      rr(c, x, baseY - height, Math.max(3, barW - 6), height, 6); c.fill();
      c.fillStyle = p.sub; c.textAlign = "center"; font(c, story ? 18 : 13, 700);
      c.fillText(SHORT[index], x + Math.max(3, barW - 6) / 2, baseY + 18);
    });
    c.textAlign = "left";
    }
  }

  // Footer is branded, never the deployment hostname.
  c.textAlign = land ? "left" : "center";
  c.fillStyle = "#fff"; font(c, land ? 18 : 24, 800);
  c.fillText("DevWrapped", land ? pad : w / 2, footerY);
  c.textAlign = "left";
}
