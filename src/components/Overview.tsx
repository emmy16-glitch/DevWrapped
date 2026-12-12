"use client";
import { useEffect, useRef, useState } from "react";
import { archetype, timelineHighlights } from "../../lib/chapters.js";
import { slides } from "../../lib/story-data.js";
import type { Report } from "./types";
import { Avatar, Cloud, Counter, FloatChip, GitHubMark, Icon, IconButton, Logo, compact, fmt, prettyDate, useReveal, LANG_COLORS } from "./ui";

const TL_ICONS = ["sparkle", "bolt", "branch", "star"];

export function Overview({ report, publicMode, isOwner, hasSession, onBack, onJourney, onShare, onStory, onRepo, onUnpublish, onLogout }: {
  report: Report; publicMode: boolean; isOwner: boolean; hasSession: boolean;
  onBack: () => void; onJourney: () => void; onShare: () => void; onStory: () => void; onRepo: (name: string) => void; onUnpublish: () => void; onLogout: () => void;
}) {
  const first = (report.user.name || report.user.login).split(/\s+/)[0];
  const stars = report.publicSummary?.stars ?? report.repos.reduce((a, r) => a + (r.stars || 0), 0);
  const repositoryCount = report.publicSummary?.repositories ?? report.repos.length;
  const highlights = timelineHighlights(report) as { month: number; short: string; note: string }[];
  const allProjects = [...report.repos].sort((a, b) => b.activity - a.activity);
  const featured = allProjects.slice(0, 3);
  const moreProjects = allProjects.slice(3);
  const arch = archetype(report) as { name: string; source: string; tags: string[] };
  const archetypeCopy = `${fmt(report.stats.total)} contributions across ${fmt(report.stats.active)} active days and ${fmt(report.repos.length)} public repositories. ${report.languages[0]?.[0] ? `${report.languages[0][0]} is the most common primary language in your repository evidence.` : "No single primary language dominates the public repository evidence."} This is a playful label based on visible activity, not a measure of personality or mastery.`;
  const cardRef = useReveal<HTMLDivElement>();
  const tlRef = useReveal<HTMLDivElement>();
  const prRef = useReveal<HTMLDivElement>();
  const arRef = useReveal<HTMLDivElement>();

  return (
    <div className="screen overview">
      <div className="scene-bg scene-overview" aria-hidden="true" />
      <div className="sky-fx" aria-hidden="true"><Cloud className="cloud-a" /><Cloud className="cloud-c" /><FloatChip i={0} className="fc fc-1" /><FloatChip i={1} className="fc fc-2" /><FloatChip i={2} className="fc fc-3" /><FloatChip i={3} className="fc fc-4" /></div>
      <div className="stage wide">
        <div className="topbar">
          {publicMode ? <IconButton icon="back" label="Create your own Wrapped" href="/" /> : <IconButton icon="back" label="Back to start" onClick={onBack} />}
          <Logo small />
          <div className="topbar-actions"><IconButton icon="share" label="Open share studio" onClick={onShare} />{hasSession && <IconButton icon="log-out" label="Log out of GitHub" onClick={onLogout} />}</div>
        </div>

        {publicMode && (
          <div className="glass public-banner" role="note">
            <span><b>Public Wrapped</b> · shared by @{report.user.login}. {report.sample ? "Fictional demo data." : "Anyone with the link can explore it."}</span>
            {isOwner && <button type="button" className="btn btn-ghost btn-sm" onClick={onUnpublish}>Unpublish</button>}
          </div>
        )}

        <header className="ov-hero">
          <p className="eyebrow-line"><span>Your GitHub year in review</span></p>
          <h1 className="ov-title">{first}&rsquo;s <em>2026</em><br />Developer Journey</h1>
          <p className="ribbon">A year of real GitHub activity, turned into a journey. {report.sample && <b>(Fictional demo)</b>}</p>
          <p className="trust-line">{report.sample ? "Fictional demo data · invented repositories and counts" : report.ai ? "Real GitHub data · AI-written summaries · Demo is fictional" : "Real GitHub data · Evidence-based summaries · Demo is fictional"}</p>
          <div className="hero-avatar"><Avatar src={report.user.avatar} size={112} label={`${report.user.login}'s avatar`} /></div>
          <a className="handle-chip" href={report.sample ? undefined : (report.user.url || `https://github.com/${report.user.login}`)} target="_blank" rel="noopener noreferrer"><GitHubMark size={20} /> @{report.user.login}</a>
        </header>

        <div className="glass stat-panel reveal-up" ref={cardRef} role="group" aria-label="Year at a glance">
          <div className="stat"><span className="stat-ico tone-purple"><Icon name="branch" size={26} /></span><b><Counter value={report.stats.total} /></b><small>Contributions</small></div>
          <div className="stat"><span className="stat-ico tone-blue"><Icon name="layers" size={26} /></span><b><Counter value={repositoryCount} /></b><small>Repositories</small></div>
          <div className="stat"><span className="stat-ico tone-orange"><Icon name="rocket" size={26} /></span><b><Counter value={report.counts.pullRequests} /></b><small>Pull requests</small></div>
          {stars > 1 ? (
            <div className="stat"><span className="stat-ico tone-gold"><Icon name="star" size={26} fill /></span><b><Counter value={stars} /></b><small>Current stars*</small></div>
          ) : (
            <div className="stat"><span className="stat-ico tone-gold"><Icon name="calendar" size={26} /></span><b><Counter value={report.stats.active} /></b><small>Active days</small></div>
          )}
        </div>
        <p className="fine">Contributions is GitHub&rsquo;s calendar total and can include aggregate private or other activity; monthly chapters break it down by type with an &ldquo;other contributions&rdquo; remainder so the parts sum to the total.{stars > 1 ? " *Current stars across all qualifying public repositories in this report, not stars earned in 2026; featured projects are only the top three by recorded 2026 activity, so an unfeatured repository may account for the total." : ""}</p>

        <details className="glass coverage data-trust" open>
          <summary>How to read this data</summary>
          <p>{report.coverage}</p>
          <p>Contribution totals can include aggregate private or internal activity when GitHub exposes it; only public repository details appear here. Technology signals come from current public metadata and are not proof of mastery or when a skill was learned.</p>
          {report.ai?.roadmap?.length ? <><b>AI-suggested next steps for 2027</b><ul>{report.ai.roadmap.map((x) => <li key={x}>{x}</li>)}</ul></> : null}
        </details>

        <section className="timeline-card reveal-up" ref={tlRef} aria-labelledby="tl">
          <h2 id="tl"><Icon name="calendar" size={22} /> 2026 Timeline Highlights</h2>
          {highlights.length ? (
            <ol className="tl-nodes">
              {highlights.map((h, i) => (
                <li key={h.month}><span className={`tl-dot tl-${i % 4}`}><Icon name={TL_ICONS[i % 4]} size={22} /></span><b className="tl-month">{h.short}</b><small>{h.note}</small></li>
              ))}
            </ol>
          ) : <p className="empty light">No recorded contributions yet, so there are no highlights to show.</p>}
        </section>

        <section className="glass featured reveal-up" ref={prRef} aria-labelledby="fp">
          <div className="repos-head"><h2 id="fp"><Icon name="layers" size={22} /> Featured Projects from 2026</h2><span className="count-pill">Top {featured.length} · {allProjects.length} public projects</span></div>
          {featured.length ? (
            <ul className="repo-rows">
              {featured.map((r, i) => (
                <li key={r.name}>
                  <button type="button" className="repo-row as-button" onClick={() => onRepo(r.name)} aria-label={`Open details for ${r.name}`}>
                    <span className={`repo-ico tone-${["blue", "purple", "teal"][i % 3]}`}><Icon name={["rocket", "chart", "laptop"][i % 3]} size={22} /></span>
                    <span className="repo-main"><b>{r.name.split("/")[1] || r.name}</b><i className="vis">public</i>{r.description && <small>{r.description}</small>}<small className="repo-contribution-count">{fmt(r.activity)} contributions in 2026</small></span>
                    <span className="repo-meta">{r.language && <span className="lang"><i style={{ background: LANG_COLORS[r.language] || "#8a7bd8" }} />{r.language}</span>}{r.stars > 0 && <span className="stars"><Icon name="star" size={15} fill /> {compact(r.stars)} current</span>}<Icon name="right" size={16} /></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="empty">{report.visibility && !report.visibility.projects ? "The owner chose not to show projects publicly." : "No public repositories with 2026 activity were found."}</p>}
          <p className="fine tight">Ranked by 2026 contribution count in this report. Stars are current totals.</p>
          {moreProjects.length > 0 && (
            <details className="all-projects">
              <summary><span>Show the remaining {moreProjects.length} public projects</span><Icon name="down" size={17} /></summary>
              <ul className="repo-rows all-repo-rows">
                {moreProjects.map((r, i) => (
                  <li key={r.name}>
                    <button type="button" className="repo-row as-button" onClick={() => onRepo(r.name)} aria-label={`Open details for ${r.name}`}>
                      <span className={`repo-ico tone-${["blue", "purple", "teal"][i % 3]}`}><Icon name="layers" size={21} /></span>
                      <span className="repo-main"><b>{r.name.split("/")[1] || r.name}</b><i className="vis">public</i>{r.description && <small>{r.description}</small>}<small className="repo-contribution-count">{fmt(r.activity)} contributions in 2026</small></span>
                      <span className="repo-meta">{r.language && <span className="lang"><i style={{ background: LANG_COLORS[r.language] || "#8a7bd8" }} />{r.language}</span>}{r.stars > 0 && <span className="stars"><Icon name="star" size={15} fill /> {compact(r.stars)} current</span>}<Icon name="right" size={16} /></span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="fine tight">The list includes public repositories discovered from 2026 activity and creation signals. Private repositories are not displayed.</p>
            </details>
          )}
        </section>

        <section className="archetype reveal-up" ref={arRef} aria-labelledby="ar">
          <span className="crown-tag"><Icon name="sparkle" size={16} fill /> Your Developer Archetype</span>
          <div className="ar-body">
            <div className="ar-art" aria-hidden="true"><span>&lt;/&gt;</span></div>
            <div>
              <h2 id="ar">{arch.name}</h2>
              {report.ai?.story && <p className="ar-story">{report.ai.story}</p>}
              <p>{archetypeCopy}</p>
              <div className="tags">{arch.tags.map((t) => <span key={t}>{t}</span>)}</div>
              <small className="provenance"><span className="prov prov-fact">Verified GitHub data</span>{report.ai ? <span className="prov prov-ai">AI interpretation</span> : <span className="prov prov-rule">Evidence-based label</span>}</small>
            </div>
          </div>
        </section>

        {report.aiError && <p className="notice" role="status">{report.aiError}</p>}

        <div className="cta-stack">
          <button type="button" className="btn btn-pink btn-xl" onClick={onJourney}>Explore Full Journey <Icon name="arrow" size={24} /></button>
          <div className="btn-row">
            <button type="button" className="btn btn-glass" onClick={onStory}><Icon name="book" size={20} /> Watch the 8-slide highlight reel</button>
            <button type="button" className="btn btn-glass" onClick={onShare}><Icon name="share" size={20} /> Share</button>
          </div>
        </div>

        <footer className="foot">DevWrapped 2026 · independent of GitHub · data through {prettyDate(report.asOf)}</footer>
      </div>
    </div>
  );
}

/* ───────────────────────── Story (existing eight-chapter experience) ───────────────────────── */
type Slide = { tone: string; label: string; number?: string; title: string; body: string; tags?: string[] };
export function Story({ report, onClose, onShare }: { report: Report; onClose: () => void; onShare: () => void }) {
  const all = slides(report) as Slide[];
  const [i, setI] = useState(0);
  const touch = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const step = (d: number) => setI((v) => Math.min(all.length - 1, Math.max(0, v + d)));
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    document.body.classList.add("lock");
    return () => { window.removeEventListener("keydown", key); document.body.classList.remove("lock"); prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const s = all[i];
  const last = i === all.length - 1;
  return (
    <div className="story-overlay" role="dialog" aria-modal="true" aria-label="Your Wrapped story" ref={box} tabIndex={-1}
      onTouchStart={(e) => { touch.current = e.changedTouches[0].screenX; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].screenX - touch.current; if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1); }}>
      <div className="story-shell">
        <div className="story-top">
          <div className="story-progress">{all.map((_, k) => <button key={k} type="button" className={k <= i ? "done" : ""} aria-label={`Go to chapter ${k + 1}`} aria-current={k === i ? "step" : undefined} onClick={() => setI(k)} />)}</div>
          <IconButton icon="close" label="Close story" onClick={onClose} />
        </div>
        <section className="story-slide" data-tone={s.tone} key={i} aria-live="polite">
          <div className="slide-label">{s.label}</div>
          <div>
            {s.number !== undefined && <div className="slide-number">{s.number}</div>}
            <h2>{s.title}</h2>
            <p>{s.body}</p>
            <div className="slide-tags">{(s.tags || []).map((t) => <span key={t}>{t}</span>)}</div>
          </div>
          <div className="story-bottom"><span>{report.sample ? "FICTIONAL DEMO" : `@${report.user.login}`}</span><span>DEVWRAPPED / 2026</span></div>
        </section>
        <div className="story-controls">
          <button type="button" className="round-btn round-blue" onClick={() => step(-1)} disabled={i === 0} aria-label="Previous chapter"><Icon name="left" /></button>
          <span className="story-count">{i + 1} / {all.length} · swipe to move</span>
          <button type="button" className="btn btn-pink btn-sm" onClick={() => (last ? onShare() : step(1))}>{last ? "Share" : "Next"} <Icon name="arrow" size={18} /></button>
        </div>
      </div>
    </div>
  );
}
export { fmt };
