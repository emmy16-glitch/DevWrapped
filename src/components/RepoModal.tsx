"use client";
import { useEffect, useRef, useState } from "react";
import { MONTHS, SHORT } from "../../lib/chapters.js";
import type { KeyCommit, MonthRepo, Report, Repo } from "./types";
import { Icon, compact, fmt, prettyDate } from "./ui";

export function RepoModal({ report, name, month, onClose }: { report: Report; name: string; month: number | null; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const close = () => { setClosing(true); setTimeout(onClose, 170); };

  const full: Repo | undefined = report.repos.find((r) => r.name === name);
  const monthRepos: (MonthRepo | undefined)[] = report.monthly.map((m) => m.repos.find((r) => r.name === name));
  const fromMonth = monthRepos.find(Boolean);
  const url = full?.url || fromMonth?.url || `https://github.com/${name}`;
  const description = full?.description || fromMonth?.description || "";
  const language = full?.language ?? fromMonth?.language ?? null;
  const stars = full?.stars ?? fromMonth?.stars ?? null;
  const category = full?.category || fromMonth?.category || null;
  const perMonth = report.monthly.map((m, i) => { const r = monthRepos[i]; return r ? r.commits + r.pullRequests + r.issues + r.reviews : 0; });
  const barMax = Math.max(1, ...perMonth);
  const hasMonthly = report.monthly.some((m) => m.repoDetail);
  const techs = report.skills.filter((s) => s.evidence.some((e) => e.repo === name));
  const moments: KeyCommit[] = report.monthly.flatMap((m) => m.keyCommits).filter((c) => c.repo === name).sort((a, b) => a.date.localeCompare(b.date));
  const title = name.split("/")[1] || name;
  const totals = full ? { commits: full.commits, pullRequests: full.pullRequests, issues: full.issues, reviews: full.reviews } : null;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.classList.add("lock");
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setClosing(true); setTimeout(onClose, 170); return; }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key, true);
    return () => { window.removeEventListener("keydown", key, true); document.body.classList.remove("lock"); opener?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`modal-scrim ${closing ? "out" : ""}`} onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal glass" role="dialog" aria-modal="true" aria-labelledby="rm-title" ref={box} onClick={(e) => e.stopPropagation()}>
        <header className="rm-head">
          <span className="repo-ico tone-purple big">{title[0]?.toUpperCase()}</span>
          <div><h2 id="rm-title">{title}</h2><p className="rm-owner">{name}<i className="vis">public</i></p></div>
          <button type="button" ref={closeBtn} className="round-btn round-soft" onClick={close} aria-label="Close repository details"><Icon name="close" /></button>
        </header>
        <div className="rm-body">
          <p className="rm-desc">{description || "This repository has no description."}</p>
          <div className="rm-chips">
            {language && <span className="tag">{language}</span>}
            {category && category !== "Other" && <span className="tag" title="Rule-based from public metadata">{category}</span>}
            {full?.relationship && <span className="tag">{full.relationship}</span>}
            {stars !== null && stars > 0 && <span className="tag">★ {compact(stars)} current stars</span>}
            {full?.created && <span className="tag">Created {prettyDate(full.created)}</span>}
            {full?.pushed && <span className="tag">Last push {prettyDate(full.pushed)}</span>}
          </div>

          {totals && (
            <section aria-label="2026 activity in this repository">
              <h3>Your 2026 activity here</h3>
              <div className="rm-stats">
                <div><b>{fmt(totals.commits)}</b><small>Commits</small></div><div><b>{fmt(totals.pullRequests)}</b><small>Pull requests</small></div>
                <div><b>{fmt(totals.issues)}</b><small>Issues</small></div><div><b>{fmt(totals.reviews)}</b><small>Reviews</small></div>
              </div>
            </section>
          )}

          <section aria-label="Monthly activity">
            <h3>Activity by month</h3>
            {hasMonthly ? (
              <>
                <div className="rm-bars" role="img" aria-label={`Contributions to ${title} by month: ${perMonth.map((v, i) => `${SHORT[i]} ${v}`).join(", ")}`}>
                  {perMonth.map((v, i) => <span key={i} className={i === month ? "sel" : ""} title={`${MONTHS[i]}: ${fmt(v)} repository events`}><b>{compact(v)}</b><i style={{ height: `${Math.max(v ? 8 : 3, (v / barMax) * 100)}%` }} /><small>{SHORT[i]}</small></span>)}
                </div>
                <p className="fine tight">Monthly repository event counts (commits, pull requests, issues and reviews). Values are shown above each bar; months are labelled with three-letter names.</p>
              </>
            ) : <p className="empty light">Monthly repository counts were not available for this report.</p>}
          </section>

          <section aria-label="Technology stack">
            <h3>Technology signals</h3>
            {techs.length ? <div className="rm-chips">{techs.map((t) => <span key={t.name} className="tag stack-tag" title={t.evidence.filter((e) => e.repo === name).map((e) => e.signal).join(", ")}>{t.name}</span>)}</div> : <p className="empty light">No technology signals were detected from this repository&rsquo;s public metadata.</p>}
            <p className="fine tight">From the primary language and <em>current</em> dependency files. Not proof of mastery or of when anything was learned.</p>
          </section>

          <section aria-label="Key moments">
            <h3>Key moments</h3>
            {moments.length ? (
              <ul className="rm-moments">{moments.slice(-5).map((c) => <li key={c.oid}><a href={c.url} target="_blank" rel="noopener noreferrer"><code>{c.oid.slice(0, 7)}</code><span><b>{c.message}</b><small>{prettyDate(c.date)} · +{fmt(c.additions)} −{fmt(c.deletions)}</small></span></a></li>)}</ul>
            ) : <p className="empty light">No dated commit highlights were retrieved for this repository.</p>}
          </section>
        </div>
        <footer className="rm-foot">
          <button type="button" className="btn btn-ghost" onClick={close}>Close</button>
          <a className="btn btn-pink" href={url} target="_blank" rel="noopener noreferrer">Open Repository <Icon name="external" size={18} /></a>
        </footer>
      </div>
    </div>
  );
}
