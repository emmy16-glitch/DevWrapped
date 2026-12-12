"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { sample } from "../../lib/sample.js";
import { streamReport, type ReportRequest } from "./api";
import { ChapterView } from "./Chapter";
import { JourneyMap } from "./JourneyMap";
import { Analysis, Reveal, Welcome, type AnalysisState, type Me } from "./Onboarding";
import { Overview, Story } from "./Overview";
import { RepoModal } from "./RepoModal";
import { ShareStudio } from "./ShareStudio";
import type { Report, Screen, StageEvent } from "./types";

const STAGE_DONE: Record<string, number> = { connect: 1, discover: 2, activity: 3, signals: 4, journey: 5, prepare: 5 };
const blankAnalysis = (login: string, mode: AnalysisState["mode"]): AnalysisState => ({ login, mode, user: null, repos: [], total: 0, done: 0, error: null, finished: false });

function defaultMonth(r: Report) {
  const firstActive = r.monthly.findIndex((m) => m.available && m.total > 0);
  return firstActive >= 0 ? firstActive : 0;
}

function initialScreen(publicMode: boolean): Screen {
  if (!publicMode) return "welcome";
  const view = new URLSearchParams(window.location.search).get("view");
  return view === "map" || view === "chapter" || view === "share" ? view : "overview";
}

function initialMonth(r: Report): number {
  const value = Number(new URLSearchParams(window.location.search).get("month"));
  return Number.isInteger(value) && value >= 1 && value <= 12 ? value - 1 : defaultMonth(r);
}

export default function DevWrapped({ initialReport, publicMode = false, loadError = null }: { initialReport?: Report; publicMode?: boolean; loadError?: string | null }) {
  const [screen, setScreen] = useState<Screen>(() => initialScreen(publicMode));
  const [report, setReport] = useState<Report | null>(initialReport ?? null);
  const [month, setMonth] = useState(initialReport ? initialMonth(initialReport) : 0);
  const [me, setMe] = useState<Me | null>(null);
  const [notice, setNotice] = useState<string | null>(loadError);
  const [analysis, setAnalysis] = useState<AnalysisState | null>(null);
  const [repoName, setRepoName] = useState<string | null>(null);
  const [story, setStory] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lastReq = useRef<{ body: ReportRequest; mode: AnalysisState["mode"]; login: string } | null>(null);
  const shareFrom = useRef<{ screen: Screen; month: number }>({ screen: "overview", month: 0 });
  const mounted = useRef(false);

  const navigate = useCallback((s: Screen, m?: number) => {
    const activeMonth = m ?? month;
    setScreen(s);
    if (m !== undefined) setMonth(m);
    const state = { dw: true, screen: s, month: activeMonth };
    if (report?.shareId) {
      const params = new URLSearchParams();
      params.set("view", s);
      if (s === "map" || s === "chapter" || s === "share") params.set("month", String(activeMonth + 1));
      window.history.pushState(state, "", `/wrapped/${report.shareId}?${params.toString()}`);
    } else {
      window.history.pushState(state, "");
    }
    if (s !== "map") window.scrollTo({ top: 0, behavior: "auto" });
  }, [month, report?.shareId]);

  // Session + OAuth return handling + browser history.
  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    window.history.replaceState({ dw: true, screen, month }, "", window.location.href);
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((d) => setMe(d.login ? { login: d.login, avatar: d.avatar } : null)).catch(() => setMe(null));
    const q = new URLSearchParams(location.search);
    const err = q.get("error");
    if (err === "oauth") setNotice("GitHub sign-in did not complete. Please try again, or paste a public profile URL instead.");
    if (err === "oauth-config") setNotice("GitHub sign-in is not configured on this server yet. You can still use a public profile URL (if a server token is set) or the fictional demo.");
    if (err || q.get("connected")) window.history.replaceState(window.history.state, "", location.pathname);
    const pop = (e: PopStateEvent) => {
      const st = e.state as { dw?: boolean; screen?: Screen; month?: number } | null;
      let s: Screen = st?.dw && st.screen ? st.screen : initialScreen(publicMode);
      if (s === "analysis") s = "welcome";
      setScreen(s);
      if (typeof st?.month === "number") setMonth(st.month);
      else if (publicMode && initialReport) setMonth(initialMonth(initialReport));
      setRepoName(null); setStory(false);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  // Register once: screen/month changes must not remove the browser back/forward listener.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicMode]);

  useEffect(() => () => { abort.current?.abort(); timers.current.forEach(clearTimeout); }, []);

  const clearRun = () => { abort.current?.abort(); abort.current = null; timers.current.forEach(clearTimeout); timers.current = []; };

  const finishRun = (r: Report) => {
    setReport(r);
    setMonth(defaultMonth(r));
    setAnalysis((a) => (a ? { ...a, done: 6, finished: true } : a));
    timers.current.push(setTimeout(() => { setScreen("reveal"); window.history.replaceState({ dw: true, screen: "reveal" }, ""); }, 900));
  };

  const run = useCallback(async (body: ReportRequest, mode: AnalysisState["mode"], login: string) => {
    clearRun();
    lastReq.current = { body, mode, login };
    setAnalysis(blankAnalysis(login, mode));
    navigate("analysis");
    const ctl = new AbortController();
    abort.current = ctl;
    const onStage = (e: StageEvent) => setAnalysis((a) => a && {
      ...a, done: Math.max(a.done, STAGE_DONE[e.stage] ?? a.done), user: e.user ?? a.user,
      repos: e.repos ?? a.repos, total: e.total ?? a.total,
    });
    try {
      const r = await streamReport(body, onStage, ctl.signal);
      if (!ctl.signal.aborted) finishRun(r);
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setAnalysis((a) => a && { ...a, error: (e as Error).message || "Something went wrong. Please retry." });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const runDemo = () => {
    clearRun();
    lastReq.current = null;
    const r = sample() as unknown as Report;
    const firstMonth = defaultMonth(r);
    setReport(r);
    setMonth(firstMonth);
    setAnalysis(null);
    setNotice(null);
    setScreen("reveal");
    window.history.replaceState({ dw: true, screen: "reveal", month: firstMonth }, "");
  };

  const retry = () => { if (lastReq.current) void run(lastReq.current.body, lastReq.current.mode, lastReq.current.login); else runDemo(); };
  const cancel = () => { clearRun(); setAnalysis(null); setScreen("welcome"); window.history.replaceState({ dw: true, screen: "welcome" }, ""); };
  const logout = async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* ignore */ }
    setMe(null);
    if (!publicMode) { setReport(null); setAnalysis(null); setScreen("welcome"); window.history.pushState({ dw: true, screen: "welcome" }, "", "/"); }
  };

  const isOwner = Boolean(me?.login && report && me.login.toLowerCase() === report.user.login.toLowerCase());

  const unpublish = async (): Promise<string | null> => {
    if (!report?.shareId) return "This report is not published.";
    try {
      const res = await fetch(`/api/shared/${report.shareId}`, { method: "DELETE" });
      if (!res.ok) return res.status === 403 ? "Only the signed-in owner can unpublish this report." : "Could not unpublish right now. Please retry.";
      setReport((r) => (r ? { ...r, shareId: undefined } : r));
      return null;
    } catch { return "Network problem while unpublishing. Please retry."; }
  };
  const confirmUnpublish = async () => {
    if (!window.confirm("Unpublish this report? The public link will stop working immediately.")) return;
    const err = await unpublish();
    if (err) setNotice(err);
    else if (publicMode) window.location.href = "/";
  };

  const openShare = () => { shareFrom.current = { screen, month }; navigate("share"); };
  const leaveShare = () => navigate(shareFrom.current.screen === "share" ? "overview" : shareFrom.current.screen, shareFrom.current.month);
  const onActive = useCallback((m: number) => setMonth(m), []);

  if (screen === "welcome" || !report) {
    if (screen === "analysis" && analysis) {
      return <Analysis state={analysis} onRetry={retry} onBack={cancel} />;
    }
    if (publicMode && !report) {
      return <PublicProblem message={notice || "This report is unavailable."} />;
    }
    return (
      <Welcome me={me} error={notice}
        onConnectedStart={(c) => void run({ consent: c }, "oauth", me?.login || "")}
        onPublicStart={(login, c) => void run({ login, consent: c }, "public", login)}
        onDemo={runDemo} onLogout={logout} />
    );
  }

  return (
    <>
      {screen === "analysis" && analysis && <Analysis state={analysis} onRetry={retry} onBack={cancel} />}
      {screen === "reveal" && <Reveal report={report} onBegin={() => navigate("overview")} onSkip={() => navigate("map", month)} />}
      {screen === "overview" && (
        <Overview report={report} publicMode={publicMode} isOwner={isOwner} hasSession={Boolean(me?.login)}
          onBack={() => { setScreen("welcome"); setReport(publicMode ? report : null); window.history.pushState({ dw: true, screen: "welcome" }, ""); }}
          onJourney={() => navigate("map", month)} onShare={openShare} onStory={() => setStory(true)} onRepo={setRepoName} onUnpublish={confirmUnpublish} onLogout={logout} />
      )}
      {screen === "map" && <JourneyMap report={report} month={month} onActive={onActive} onOpen={(m) => navigate("chapter", m)} onBack={() => navigate("overview")} onShare={openShare} />}
      {screen === "chapter" && (
        <ChapterView report={report} month={month} paused={Boolean(repoName) || story}
          onMonth={(m) => navigate("chapter", m)} onMap={() => navigate("map", month)} onShare={openShare} onRepo={setRepoName} onFinish={openShare} />
      )}
      {screen === "share" && (
        <ShareStudio report={report} publicMode={publicMode} isOwner={isOwner}
          shareView={shareFrom.current.screen === "chapter" || shareFrom.current.screen === "map" ? shareFrom.current.screen : "overview"}
          shareMonth={shareFrom.current.month} onBack={leaveShare}
          onPatch={(p) => setReport((r) => (r ? { ...r, ...p } : r))} onUnpublish={unpublish} />
      )}
      {notice && <p className="toast" role="alert">{notice}<button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">×</button></p>}
      {repoName && <RepoModal report={report} name={repoName} month={screen === "chapter" || screen === "map" ? month : null} onClose={() => setRepoName(null)} />}
      {story && <Story report={report} onClose={() => setStory(false)} onShare={() => { setStory(false); openShare(); }} />}
    </>
  );
}

function PublicProblem({ message }: { message: string }) {
  return (
    <div className="screen welcome">
      <div className="scene-bg scene-welcome" aria-hidden="true" />
      <div className="stage"><div className="glass problem"><h1>Report unavailable</h1><p>{message}</p><a className="btn btn-pink" href="/">Make your own DevWrapped</a></div></div>
    </div>
  );
}
