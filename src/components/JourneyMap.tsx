"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS, SHORT, monthState } from "../../lib/chapters.js";
import type { Report } from "./types";
import { Cloud, FloatChip, Icon, IconButton, Logo, fmt, prefersReducedMotion } from "./ui";

const XS = [33, 67, 33, 68, 31, 66, 30, 66, 34, 66, 38, 52];
const Y0 = 92, Y1 = 7, ASPECT = 3.3;
const pts = XS.map((x, m) => ({ x, y: Y0 - ((Y0 - Y1) * m) / 11 }));
const seg = (a: number) => {
  const p = pts[a], q = pts[a + 1], mx = (p.x + q.x) / 2;
  return `M${p.x} ${p.y * ASPECT} C${mx} ${p.y * ASPECT} ${mx} ${q.y * ASPECT} ${q.x} ${q.y * ASPECT}`;
};

export function JourneyMap({ report, month, onActive, onOpen, onBack, onShare }: {
  report: Report; month: number; onActive: (m: number) => void; onOpen: (m: number) => void; onBack: () => void; onShare: () => void;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(month);
  const [scrolling, setScrolling] = useState(false);
  const [jump, setJump] = useState(false);
  const curRef = useRef(month);
  const lockUntil = useRef(0);
  const states = useMemo(() => MONTHS.map((_: string, m: number) => monthState(report, m) as "active" | "empty" | "future"), [report]);

  const nodeTop = useCallback((m: number) => {
    const el = scene.current;
    if (!el) return 0;
    return el.getBoundingClientRect().top + window.scrollY + (pts[m].y / 100) * el.offsetHeight;
  }, []);

  const goTo = useCallback((m: number, smooth = true) => {
    const top = nodeTop(m) - window.innerHeight * 0.52;
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    lockUntil.current = Date.now() + 1100;
    curRef.current = m; setCur(m);
  }, [nodeTop]);

  // Initial camera position on the remembered month.
  useEffect(() => {
    const id = requestAnimationFrame(() => goTo(month, false));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll-linked camera: one passive listener + rAF, writes CSS variables only.
  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    let raf = 0, timer: ReturnType<typeof setTimeout> | undefined, lastY = window.scrollY;
    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const scrolled = Math.max(0, -r.top);
      el.style.setProperty("--sy", `${scrolled}px`);
      el.style.setProperty("--p", String(Math.min(1, Math.max(0, scrolled / Math.max(1, r.height - vh)))));
      const vel = Math.max(-1, Math.min(1, (window.scrollY - lastY) / 60));
      lastY = window.scrollY;
      el.style.setProperty("--v", vel.toFixed(2));
      let best = curRef.current, bestD = Infinity;
      if (Date.now() >= lockUntil.current) {
        const doc = document.documentElement;
        if (window.scrollY <= 2) best = 11;
        else if (window.scrollY + vh >= doc.scrollHeight - 2) best = 0;
        else for (let m = 0; m < 12; m++) {
          const d = Math.abs(r.top + (pts[m].y / 100) * r.height - vh * 0.52);
          if (d < bestD) { bestD = d; best = m; }
        }
      }
      if (best !== curRef.current) { curRef.current = best; setCur(best); }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
      setScrolling(true);
      clearTimeout(timer);
      timer = setTimeout(() => setScrolling(false), 700);
    };
    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); clearTimeout(timer); };
  }, []);

  useEffect(() => { onActive(cur); }, [cur, onActive]);
  useEffect(() => {
    if (!jump) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setJump(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [jump]);

  const mo = report.monthly[cur];
  const doneCount = states.filter((s: string) => s === "active").length;

  return (
    <div className="screen map-screen">
      <header className="map-hud">
        <IconButton icon="back" label="Back to overview" onClick={onBack} />
        <div className="hud-mid">
          <Logo small />
          <div className="hud-progress" aria-label={`${doneCount} of 12 months with activity`}>
            <span className="hud-title">Your 2026 Journey</span>
            <span className="hud-dots">{states.map((s: string, m: number) => <i key={m} className={`${s} ${m === cur ? "cur" : ""}`} />)}</span>
          </div>
        </div>
        <div className="jump-wrap">
          <button type="button" className="jump-btn" aria-expanded={jump} aria-haspopup="true" onClick={() => setJump((j) => !j)}><Icon name="calendar" size={20} /><span>Jump to<br />Month</span><Icon name="down" size={16} /></button>
          {jump && (
            <div className="jump-menu glass" role="group" aria-label="Jump to month">
              {MONTHS.map((n: string, m: number) => (
                <button key={n} type="button" className={`${states[m]} ${m === cur ? "cur" : ""}`} aria-current={m === cur ? "true" : undefined} onClick={() => { setJump(false); goTo(m); }}>
                  <b>{SHORT[m]}</b><small>{states[m] === "future" ? "ahead" : states[m] === "empty" ? "quiet" : fmt(report.monthly[m].total)}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      {jump && <button type="button" className="jump-scrim" aria-label="Close month list" onClick={() => setJump(false)} />}

      <div className="map-wrap">
        <div className="map-scene" ref={scene} style={{ aspectRatio: `1 / ${ASPECT}` }}>
          <div className="layer l-bg" aria-hidden="true" />
          <div className="layer l-far" aria-hidden="true">
            <Cloud className="mc c1" /><Cloud className="mc c2" /><Cloud className="mc c3" />
            <i className="glow-crystal" />
          </div>
          <div className="layer l-mid" aria-hidden="true">
            <FloatChip i={0} className="mf f1" /><FloatChip i={1} className="mf f2" /><FloatChip i={2} className="mf f3" /><FloatChip i={3} className="mf f4" />
            <span className="mf orbit o1"><Icon name="lock" size={28} /></span>
            <span className="mf orbit o2"><Icon name="commit" size={28} /></span>
            {Array.from({ length: 14 }, (_, i) => <span key={i} className="petal" style={{ left: `${(i * 29) % 96}%`, top: `${(i * 53) % 96}%`, animationDelay: `${(i % 7) * -1.3}s` }} />)}
          </div>

          <svg className="path-svg" viewBox={`0 0 100 ${100 * ASPECT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><filter id="pg" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="1.4" /></filter></defs>
            {pts.slice(0, 11).map((_, a) => <path key={`g${a}`} d={seg(a)} className={`p-glow ${states[a + 1] === "future" ? "dim" : ""}`} filter="url(#pg)" />)}
            {pts.slice(0, 11).map((_, a) => <path key={`e${a}`} d={seg(a)} className="p-edge" />)}
            {pts.slice(0, 11).map((_, a) => <path key={`r${a}`} d={seg(a)} className={`p-road ${states[a + 1] === "future" ? "dim" : ""}`} />)}
            {pts.slice(0, 11).map((_, a) => states[a + 1] !== "future" && <path key={`f${a}`} d={seg(a)} className="p-flow" />)}
          </svg>

          <ol className="nodes">
            {MONTHS.map((name: string, m: number) => {
              const st = states[m];
              const on = m === cur;
              const total = report.monthly[m].total;
              const label = `${name} 2026 — ${st === "future" ? "not reached yet" : st === "empty" ? "no recorded activity" : `${fmt(total)} contributions`}. Open chapter ${m + 1}.`;
              return (
                <li key={name} style={{ left: `${pts[m].x}%`, top: `${pts[m].y}%` }}>
                  <button type="button" className={`node ${st} ${on ? "cur" : ""}`} aria-label={label} aria-current={on ? "step" : undefined} onClick={() => onOpen(m)} onFocus={() => { lockUntil.current = Date.now() + 1100; curRef.current = m; setCur(m); }}>
                    {on && <span className="node-pin" aria-hidden="true"><Icon name="pin" size={30} fill /></span>}
                    {on && <span className="node-tip" aria-hidden="true">Tap to explore</span>}
                    <span className="node-base" aria-hidden="true" />
                    <span className="node-disc" aria-hidden="true"><b>{SHORT[m]}</b>{st === "active" && <small>{fmt(total)}</small>}{st === "future" && <small>ahead</small>}{st === "empty" && <small>quiet</small>}</span>
                    <i className="node-dot" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="layer l-front" aria-hidden="true"><i className="fol fl" /><i className="fol fr" /><Cloud className="mc c4" /></div>
        </div>
      </div>

      <div className="map-dock">
        <span className="dock-text" title={`${MONTHS[cur]} 2026`}><Icon name={scrolling ? "map" : "pin"} size={18} />{scrolling ? "Scrolling through 2026…" : `${SHORT[cur]} · ${states[cur] === "future" ? "ahead" : states[cur] === "empty" ? "quiet" : fmt(mo.total)}`}</span>
        <button type="button" className="dock-open" onClick={() => onOpen(cur)}>Open chapter <Icon name="arrow" size={16} /></button>
        <button type="button" className="dock-share" onClick={onShare} aria-label="Share your Wrapped"><Icon name="share" size={18} /></button>
      </div>
    </div>
  );
}
