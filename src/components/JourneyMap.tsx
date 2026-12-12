"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS, SHORT, monthState } from "../../lib/chapters.js";
import type { Report } from "./types";
import { Cloud, FloatChip, Icon, IconButton, Logo, fmt, prettyDate, prefersReducedMotion } from "./ui";

const XS = [33, 67, 33, 68, 31, 66, 30, 66, 34, 66, 38, 52];
const Y0 = 92, Y1 = 7, ASPECT = 3.3;

type DisplayNode = {
  key: string;
  months: number[];
  short: string;
  state: "active" | "empty" | "future";
  total: number;
  quiet: boolean;
  x: number;
  y: number;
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
  const states = useMemo(() => MONTHS.map((_: string, m: number) => monthState(report, m) as DisplayNode["state"]), [report]);
  const firstActive = states.findIndex((state) => state === "active");

  const nodes = useMemo(() => {
    const entries: Omit<DisplayNode, "x" | "y">[] = [];
    const lastEmpty = states.lastIndexOf("empty");
    if (firstActive > 0) {
      const months = Array.from({ length: firstActive }, (_, i) => i);
      entries.push({ key: "quiet-start", months, short: `${SHORT[months[0]]}–${SHORT[months[months.length - 1]]}`, state: "empty", total: 0, quiet: true });
    } else if (firstActive < 0 && lastEmpty >= 0) {
      const months = Array.from({ length: lastEmpty + 1 }, (_, i) => i);
      entries.push({ key: "quiet-start", months, short: `${SHORT[months[0]]}–${SHORT[months[months.length - 1]]}`, state: "empty", total: 0, quiet: true });
    }
    const start = firstActive > 0 ? firstActive : firstActive < 0 ? lastEmpty + 1 : 0;
    for (let m = Math.max(0, start); m < 12; m++) {
      entries.push({ key: MONTHS[m], months: [m], short: SHORT[m], state: states[m], total: report.monthly[m].total, quiet: false });
    }
    const count = entries.length;
    return entries.map((node, i) => ({
      ...node,
      x: XS[i % XS.length],
      y: count <= 1 ? 50 : Y0 - ((Y0 - Y1) * i) / (count - 1),
    }));
  }, [states, firstActive, report.monthly]);

  const nodeIndexForMonth = useCallback((m: number) => {
    const found = nodes.findIndex((node) => node.months.includes(m));
    return found >= 0 ? found : 0;
  }, [nodes]);

  const nodeTop = useCallback((m: number) => {
    const el = scene.current;
    const node = nodes[nodeIndexForMonth(m)];
    if (!el || !node) return 0;
    return el.getBoundingClientRect().top + window.scrollY + (node.y / 100) * el.offsetHeight;
  }, [nodeIndexForMonth, nodes]);

  const goTo = useCallback((m: number, smooth = true) => {
    const top = nodeTop(m) - window.innerHeight * 0.52;
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    lockUntil.current = Date.now() + 1100;
    curRef.current = m;
    setCur(m);
  }, [nodeTop]);

  // Open at the first month with activity, or the quiet-start segment when the year is empty.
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
      const progress = Math.min(1, Math.max(0, scrolled / Math.max(1, r.height - vh)));
      el.style.setProperty("--p", String(progress));
      const vel = Math.max(-1, Math.min(1, (window.scrollY - lastY) / 60));
      lastY = window.scrollY;
      el.style.setProperty("--v", vel.toFixed(2));
      let best = curRef.current, bestD = Infinity;
      if (Date.now() >= lockUntil.current) {
        const doc = document.documentElement;
        if (window.scrollY <= 2) best = nodes[nodes.length - 1]?.months[0] ?? 0;
        else if (window.scrollY + vh >= doc.scrollHeight - 2) best = nodes[0]?.months[0] ?? 0;
        else for (const node of nodes) {
          const d = Math.abs(r.top + (node.y / 100) * r.height - vh * 0.52);
          if (d < bestD) { bestD = d; best = node.months[0]; }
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
  }, [nodes]);

  useEffect(() => { onActive(cur); }, [cur, onActive]);
  useEffect(() => {
    if (!jump) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setJump(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [jump]);

  const mo = report.monthly[cur];
  const quietNode = nodes.find((node) => node.quiet && node.months.includes(cur));
  const dockTarget = quietNode && firstActive >= 0 ? firstActive : cur;
  const asOfShort = report.asOf.startsWith("2026-12") ? `Dec ${Number(report.asOf.slice(8, 10))}` : prettyDate(report.asOf);
  const dockLabel = quietNode ? `Quiet start · ${quietNode.short}` : `${SHORT[cur]} · ${states[cur] === "future" ? "ahead" : states[cur] === "empty" ? "quiet" : fmt(mo.total)}${cur === 11 && report.asOf.startsWith("2026-12") ? ` · to ${asOfShort}` : ""}`;
  const doneCount = states.filter((s) => s === "active").length;
  const maxTotal = Math.max(1, ...report.monthly.map((m) => m.total));
  const pathFor = (a: number) => {
    const p = nodes[a], q = nodes[a + 1], mx = (p.x + q.x) / 2;
    return `M${p.x} ${p.y * ASPECT} C${mx} ${p.y * ASPECT} ${mx} ${q.y * ASPECT} ${q.x} ${q.y * ASPECT}`;
  };

  return (
    <div className="screen map-screen">
      <header className="map-hud">
        <IconButton icon="back" label="Back to overview" onClick={onBack} />
        <div className="hud-mid">
          <Logo small />
          <div className="hud-progress" aria-label={`${doneCount} of 12 months with activity`}>
            <span className="hud-title">Your 2026 Journey</span>
            <span className="hud-count">{doneCount} of 12 months with activity</span>
            <span className="hud-progress-track"><i style={{ width: `${(doneCount / 12) * 100}%` }} /></span>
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
            {Array.from({ length: 14 }, (_, i) => <span key={i} className="petal" style={{ left: `${(i * 29) % 96}%`, top: `${(i * 53) % 96}%`, animationDelay: `${(i % 7) * -1.3}s` }} />)}
          </div>

          <svg className="path-svg" viewBox={`0 0 100 ${100 * ASPECT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><filter id="pg" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="1.4" /></filter></defs>
            {nodes.slice(0, -1).map((_, a) => <path key={`g${a}`} d={pathFor(a)} className={`p-glow ${nodes[a + 1].state === "future" ? "dim" : ""}`} filter="url(#pg)" />)}
            {nodes.slice(0, -1).map((_, a) => <path key={`e${a}`} d={pathFor(a)} className="p-edge" />)}
            {nodes.slice(0, -1).map((_, a) => <path key={`r${a}`} d={pathFor(a)} className={`p-road ${nodes[a + 1].state === "future" ? "dim" : ""}`} />)}
            {nodes.slice(0, -1).map((_, a) => nodes[a + 1].state !== "future" && <path key={`f${a}`} d={pathFor(a)} className="p-flow" />)}
          </svg>

          <ol className="nodes">
            {nodes.map((node) => {
              const on = node.months.includes(cur);
              const lastMonth = node.months[node.months.length - 1];
              const target = node.quiet ? (firstActive >= 0 ? firstActive : node.months[0]) : node.months[0];
              const partialMonth = node.months[0] === 11 && report.asOf.startsWith("2026-12") ? ` through ${prettyDate(report.asOf)}` : "";
              const label = node.quiet
                ? `Quiet start, ${MONTHS[node.months[0]]} through ${MONTHS[lastMonth]}. Open the first active chapter.`
                : `${MONTHS[node.months[0]]} 2026${partialMonth} — ${node.state === "future" ? "not reached yet" : node.state === "empty" ? "no recorded activity" : `${fmt(node.total)} contributions`}. Open chapter ${node.months[0] + 1}.`;
              const scale = node.quiet ? 0.84 : 0.82 + 0.38 * Math.sqrt(node.total / maxTotal);
              return (
                <li key={node.key} style={{ left: `${node.x}%`, top: `${node.y}%` }}>
                  <button type="button" className={`node ${node.state} ${on ? "cur" : ""} ${node.quiet ? "quiet-group" : ""}`} aria-label={label} aria-current={on ? "step" : undefined} onClick={() => { goTo(target); onOpen(target); }} onFocus={() => { lockUntil.current = Date.now() + 1100; curRef.current = target; setCur(target); }}>
                    {on && <span className="node-pin" aria-hidden="true"><Icon name="pin" size={30} fill /></span>}
                    {on && <span className="node-tip" aria-hidden="true">Tap to explore</span>}
                    <span className="node-base" aria-hidden="true" />
                    <span className="node-disc" aria-hidden="true" style={{ transform: `scale(${scale})` }}>
                      <b>{node.quiet ? "Quiet start" : node.short}</b>
                      <small>{node.quiet ? node.short : node.state === "future" ? "ahead" : node.state === "empty" ? "quiet" : fmt(node.total)}</small>
                    </span>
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
        <span className="dock-text" title={`${MONTHS[cur]} 2026`}><Icon name={scrolling ? "map" : "pin"} size={18} />{scrolling ? "Scrolling through 2026…" : dockLabel}</span>
        <button type="button" className="dock-open" onClick={() => onOpen(dockTarget)}>Open chapter <Icon name="arrow" size={16} /></button>
        <button type="button" className="dock-share" onClick={onShare} aria-label="Share your Wrapped"><Icon name="share" size={18} /></button>
      </div>
    </div>
  );
}
