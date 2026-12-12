"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

export const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "—" : Number(n).toLocaleString("en-US"));
export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeToMotionPreference = (onChange: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(MOTION_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const getMotionPreference = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(MOTION_QUERY).matches;
const getServerMotionPreference = () => false;

const PATHS: Record<string, ReactNode> = {
  back: <path d="M15 5l-7 7 7 7M8 12h12" />,
  share: <><circle cx="18" cy="5" r="2.6" /><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="19" r="2.6" /><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.5 1-1.5 2M12 17h.01" /></>,
  branch: <><circle cx="6" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="9" r="2.2" /><path d="M6 7.2v9.6M18 11.2c0 4-6 3-11 6" /></>,
  layers: <><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5M3 17.5l9 5 9-5" /></>,
  rocket: <><path d="M14 4c3 0 6 1 6 1s1 3 1 6c-2 3-5 5-8 6l-5-5c1-3 3-6 6-8z" /><circle cx="14.5" cy="9.5" r="1.6" /><path d="M7 14l-3 1 2 2M10 17l-1 3-2-2M5 19l-1 1" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />,
  cap: <><path d="M2 9l10-5 10 5-10 5L2 9z" /><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6" /></>,
  chart: <path d="M5 20V12M12 20V5M19 20v-9" />,
  laptop: <><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2 19h20" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  down: <path d="M6 9l6 6 6-6" />,
  up: <path d="M6 15l6-6 6 6" />,
  right: <path d="M9 5l7 7-7 7" />,
  left: <path d="M15 5l-7 7 7 7" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  link: <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  hourglass: <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></>,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  pin: <><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></>,
  book: <path d="M12 6c-2-1.3-5-1.5-8-1v13c3-.5 6-.3 8 1 2-1.3 5-1.5 8-1V5c-3-.5-6-.3-8 1zM12 6v13" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /></>,
  bolt: <path d="M13 3L5 13.5h6L10 21l9-11h-6l0-7z" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></>,
  palette: <><path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2.1-.5-1.3.3-2.4 1.7-2.4H17a4 4 0 004-4c0-5-4-9.5-9-9.5z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10.5" cy="7.5" r="1" /><circle cx="15" cy="7.8" r="1" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />,
  commit: <><circle cx="12" cy="12" r="3.5" /><path d="M2 12h6.5M15.5 12H22" /></>,
};

export function Icon({ name, size = 22, className = "", fill = false }: { name: string; size?: number; className?: string; fill?: boolean }) {
  return (
    <svg className={`ico ${className}`} width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

export function GitHubMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

export function Logo({ size = 1, small = false }: { size?: number; small?: boolean }) {
  return (
    <div className={`logo ${small ? "logo-small" : ""}`} style={{ ["--ls" as string]: size }} role="img" aria-label="DevWrapped 2026">
      <span className="logo-chip" aria-hidden="true">&lt;/&gt;</span>
      <span className="logo-word" aria-hidden="true">DevWrapped</span>
      <span className="logo-year" aria-hidden="true">2026</span>
    </div>
  );
}

// Original DevWrapped mascot ("Dev-Cat"): used as the default avatar and fallback.
export function Mascot({ size = 96, laptop = false }: { size?: number; laptop?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="DevWrapped mascot" className="mascot">
      <defs>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4b3f8f" /><stop offset="1" stopColor="#2a1f66" /></linearGradient>
        <radialGradient id={`f${id}`} cx=".5" cy=".4" r=".7"><stop offset="0" stopColor="#3a3340" /><stop offset="1" stopColor="#15111c" /></radialGradient>
      </defs>
      <path d="M14 120c2-26 20-36 46-36s44 10 46 36z" fill={`url(#h${id})`} />
      <path d="M44 88c4 8 28 8 32 0l-3-6H47z" fill="#6a5bd0" />
      <path d="M26 44L22 12l24 14zM94 44l4-32-24 14z" fill="#15111c" />
      <path d="M29 36l-2-14 11 7zM91 36l2-14-11 7z" fill="#e58bb8" />
      <ellipse cx="60" cy="58" rx="40" ry="34" fill={`url(#f${id})`} />
      <ellipse cx="60" cy="66" rx="25" ry="19" fill="#fff4e6" />
      <ellipse cx="46" cy="60" rx="5" ry="6.5" fill="#15111c" /><ellipse cx="74" cy="60" rx="5" ry="6.5" fill="#15111c" />
      <circle cx="47.600" cy="57.500" r="1.800" fill="#fff" /><circle cx="75.600" cy="57.500" r="1.800" fill="#fff" />
      <path d="M55 70q5 5 10 0" stroke="#15111c" strokeWidth="2.600" fill="none" strokeLinecap="round" />
      <path d="M58 66h4l-2 2.500z" fill="#e58bb8" />
      <circle cx="37" cy="68" r="4" fill="#ff9ac4" opacity=".55" /><circle cx="83" cy="68" r="4" fill="#ff9ac4" opacity=".55" />
      {laptop && <g><rect x="34" y="92" width="52" height="26" rx="4" fill="#5a4bd1" /><text x="60" y="110" textAnchor="middle" fontSize="13" fontWeight="800" fill="#bfe8ff" fontFamily="monospace">&lt;/&gt;</text></g>}
    </svg>
  );
}

export function Avatar({ src, size = 96, ring = true, label }: { src?: string | null; size?: number; ring?: boolean; label?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);
  return (
    <span className={`avatar ${ring ? "avatar-ring" : ""}`} style={{ width: size, height: size }}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label || ""} width={size} height={size} referrerPolicy="no-referrer" onError={() => setFailedSrc(src ?? null)} />
      ) : (
        <Mascot size={size} />
      )}
    </span>
  );
}

export function Cloud({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={`cloud ${className}`} style={style} viewBox="0 0 200 90" aria-hidden="true" focusable="false">
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#dfe9ff" /></linearGradient></defs>
      <g fill="url(#cg)"><circle cx="34" cy="66" r="17" /><circle cx="62" cy="52" r="26" /><circle cx="98" cy="42" r="31" /><circle cx="140" cy="54" r="26" /><circle cx="168" cy="66" r="17" /><ellipse cx="100" cy="68" rx="78" ry="16" /></g>
    </svg>
  );
}

const GLYPHS = [
  { g: "</>", c: "purple" }, { g: ">_", c: "blue" }, { g: "{ }", c: "pink" }, { g: "⑂", c: "gold" },
];
export function FloatChip({ i = 0, className = "", style }: { i?: number; className?: string; style?: React.CSSProperties }) {
  const k = GLYPHS[i % GLYPHS.length];
  return <span className={`chip3d chip-${k.c} ${className}`} style={style} aria-hidden="true">{k.g}</span>;
}

export function Confetti({ count = 36 }: { count?: number }) {
  const colors = ["#ffc83d", "#ff4fa6", "#7c4dff", "#3ee0ff", "#6be37a"];
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const r = (i * 9301 + 49297) % 233280 / 233280;
        return <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(r * 3).toFixed(2)}s`, animationDuration: `${(4 + r * 3).toFixed(2)}s`, transform: `rotate(${Math.round(r * 360)}deg)`, width: 7 + (i % 4) * 2, height: 12 + (i % 3) * 3 }} />;
      })}
    </div>
  );
}

export function Counter({ value, className = "" }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0);
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, getMotionPreference, getServerMotionPreference);
  useEffect(() => {
    if (reducedMotion || value === 0) {
      const raf = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf);
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reducedMotion]);
  const displayValue = reducedMotion || value === 0 ? value : shown;
  return <span className={className} aria-label={fmt(value)}><span aria-hidden="true">{fmt(displayValue)}</span></span>;
}

export function IconButton({ icon, label, onClick, tone = "blue", href }: { icon: string; label: string; onClick?: () => void; tone?: "blue" | "pink"; href?: string }) {
  const cls = `round-btn round-${tone}`;
  if (href) return <a className={cls} href={href} aria-label={label}><Icon name={icon} /></a>;
  return <button type="button" className={cls} onClick={onClick} aria-label={label} title={label}><Icon name={icon} /></button>;
}

// Accessible disclosure used for the chapter sections.
export function Section({ id, icon, tone, title, subtitle, open, onToggle, children }: { id: string; icon: string; tone: string; title: string; subtitle: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className={`acc acc-${tone} ${open ? "is-open" : ""}`}>
      <h3 className="acc-head">
        <button type="button" aria-expanded={open} aria-controls={`${id}-panel`} id={`${id}-btn`} onClick={onToggle}>
          <span className="acc-icon"><Icon name={icon} size={26} /></span>
          <span className="acc-text"><b>{title}</b><small>{subtitle}</small></span>
          <span className="acc-pill">{open ? "Collapse" : "Expand"}<Icon name={open ? "up" : "down"} size={16} /></span>
        </button>
      </h3>
      <div className="acc-body" id={`${id}-panel`} role="region" aria-labelledby={`${id}-btn`} hidden={!open}>
        <div className="acc-inner">{children}</div>
      </div>
    </section>
  );
}

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) { el.classList.add("in"); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
