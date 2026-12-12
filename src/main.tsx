import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import DevWrapped from "./components/DevWrapped";
import type { Report } from "./components/types";
import "./styles.css";

function App() {
  const match = window.location.pathname.match(/^\/wrapped\/([0-9a-f]{36})\/?$/i);
  const queryId = new URLSearchParams(window.location.search).get("share");
  const shareId = match?.[1] || (queryId && /^[0-9a-f]{36}$/i.test(queryId) ? queryId : null);
  const [report, setReport] = useState<Report | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(shareId));

  useEffect(() => {
    if (!shareId) return;
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/shared/${encodeURIComponent(shareId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "This public Wrapped could not be found.");
        if (!Array.isArray(data.monthly)) throw new Error("This share link was created with an earlier DevWrapped format. Ask the owner to publish a fresh 2026 Wrapped.");
        return data as Report;
      })
      .then((data) => { if (!controller.signal.aborted) setReport({ ...data, shareId }); })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "This public Wrapped could not be loaded.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [shareId]);

  if (loading) {
    return <main className="boot-screen" role="status" aria-live="polite"><span className="boot-orb" />Opening this developer journey…</main>;
  }
  return <DevWrapped initialReport={report} publicMode={Boolean(shareId)} loadError={error} />;
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
