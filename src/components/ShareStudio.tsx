"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { streamReport } from "./api";
import { KINDS, STAT_LABELS, THEMES, drawCard, loadAvatar, SIZES, type Format, type Kind, type StatKey, type Theme } from "./shareCard";
import type { Report } from "./types";
import { Icon, IconButton, Logo } from "./ui";

const FORMATS: { id: Format; label: string; ratio: string }[] = [
  { id: "story", label: "Story", ratio: "9:16" }, { id: "square", label: "Post", ratio: "1:1" }, { id: "landscape", label: "Landscape", ratio: "1.9:1" },
];
const ALL_STATS = Object.keys(STAT_LABELS) as StatKey[];
const THEME_SWATCH: Record<Theme, string> = {
  classic: "linear-gradient(135deg,#2a86f2,#3fbf4e)", night: "linear-gradient(135deg,#080b27,#343b86)", cyber: "linear-gradient(135deg,#12002e,#00e5ff)",
  forest: "linear-gradient(135deg,#bfe9c9,#2e8b57)", sunset: "linear-gradient(135deg,#ff7a59,#8e3a8f)",
};

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  try {
    const t = document.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  } catch { return false; }
}

export function ShareStudio({ report, publicMode, isOwner, shareView = "overview", shareMonth = 0, onBack, onPatch, onUnpublish }: {
  report: Report; publicMode: boolean; isOwner: boolean; shareView?: "overview" | "map" | "chapter"; shareMonth?: number; onBack: () => void; onPatch: (p: Partial<Report>) => void; onUnpublish: () => Promise<string | null>;
}) {
  const [format, setFormat] = useState<Format>("story");
  const [theme, setTheme] = useState<Theme>("classic");
  const [kindIdx, setKindIdx] = useState(0);
  const [stats, setStats] = useState<StatKey[]>(["contributions", "commits", "pullRequests", "repos", "activeDays", "streak"]);
  const [showAvatar, setShowAvatar] = useState(true);
  const [showName, setShowName] = useState(true);
  const [glow, setGlow] = useState(true);
  const [frame, setFrame] = useState(false);
  const [panel, setPanel] = useState<"identity" | "stats" | "style" | null>(null);
  const [vis, setVis] = useState({ projects: report.visibility?.projects ?? true, commits: false, skills: report.visibility?.skills ?? true });
  const [avatarImg, setAvatarImg] = useState<HTMLImageElement | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [origin, setOrigin] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const kind: Kind = KINDS[kindIdx].id;

  useEffect(() => { setCanNative(typeof navigator !== "undefined" && "share" in navigator); setOrigin(location.origin); }, []);
  useEffect(() => { let live = true; loadAvatar(report.user.avatar).then((i) => live && setAvatarImg(i)); return () => { live = false; }; }, [report.user.avatar]);

  const deepLink = shareView === "map" || shareView === "chapter" ? `?view=${shareView}&month=${shareMonth + 1}` : "";
  const publicUrl = report.shareId && origin ? `${origin}/wrapped/${report.shareId}${deepLink}` : "";
  const shareUrl = publicUrl;
  const canPublish = !publicMode && isOwner && report.connected === true && !report.sample;

  const draw = useCallback(() => {
    if (!canvas.current) return;
    drawCard(canvas.current, report, { format, theme, kind, stats, showAvatar, showName, glow, frame, avatar: avatarImg, url: publicUrl || "DevWrapped" });
  }, [report, format, theme, kind, stats, showAvatar, showName, glow, frame, avatarImg, shareUrl]);
  useEffect(() => { draw(); document.fonts?.ready.then(draw); }, [draw]);

  const caption = useMemo(() => {
    const parts = report.sample ? ["A fictional DevWrapped 2026 demo."] : [`My ${report.year} on GitHub: ${report.stats.total.toLocaleString("en-US")} contributions`];
    if (!report.sample) { const repoCount = report.publicSummary?.repositories ?? report.repos.length; parts[0] += repoCount ? ` across ${repoCount} repositories.` : "."; }
    if (!report.sample && report.stats.longest > 1) parts.push(`Longest streak: ${report.stats.longest} days.`);
    parts.push("Explore the journey with DevWrapped 2026 #DevWrapped");
    return parts.join(" ");
  }, [report]);

  const flash = (ok: boolean, text: string) => setMsg({ ok, text });
  const toggleStat = (k: StatKey) => setStats((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  const blob = () => new Promise<Blob | null>((res) => canvas.current ? canvas.current.toBlob(res, "image/png") : res(null));
  const download = async () => {
    try {
      const b = await blob();
      if (!b) throw new Error("no blob");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `devwrapped-2026-${report.user.login}-${kind}-${format}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const [w, h] = SIZES[format];
      flash(true, `Image downloaded (${w}×${h} PNG). Post it together with your link and caption.`);
    } catch { flash(false, "The image could not be exported in this browser. Try another browser or a screenshot."); }
  };
  const copy = async (text: string, what: string) => (await copyText(text)) ? flash(true, `${what} copied to your clipboard.`) : flash(false, `Could not copy automatically. Select and copy the ${what.toLowerCase()} manually.`);
  const nativeShare = async () => {
    try {
      const b = await blob();
      const file = b ? new File([b], `devwrapped-${report.user.login}.png`, { type: "image/png" }) : null;
      const data: ShareData = { title: "DevWrapped 2026", text: caption, url: shareUrl };
      if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
      await navigator.share(data);
      flash(true, "Shared with your device.");
    } catch (e) { if ((e as Error).name !== "AbortError") flash(false, "Your device could not open its share sheet."); }
  };

  const publish = async () => {
    if (!canPublish) { flash(false, "Only the signed-in owner of this GitHub profile can publish this report."); return; }
    setBusy(true); setMsg(null);
    try {
      const next = await streamReport({ login: report.user.login, consent: report.aiConsent === true, publish: true, visibility: { ...vis, commits: vis.projects && vis.commits } }, () => {});
      if (next.shareId) { onPatch({ shareId: next.shareId, visibility: vis, publishError: undefined }); flash(true, "Your Wrapped is now public. Anyone with the link can explore it; you can unpublish at any time."); }
      else flash(false, next.publishError || "Publishing did not complete. Please retry.");
    } catch (e) { flash(false, (e as Error).message || "Publishing failed. Please retry."); }
    setBusy(false);
  };
  const unpublish = async () => {
    if (!window.confirm("Unpublish this report? The public link will stop working immediately.")) return;
    setBusy(true);
    const err = await onUnpublish();
    setBusy(false);
    if (err) flash(false, err); else flash(true, "Your public report has been removed.");
  };

  const enc = encodeURIComponent;
  const links = [
    { id: "x", label: "Share on X", href: `https://twitter.com/intent/tweet?text=${enc(caption)}&url=${enc(shareUrl)}`, cls: "sh-x" },
    { id: "li", label: "Share on LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(shareUrl)}`, cls: "sh-li" },
    { id: "wa", label: "Share on WhatsApp", href: `https://wa.me/?text=${enc(`${caption} ${shareUrl}`)}`, cls: "sh-wa" },
    { id: "fb", label: "Share on Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}&quote=${enc(caption)}`, cls: "sh-fb" },
  ];
  const [fw, fh] = SIZES[format];

  return (
    <div className="screen studio">
      <div className="scene-bg scene-meadow" aria-hidden="true" />
      <div className="stage wide">
        <div className="topbar"><IconButton icon="back" label="Back" onClick={onBack} /><Logo small /><span className="topbar-spacer" /></div>
        <h1 className="studio-title">Share your <em>Wrapped</em></h1>
        <p className="ribbon">Create a shareable summary of your 2026 developer journey.</p>

        <div className="studio-grid">
          <div className="studio-preview">
            <div className="seg" role="radiogroup" aria-label="Image format">
              {FORMATS.map((f) => <button key={f.id} type="button" role="radio" aria-checked={format === f.id} className={format === f.id ? "on" : ""} onClick={() => setFormat(f.id)}><b>{f.label}</b><small>{f.ratio}</small></button>)}
            </div>
            <div className="preview-row">
              <button type="button" className="round-btn round-purple" aria-label="Previous card type" onClick={() => setKindIdx((i) => (i + KINDS.length - 1) % KINDS.length)}><Icon name="left" /></button>
              <div className={`preview-frame fmt-${format}`}><canvas ref={canvas} aria-label={`Live preview of your ${KINDS[kindIdx].label} card, ${fw} by ${fh} pixels`} role="img" /></div>
              <button type="button" className="round-btn round-purple" aria-label="Next card type" onClick={() => setKindIdx((i) => (i + 1) % KINDS.length)}><Icon name="right" /></button>
            </div>
            <div className="kind-dots" role="radiogroup" aria-label="Card content">
              {KINDS.map((k, i) => <button key={k.id} type="button" role="radio" aria-checked={i === kindIdx} aria-label={k.label} className={i === kindIdx ? "on" : ""} onClick={() => setKindIdx(i)} />)}
            </div>
            <p className="kind-label">{KINDS[kindIdx].label}</p>
          </div>

          <div className="studio-controls">
            <section className="glass custom" aria-labelledby="cz">
              <h2 id="cz"><span className="pal"><Icon name="palette" size={22} /></span> Customize your share</h2>
              <div className="theme-row" role="radiogroup" aria-label="Theme">
                {THEMES.map((t) => <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={theme === t.id ? "on" : ""} style={{ background: THEME_SWATCH[t.id] }} onClick={() => setTheme(t.id)}><span>{t.label}</span>{theme === t.id && <i className="tick"><Icon name="check" size={12} /></i>}</button>)}
              </div>

              {([["identity", "user", "Identity", "Avatar & handle"], ["stats", "chart", "Stats", "Choose what to show"], ["style", "palette", "Style", "Glow & frame"]] as const).map(([id, icon, title, sub]) => (
                <div key={id} className={`opt ${panel === id ? "open" : ""}`}>
                  <button type="button" className="opt-head" aria-expanded={panel === id} aria-controls={`opt-${id}`} onClick={() => setPanel(panel === id ? null : id)}><Icon name={icon} size={22} /><span><b>{title}</b><small>{sub}</small></span><Icon name={panel === id ? "down" : "right"} size={18} /></button>
                  <div id={`opt-${id}`} className="opt-body" hidden={panel !== id}>
                    {id === "identity" && <><label className="check"><input type="checkbox" checked={showAvatar} onChange={(e) => setShowAvatar(e.target.checked)} /> Show avatar</label><label className="check"><input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} /> Show @{report.user.login}</label></>}
                    {id === "stats" && <div className="stat-checks">{ALL_STATS.map((k) => <label key={k} className="check"><input type="checkbox" checked={stats.includes(k)} onChange={() => toggleStat(k)} /> {STAT_LABELS[k]}</label>)}<small className="fine tight">Used by the summary and statistics cards.</small></div>}
                    {id === "style" && <><label className="check"><input type="checkbox" checked={glow} onChange={(e) => setGlow(e.target.checked)} /> Glow</label><label className="check"><input type="checkbox" checked={frame} onChange={(e) => setFrame(e.target.checked)} /> Frame</label></>}
                  </div>
                </div>
              ))}
            </section>

            <section className="glass link-card" aria-labelledby="pl">
              <h2 id="pl"><Icon name="link" size={20} /> Public link {publicUrl && <span className="pub-badge"><Icon name="globe" size={14} /> Public</span>}</h2>
              {publicUrl ? (
                <>
                  <div className="url-row"><input readOnly value={publicUrl} aria-label="Public report link" onFocus={(e) => e.currentTarget.select()} /><button type="button" className="round-btn round-soft" aria-label="Copy public link" onClick={() => copy(publicUrl, "Link")}><Icon name="copy" size={20} /></button></div>
                  {isOwner ? <><p className="fine tight">This link has no automatic expiry. It stays public until you unpublish it; removing it stops the link from working immediately.</p><button type="button" className="btn btn-ghost btn-sm" onClick={unpublish} disabled={busy}>{busy ? "Working…" : "Unpublish this report"}</button></> : null}
                </>
              ) : canPublish ? (
                <>
                  <p className="fine tight">Publishing is opt-in. Anyone with the link can explore this report without signing in. It has no automatic expiry: it stays public until you unpublish it.</p>
                  <div className="vis-row">
                    <label className="check"><input type="checkbox" checked={vis.projects} onChange={(e) => setVis((current) => ({ ...current, projects: e.target.checked, commits: e.target.checked ? current.commits : false }))} /> Projects</label>
                    <label className="check"><input type="checkbox" checked={vis.commits} onChange={(e) => setVis({ ...vis, commits: e.target.checked })} disabled={!vis.projects} /> Commit messages (off by default)</label>
                    <label className="check"><input type="checkbox" checked={vis.skills} onChange={(e) => setVis({ ...vis, skills: e.target.checked })} /> Technology signals</label>
                  </div>
                  <button type="button" className="btn btn-purple" onClick={publish} disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" /> Publishing…</> : <><Icon name="globe" size={20} /> Publish public link</>}</button>
                </>
              ) : (
                <p className="fine tight">{report.sample ? "This is a fictional demo, so it cannot be published." : publicMode ? "You are viewing a shared report. Share its public link from the address bar." : "Only the connected owner of this profile can publish. A public profile lookup remains view-only until its owner signs in."} Download the image or copy the caption while you decide whether to publish.</p>
              )}
              {report.publishError && <p className="alert" role="alert">{report.publishError}</p>}
            </section>
          </div>
        </div>

        <div className="share-actions" role="group" aria-label="Export and share">
          <button type="button" className="btn btn-pink" onClick={download}><Icon name="download" size={20} /> Download PNG</button>
          {publicUrl ? links.map((l) => <a key={l.id} className={`btn ${l.cls}`} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}<span className="sr-only"> (opens in a new tab)</span></a>) : <p className="fine share-link-hint">Publish to create a direct report link. You can still download the image and copy its caption now.</p>}
          {publicUrl && <button type="button" className="btn btn-purple" onClick={() => copy(shareUrl, "Link")}><Icon name="link" size={20} /> Copy Link</button>}
          <button type="button" className="btn btn-glass" onClick={() => copy(shareUrl ? `${caption} ${shareUrl}` : caption, "Caption")}><Icon name="copy" size={20} /> Copy caption</button>
          {canNative && publicUrl && <button type="button" className="btn btn-glass" onClick={nativeShare}><Icon name="share" size={20} /> Share via device</button>}
        </div>
        <p className="fine center">A downloaded image cannot contain a clickable link, so post it together with the copied caption{publicUrl ? " and public link" : ""}.</p>
        <p className="trust-line">{report.sample ? "Fictional demo data · invented repositories and counts" : report.ai ? "Real GitHub data · AI-written summaries · Demo is fictional" : "Real GitHub data · Evidence-based summaries · Demo is fictional"}</p>
        <p className={`flash ${msg ? (msg.ok ? "ok" : "bad") : ""}`} role="status" aria-live="polite">{msg?.text}</p>
      </div>
    </div>
  );
}
