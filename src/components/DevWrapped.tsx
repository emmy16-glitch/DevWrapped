"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  let best = 0;
  r.monthly.forEach((m, i) => { if (m.available && m.total > 0) best = i; });
  return best;
}

export default function DevWrapped({ initialReport, publicMode = false, loadError = null }: { initialReport?: Report; publicMode?: boolean; loadError?: string | null }) {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>(publicMode ? "overview" : "welcome");
  const [report, setReport] = useState<Report | null>(initialReport ?? null);
  const [month, setMonth] = useState(initialReport ? defaultMonth(initialReport) : 0);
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
    setScreen(s);
    if (m !== undefined) setMonth(m);
    window.history.pushState({ dw: true, screen: s, month: m }, "");
    if (s !== "map") window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Session + OAuth return handling + browser history.
  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    window.history.replaceState({ dw: true, screen: publicMode ? "overview" : "welcome" }, "");
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setMe({
        login: d.login ?? null,
        name: d.name ?? undefined,
        avatar: d.avatar ?? undefined,
        oauthConfigured: d.oauthConfigured === true,
        publicLookupConfigured: d.publicLookupConfigured === true,
        callbackUrl: d.callbackUrl ?? undefined,
      }))
      .catch(() => setMe({ login: null, oauthConfigured: false, publicLookupConfigured: false }));
    const q = new URLSearchParams(location.search);
    const err = q.get("error");
    if (err === "oauth") setNotice("GitHub sign-in did not complete. Please try again, or paste a public profile URL instead.");
    if (err === "oauth-config") setNotice("GitHub sign-in needs setup in Netlify. Add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and a 32+ character SESSION_SECRET under Site configuration → Environment variables, then redeploy. See docs/NETLIFY_GITHUB_OAUTH_SETUP.md in the GitHub repository.");
    if (err || q.get("connected")) window.history.replaceState(window.history.state, "", location.pathname);
    const pop = (e: PopStateEvent) => {
      const st = e.state as { dw?: boolean; screen?: Screen; month?: number } | null;
      let s: Screen = st?.dw && st.screen ? st.screen : publicMode ? "overview" : "welcome";
      if (s === "analysis") s = "welcome";
      setScreen(s);
      if (typeof st?.month === "number") setMonth(st.month);
      setRepoName(null); setStory(false);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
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
  }, [navigate]);

  const runDemo = () => {
    clearRun();
    lastReq.current = null;
    const r = sample() as unknown as Report;
    setAnalysis(blankAnalysis("demo-builder", "demo"));
    navigate("analysis");
    const plan: [number, (a: AnalysisState) => AnalysisState][] = [
      [350, (a) => ({ ...a, done: 1, user: r.user })],
      [800, (a) => ({ ...a, done: 2, total: r.repos.length, repos: r.repos.map((x) => ({ name: x.name, description: x.description, language: x.language, stars: x.stars, visibility: "public" })) })],
      [1300, (a) => ({ ...a, done: 3 })], [1700, (a) => ({ ...a, done: 4 })], [2100, (a) => ({ ...a, done: 5 })],
    ];
    plan.forEach(([t, fn]) => timers.current.push(setTimeout(() => setAnalysis((a) => (a ? fn(a) : a)), t)));
    timers.current.push(setTimeout(() => finishRun(r), 2500));
  };

  const retry = () => { if (lastReq.current) void run(lastReq.current.body, lastReq.current.mode, lastReq.current.login); else runDemo(); };
  const cancel = () => { clearRun(); setAnalysis(null); setScreen("welcome"); window.history.replaceState({ dw: true, screen: "welcome" }, ""); };
  const logout = async () => { try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* ignore */ } setMe(null); };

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
    else if (publicMode) router.push("/");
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
        <Overview report={report} publicMode={publicMode} isOwner={isOwner}
          onBack={() => { setScreen("welcome"); setReport(publicMode ? report : null); window.history.pushState({ dw: true, screen: "welcome" }, ""); }}
          onJourney={() => navigate("map", month)} onShare={openShare} onStory={() => setStory(true)} onRepo={setRepoName} onUnpublish={confirmUnpublish} />
      )}
      {screen === "map" && <JourneyMap report={report} month={month} onActive={onActive} onOpen={(m) => navigate("chapter", m)} onBack={() => navigate("overview")} onShare={openShare} />}
      {screen === "chapter" && (
        <ChapterView report={report} month={month} paused={Boolean(repoName) || story}
          onMonth={(m) => navigate("chapter", m)} onMap={() => navigate("map", month)} onShare={openShare} onRepo={setRepoName} onFinish={openShare} />
      )}
      {screen === "share" && (
        <ShareStudio report={report} publicMode={publicMode} isOwner={isOwner} onBack={leaveShare}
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
      <div className="stage"><div className="glass problem"><h1>Report unavailable</h1><p>{message}</p><Link className="btn btn-pink" href="/">Make your own DevWrapped</Link></div></div>
    </div>
  );
}
