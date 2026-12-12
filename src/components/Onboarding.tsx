"use client";
import { useEffect, useState, type FormEvent } from "react";
import { parseGitHubInput } from "./api";
import type { DiscoveredRepo, Report } from "./types";
import { Avatar, Cloud, Confetti, FloatChip, GitHubMark, Icon, IconButton, Logo, compact } from "./ui";

export type Me = {
  login: string | null;
  name?: string;
  avatar?: string;
  oauthConfigured?: boolean;
  publicLookupConfigured?: boolean;
};

/* ───────────────────────── Welcome ───────────────────────── */
export function Welcome({ me, error, onConnectedStart, onPublicStart, onDemo, onLogout }: {
  me: Me | null; error: string | null;
  onConnectedStart: (consent: boolean) => void; onPublicStart: (login: string, consent: boolean) => void;
  onDemo: () => void; onLogout: () => void;
}) {
  const [value, setValue] = useState("");
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => { setOrigin(window.location.origin); }, []);

  const connectGitHub = () => {
    if (me?.oauthConfigured === false) {
      setProblem("GitHub sign-in needs one-time setup. Follow the setup instructions below, then redeploy the site.");
      return;
    }
    window.location.assign("/api/auth/login");
  };

  const needConsent = () => { setProblem("Please tick the AI-analysis consent box first. It explains exactly what is shared."); return false; };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseGitHubInput(value);
    if ("error" in parsed) return setProblem(parsed.error);
    if (!consent) return void needConsent();
    setProblem(null);
    onPublicStart(parsed.login, consent);
  };
  const shown = problem || error;

  return (
    <div className="screen welcome" style={{ ["--bg" as string]: "url(/art/welcome-scene.svg)" }}>
      <div className="scene-bg scene-welcome" aria-hidden="true" />
      <div className="sky-fx" aria-hidden="true">
        <Cloud className="cloud-a" /><Cloud className="cloud-b" /><Cloud className="cloud-c" />
        <FloatChip i={0} className="fc fc-1" /><FloatChip i={1} className="fc fc-2" /><FloatChip i={2} className="fc fc-3" /><FloatChip i={3} className="fc fc-4" />
        <span className="spark s1" /><span className="spark s2" /><span className="spark s3" />
      </div>
      <div className="stage welcome-stage">
        <header className="welcome-top">
          <h1 className="sr-only">DevWrapped 2026 — your year in code, reimagined</h1>
          <Logo size={1.45} />
          <p className="tagline">Your year in code, reimagined.</p>
        </header>
        <div className="welcome-spacer" />
        <main className="welcome-cta">
          {me?.login ? (
            <div className="connected-card glass">
              <Avatar src={me.avatar} size={56} label={`${me.login}'s avatar`} />
              <div><b>Connected as @{me.login}</b><small>Your session is private and expires in 1 hour.</small></div>
            </div>
          ) : null}

          {me?.login ? (
            <button type="button" className="btn btn-pink btn-xl" onClick={() => (consent ? onConnectedStart(true) : needConsent())}>
              <GitHubMark size={30} /> Start my 2026 Wrapped
            </button>
          ) : (
            <button type="button" className="btn btn-pink btn-xl" onClick={connectGitHub}><GitHubMark size={30} /> Connect GitHub</button>
          )}
          {me?.login && <button type="button" className="link-btn" onClick={onLogout}>Not you? Disconnect</button>}

          {me && !me.login && me.oauthConfigured === false && (
            <section className="oauth-setup" aria-live="polite">
              <b>GitHub connection needs one-time setup</b>
              <p>Create a GitHub OAuth App, then add its Client ID, Client Secret and a 32+ character SESSION_SECRET to your Netlify environment variables.</p>
              <a href="https://github.com/settings/developers" target="_blank" rel="noreferrer">Open GitHub Developer Settings ↗</a>
              {origin && <details>
                <summary>Show the exact callback URL and Netlify steps</summary>
                <small>Set this as the OAuth App's Authorization callback URL:</small>
                <code>{origin}/api/auth/callback</code>
                <small>In Netlify → Site configuration → Environment variables, add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and SESSION_SECRET. Save, then redeploy.</small>
                <a href="https://app.netlify.com/" target="_blank" rel="noreferrer">Open Netlify ↗</a>
              </details>}
            </section>
          )}

          <div className="or-line" role="separator"><span>or</span></div>

          <form className="lookup" onSubmit={submit} noValidate>
            <label htmlFor="profile" className="pill-label">Paste GitHub Profile URL</label>
            <div className="lookup-field">
              <Icon name="link" size={22} />
              <input id="profile" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="github.com/username" value={value}
                onChange={(e) => { setValue(e.target.value); setProblem(null); }} aria-invalid={Boolean(problem)} aria-describedby="lookup-note" maxLength={120} />
              <button type="submit" className="go-btn" aria-label="Analyze this public profile"><Icon name="arrow" size={22} /></button>
            </div>
          </form>

          <label className="consent">
            <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setProblem(null); }} />
            <span>I agree to AI analysis of my contribution <em>summary</em> and <em>public</em> repository metadata. Tokens, private repositories and source code are never sent to the AI.</span>
          </label>

          {shown && <p className="alert" role="alert">{shown}</p>}

          <p className="note" id="lookup-note">
            {me?.publicLookupConfigured === false
              ? <>Public-profile URL lookup needs an optional server-side <code>GITHUB_TOKEN</code>. Connect your own GitHub account for your full personal activity.</>
              : <>Analyze public repos instantly, or connect for the full experience. Public lookup <b>cannot</b> see private repositories or account data.</>}
          </p>

          <details className="privacy">
            <summary>What does connecting do?</summary>
            <ul>
              <li>Asks GitHub for the <code>read:user</code> permission only, so contribution totals can be read.</li>
              <li>Your access token is sealed in an encrypted, HTTP-only cookie for one hour and never appears in the browser or in public reports.</li>
              <li>Private repository details are never fetched or displayed. Aggregate private activity can count toward totals if you enabled that on GitHub.</li>
              <li>Nothing is public unless you explicitly publish it from the share studio, and you can unpublish at any time.</li>
            </ul>
          </details>

          <button type="button" className="link-btn demo-link" onClick={onDemo}>Or explore the fictional demo journey →</button>
        </main>
      </div>
    </div>
  );
}

/* ───────────────────────── Analysis ───────────────────────── */
export type AnalysisState = {
  login: string; mode: "oauth" | "public" | "demo"; user: Report["user"] | null;
  repos: DiscoveredRepo[]; total: number; done: number; error: string | null; finished: boolean;
};
export const STAGES = ["Connecting to GitHub", "Discovering accessible repositories", "Analysing contribution activity", "Identifying technology signals", "Organising the monthly journey", "Preparing the Wrapped"];
const LANG_COLORS: Record<string, string> = { TypeScript: "#3178c6", JavaScript: "#f1c40f", Python: "#3fa34d", Rust: "#b7410e", Go: "#00add8", Java: "#e76f00", "C++": "#f34b7d", C: "#888", "C#": "#178600", Ruby: "#cc342d", PHP: "#777bb3", Swift: "#f05138", Kotlin: "#a97bff", HTML: "#e34c26", CSS: "#7b3fe4", Shell: "#4eaa25", Dart: "#00b4ab" };
const ICON_TONES = ["purple", "orange", "blue", "pink", "teal"];

export function Analysis({ state, onRetry, onBack }: { state: AnalysisState; onRetry: () => void; onBack: () => void }) {
  const [help, setHelp] = useState(false);
  const { done, repos, error, user } = state;
  const pill = (from: number, to: number) => (done >= to ? "done" : done >= from ? "active" : "wait");
  const p1 = pill(0, 2), p2 = pill(2, 4), p3 = pill(4, 6);
  const current = error ? "Stopped" : done >= 6 ? "Ready" : STAGES[Math.min(done, 5)];
  const statusLine = error ? "Something went wrong" : state.finished ? "Your journey is ready" : `${current}…`;
  const identity = state.mode === "oauth" ? "Connected to GitHub" : state.mode === "demo" ? "Fictional demo" : "Public profile lookup";

  return (
    <div className="screen analysis">
      <div className="scene-bg scene-meadow" aria-hidden="true" />
      <div className="sky-fx" aria-hidden="true"><Cloud className="cloud-a" /><Cloud className="cloud-c" /><Confetti count={14} /></div>
      <div className="stage">
        <div className="topbar"><IconButton icon="back" label="Cancel and go back" onClick={onBack} /><Logo small /><IconButton icon="help" label="How the analysis works" onClick={() => setHelp((h) => !h)} /></div>
        {help && (
          <div className="glass help-card" role="note">
            <b>How this works</b>
            <p>Each step below is shown only after GitHub has actually answered. The bar counts finished steps, not an estimated percentage. Repositories appear as GitHub returns them.</p>
          </div>
        )}
        <p className="eyebrow-line"><span>Your GitHub year in review</span></p>
        <div className="hero-avatar"><Avatar src={user?.avatar} size={112} label={user ? `${user.login}'s avatar` : ""} />{(user || state.mode === "demo") && <span className="badge-check"><Icon name="check" size={18} /></span>}</div>
        <div className="glass identity-card">
          <GitHubMark size={40} />
          <div><b>{identity}</b><small>@{user?.login || state.login}</small></div>
          <span className="status-dot" aria-hidden="true"><Icon name={user ? "check" : "hourglass"} size={18} /></span>
        </div>

        <ol className="stage-pills">
          {[["layers", "Discovering repositories", p1], ["chart", "Analyzing 2026 activity", p2], ["map", "Building your journey", p3]].map(([icon, label, st]) => (
            <li key={label} className={`stage-pill ${st}`} aria-current={st === "active" ? "step" : undefined}>
              <span className="pill-ico"><Icon name={st === "done" ? "check" : icon as string} size={18} /></span>{label}
              <span className="sr-only"> — {st === "done" ? "complete" : st === "active" ? "in progress" : "waiting"}</span>
            </li>
          ))}
        </ol>

        <section className="glass repos-card" aria-labelledby="rd">
          <div className="repos-head"><h2 id="rd"><Icon name="layers" size={22} /> Repositories Discovered</h2><span className="count-pill">{repos.length ? `${state.total || repos.length} found` : "searching…"}</span></div>
          {repos.length > 0 ? (
            <ul className="repo-rows">
              {repos.slice(0, 8).map((r, i) => (
                <li key={r.name} className="repo-row" style={{ animationDelay: `${i * 90}ms` }}>
                  <span className={`repo-ico tone-${ICON_TONES[i % 5]}`}><Icon name={["branch", "layers", "laptop", "chart", "rocket"][i % 5]} size={22} /></span>
                  <span className="repo-main"><b>{r.name.split("/")[1] || r.name}</b><i className="vis">{r.visibility}</i><small>{r.description || "No description provided"}</small></span>
                  <span className="repo-meta">{r.language && <span className="lang"><i style={{ background: LANG_COLORS[r.language] || "#8a7bd8" }} />{r.language}</span>}<span className="stars"><Icon name="star" size={15} fill /> {compact(r.stars)}</span></span>
                </li>
              ))}
            </ul>
          ) : error ? (
            <p className="empty">No repositories could be loaded.</p>
          ) : done >= 2 ? (
            <p className="empty">No public repositories with 2026 activity were found yet. Your monthly calendar can still tell the story.</p>
          ) : (
            <div className="skeleton-rows" aria-hidden="true"><i /><i /><i /></div>
          )}
          {state.total > 8 && <p className="more">+ {state.total - 8} more repositories included in the analysis</p>}
        </section>

        <section className="progress-panel" aria-live="polite">
          <div className="pp-top"><span className="spinner" aria-hidden="true" /><b>{statusLine}</b><span className="count-pill dark">{Math.min(done, 6)} / 6 steps</span></div>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={6} aria-valuenow={Math.min(done, 6)} aria-label="Analysis steps completed"><i style={{ width: `${(Math.min(done, 6) / 6) * 100}%` }} className={!error && done < 6 ? "pulse" : ""} /></div>
          <ul className="pp-steps">
            <li className={done >= 1 ? "ok" : ""}><Icon name={done >= 1 ? "check" : "hourglass"} size={16} /> GitHub connected</li>
            <li className={done >= 2 ? "ok" : ""}><Icon name={done >= 2 ? "check" : "hourglass"} size={16} /> {done >= 2 ? `${state.total} repositories found` : "Finding repositories"}</li>
            <li className={done >= 6 ? "ok" : ""}><Icon name={done >= 6 ? "check" : "hourglass"} size={16} /> {done >= 6 ? "Wrapped prepared" : "Processing activity"}</li>
          </ul>
          {error && (
            <div className="alert-box" role="alert"><p>{error}</p><div className="btn-row"><button type="button" className="btn btn-pink" onClick={onRetry}>Try again</button><button type="button" className="btn btn-ghost" onClick={onBack}>Back</button></div></div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ───────────────────────── Grand reveal ───────────────────────── */
export function Reveal({ report, onBegin, onSkip }: { report: Report; onBegin: () => void; onSkip: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOpen(true), 250); return () => clearTimeout(t); }, []);
  const mode = report.sample ? "Fictional demo" : report.connected ? "GitHub Connected" : "Public profile";
  return (
    <div className={`screen reveal ${open ? "is-open" : ""}`}>
      <div className="scene-bg scene-reveal" aria-hidden="true" />
      <div className="rays" aria-hidden="true" />
      <Confetti count={44} />
      <div className="curtain curtain-l" aria-hidden="true"><i className="tassel" /></div>
      <div className="curtain curtain-r" aria-hidden="true"><i className="tassel" /></div>
      <div className="stage reveal-stage">
        <Logo size={1.15} />
        <div className="gift" aria-hidden="true"><span>&lt;/&gt;</span></div>
        <div className="glass reveal-card">
          <div className="reveal-avatar"><Avatar src={report.user.avatar} size={96} label={`${report.user.login}'s avatar`} /></div>
          <span className="pill-status"><GitHubMark size={20} /> {mode}<Icon name="check" size={16} /></span>
          <h1>Your <em>2026</em><br />Journey is Ready</h1>
          <p className="reveal-sub">{report.user.name || report.user.login} · @{report.user.login}</p>
          <button type="button" className="btn btn-pink btn-xl" onClick={onBegin} autoFocus>Begin Journey <Icon name="arrow" size={24} /></button>
          <button type="button" className="link-btn" onClick={onSkip}>Skip straight to the map</button>
        </div>
      </div>
    </div>
  );
}
