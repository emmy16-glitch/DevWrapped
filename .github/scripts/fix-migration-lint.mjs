import { readFile, writeFile } from "node:fs/promises";

async function patch(path, replacements) {
  let source = await readFile(path, "utf8");
  for (const [before, after] of replacements) {
    if (!source.includes(before)) {
      throw new Error(`Expected source fragment not found in ${path}: ${before.slice(0, 100)}`);
    }
    source = source.replace(before, after);
  }
  await writeFile(path, source);
}

await patch("src/components/DevWrapped.tsx", [
  [
    '"use client";\nimport { useCallback, useEffect, useRef, useState } from "react";',
    '"use client";\nimport Link from "next/link";\nimport { useRouter } from "next/navigation";\nimport { useCallback, useEffect, useRef, useState } from "react";'
  ],
  [
    'export default function DevWrapped({ initialReport, publicMode = false, loadError = null }: { initialReport?: Report; publicMode?: boolean; loadError?: string | null }) {\n  const [screen, setScreen]',
    'export default function DevWrapped({ initialReport, publicMode = false, loadError = null }: { initialReport?: Report; publicMode?: boolean; loadError?: string | null }) {\n  const router = useRouter();\n  const [screen, setScreen]'
  ],
  ['else if (publicMode) window.location.href = "/";', 'else if (publicMode) router.push("/");'],
  [
    '<a className="btn btn-pink" href="/">Make your own DevWrapped</a>',
    '<Link className="btn btn-pink" href="/">Make your own DevWrapped</Link>'
  ],
  ['    // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [navigate]);', '  }, [navigate]);']
]);

await patch("src/components/ShareStudio.tsx", [
  [
    'import { useCallback, useEffect, useMemo, useRef, useState } from "react";',
    'import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";'
  ],
  [
    'const ALL_STATS = Object.keys(STAT_LABELS) as StatKey[];',
    'const ALL_STATS = Object.keys(STAT_LABELS) as StatKey[];\nconst subscribeToNoBrowserEvents = () => () => {};\nconst getBrowserOrigin = () => window.location.origin;\nconst getServerOrigin = () => "";\nconst getNativeShareSupport = () => typeof navigator !== "undefined" && typeof navigator.share === "function";\nconst getServerNativeShareSupport = () => false;'
  ],
  ['  const [canNative, setCanNative] = useState(false);\n', ''],
  ['  const [origin, setOrigin] = useState("");\n', ''],
  [
    '  const kind: Kind = KINDS[kindIdx].id;\n\n  useEffect(() => { setCanNative(typeof navigator !== "undefined" && "share" in navigator); setOrigin(location.origin); }, []);',
    '  const kind: Kind = KINDS[kindIdx].id;\n  const canNative = useSyncExternalStore(subscribeToNoBrowserEvents, getNativeShareSupport, getServerNativeShareSupport);\n  const origin = useSyncExternalStore(subscribeToNoBrowserEvents, getBrowserOrigin, getServerOrigin);'
  ]
]);

await patch("src/components/ui.tsx", [
  [
    'import { useEffect, useId, useRef, useState, type ReactNode } from "react";',
    'import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";'
  ],
  [
    'export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;',
    'export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;\nconst MOTION_QUERY = "(prefers-reduced-motion: reduce)";\nconst subscribeToMotionPreference = (onChange: () => void) => {\n  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};\n  const media = window.matchMedia(MOTION_QUERY);\n  media.addEventListener("change", onChange);\n  return () => media.removeEventListener("change", onChange);\n};\nconst getMotionPreference = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(MOTION_QUERY).matches;\nconst getServerMotionPreference = () => false;'
  ],
  [
    '  const [failed, setFailed] = useState(false);\n  useEffect(() => setFailed(false), [src]);',
    '  const [failedSrc, setFailedSrc] = useState<string | null>(null);\n  const failed = Boolean(src && failedSrc === src);'
  ],
  ['onError={() => setFailed(true)}', 'onError={() => setFailedSrc(src ?? null)}'],
  [
    '  const [shown, setShown] = useState(0);\n  useEffect(() => {\n    if (prefersReducedMotion() || value === 0) { setShown(value); return; }',
    '  const [shown, setShown] = useState(0);\n  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, getMotionPreference, getServerMotionPreference);\n  useEffect(() => {\n    if (reducedMotion || value === 0) {\n      const raf = requestAnimationFrame(() => setShown(value));\n      return () => cancelAnimationFrame(raf);\n    }'
  ],
  ['  }, [value]);\n  return <span className={className} aria-label={fmt(value)}><span aria-hidden="true">{fmt(shown)}</span></span>;',
   '  }, [value, reducedMotion]);\n  const displayValue = reducedMotion || value === 0 ? value : shown;\n  return <span className={className} aria-label={fmt(value)}><span aria-hidden="true">{fmt(displayValue)}</span></span>;']
]);

console.log("Applied verified lint fixes to DevWrapped, ShareStudio and UI primitives.");
