"use client";
import { useEffect, useRef, useState } from "react";
import { MONTHS, SHORT, chapter, weekLabels } from "../../lib/chapters.js";
import type { Chapter, MonthRepo, Report } from "./types";
import { Cloud, Icon, IconButton, Logo, Mascot, Section, compact, fmt, prettyDate, LANG_COLORS } from "./ui";


export function ChapterView({ report, month, paused, onMonth, onMap, onShare, onRepo, onFinish }: {
  report: Report; month: number; paused: boolean;
  onMonth: (m: number) => void; onMap: () => void; onShare: () => void; onRepo: (name: string) => void; onFinish: () => void;
}) {
  const ch = chapter(report, month) as unknown as Chapter;
  const firstActiveMonth = report.monthly.findIndex((item) => item.available && item.total > 0);
  const quietStartEnd = firstActiveMonth > 0 ? firstActiveMonth - 1 : -1;
  const inQuietStart = quietStartEnd >= 0 && month <= quietStartEnd;
  const previousMonth = Math.max(0, (() => { let target = month - 1; while (target > 0 && report.monthly[target].available && report.monthly[target].total === 0) target--; return target; })());
  const nextMonth = Math.min(11, (() => { let target = month + 1; while (target < 11 && report.monthly[target].available && report.monthly[target].total === 0) target++; return target; })());
  const [open, setOpen] = useState({ projects: true, skills: true, commits: false, changes: false });
  const toggle = (k: keyof typeof open) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const mo = ch.mo;
  const ready = ch.state === "active";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [month]);
  useEffect(() => {
    if (paused) return;
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight" && month < 11) onMonth(nextMonth);
      if (e.key === "ArrowLeft" && month > 0) onMonth(previousMonth);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [month, nextMonth, onMonth, paused, previousMonth]);

  const cont = () => (month < 11 ? onMonth(nextMonth) : onFinish());
  const strip = mo.repoDetail && ready;
  const breakdownValues = [mo.commits, mo.pullRequests, mo.issues, mo.reviews, mo.repositoryContributions];
  const breakdownAvailable = strip && breakdownValues.every((value) => value !== null && value !== undefined);
  const classified = breakdownValues.reduce<number>((sum, value) => sum + (Number(value) || 0), 0);
  const otherContributions = Math.max(0, mo.total - classified);
  const periodNote = month === 11 && report.asOf.startsWith("2026-12") ? ` · through ${prettyDate(report.asOf)}` : "";
  const projectsHidden = report.visibility?.projects === false;
  const skillsHidden = report.visibility?.skills === false;
  const commitsHidden = report.visibility?.commits === false;

  return (
    <div className="screen chapter" data-state={ch.state}>
      <div className="scene-bg scene-meadow" aria-hidden="true" />
      <div className="sky-fx" aria-hidden="true"><Cloud className="cloud-a" /><Cloud className="cloud-c" /></div>
      <div className="stage wide chapter-stage" key={month}>
        <div className="topbar">
          <IconButton icon="back" label="Back to journey map" onClick={onMap} tone="pink" />
          <Logo small />
          <IconButton icon="share" label="Open share studio" onClick={onShare} tone="pink" />
        </div>

        <header className="ch-hero">
          <div className="ch-mascot" aria-hidden="true"><Mascot size={128} laptop /></div>
          <span className="chapter-tag"><Icon name="book" size={18} /> {inQuietStart ? `Quiet start · Jan–${SHORT[quietStartEnd]}` : `Chapter ${ch.number}`}{periodNote}</span>
          <h1 className="ch-title">{ch.name} <em>2026</em></h1>
          <p className="ch-ribbon"><Icon name="bolt" size={16} /> {ch.title}</p>
          <p className="ch-narrative">{ch.narrative}</p>
        </header>

        {ch.state === "future" ? (
          <div className="glass notice-card"><Icon name="hourglass" size={30} /><p>{ch.insight}</p></div>
        ) : ch.state === "empty" ? (
          <div className="glass notice-card quiet-month">
            <Icon name="calendar" size={30} />
            <div>
              <p>This is a quiet month on GitHub. Work outside GitHub or in private repositories may not appear in this public activity view.</p>
              {firstActiveMonth > month && (
                <button type="button" className="btn btn-pink btn-sm quiet-skip" onClick={() => onMonth(firstActiveMonth)}>
                  Skip to {MONTHS[firstActiveMonth]}, your first active month <Icon name="arrow" size={16} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="bubbles" role="list" aria-label={`${ch.name} statistics`}>
              <div className="bubble b-purple" role="listitem"><Icon name="branch" size={24} /><b>{fmt(mo.total)}</b><small>Contributions</small></div>
              <div className="bubble b-blue" role="listitem"><Icon name="layers" size={24} /><b>{projectsHidden ? "Hidden" : mo.repoDetail ? fmt(ch.repos.length) : "—"}</b><small>{projectsHidden ? "Repos hidden" : mo.repoDetail ? "Repos active" : "Repos: n/a"}</small></div>
              <div className="bubble b-gold" role="listitem"><Icon name="calendar" size={24} /><b>{fmt(mo.activeDays)}</b><small>Active days</small></div>
              <div className="bubble b-green" role="listitem"><Icon name="laptop" size={24} /><b className="stack">{skillsHidden ? "Hidden" : ch.stack || "—"}</b><small>{skillsHidden ? "Technology signals hidden" : ch.stack ? (projectsHidden ? "Top signals" : "Top languages") : "No language data"}</small></div>
              <div className="bubble b-pink insight" role="listitem"><span className="insight-tag"><Icon name="sparkle" size={14} fill /> Key Insight</span><p>{ch.insight}</p></div>
            </div>
            {breakdownAvailable ? (
              <p className="mini-stats breakdown" aria-label="Contribution breakdown for this month">
                <span><b>{fmt(mo.commits)}</b> {mo.commits === 1 ? "commit" : "commits"}</span>
                <span><b>{fmt(mo.pullRequests)}</b> {mo.pullRequests === 1 ? "pull request" : "pull requests"}</span>
                <span><b>{fmt(mo.issues)}</b> {mo.issues === 1 ? "issue" : "issues"}</span>
                <span><b>{fmt(mo.reviews)}</b> {mo.reviews === 1 ? "review" : "reviews"}</span>
                {(mo.repositoryContributions ?? 0) > 0 && <span><b>{fmt(mo.repositoryContributions)}</b> repository contributions</span>}
                {otherContributions > 0 && <span><b>{fmt(otherContributions)}</b> other contributions</span>}
                {classified <= mo.total && <span className="breakdown-total">= <b>{fmt(mo.total)}</b> calendar total</span>}
                {classified > mo.total && <span className="fine tight">GitHub's type totals can differ from the contribution-calendar total.</span>}
              </p>
            ) : ready ? <p className="fine tight">GitHub did not return a complete contribution-type breakdown for this month; the total above comes from the contribution calendar.</p> : null}
          </>
        )}

        {ready && (
          <div className="sections">
            <Section id="projects" icon="rocket" tone="peach" title="Projects this month" subtitle="Public repositories with recorded activity this month." open={open.projects} onToggle={() => toggle("projects")}>
              <ProjectsCarousel mo={mo} repos={ch.repos} onRepo={onRepo} hidden={projectsHidden} />
            </Section>
            <Section id="skills" icon="cap" tone="lilac" title="Technologies seen" subtitle="Signals from this month's active public repositories." open={open.skills} onToggle={() => toggle("skills")}>
              <SkillMap ch={ch} onRepo={onRepo} hidden={skillsHidden} />
            </Section>
            <Section id="commits" icon="branch" tone="rose" title="Key commits" subtitle="Real commits from your most active repos this month." open={open.commits} onToggle={() => toggle("commits")}>
              <Commits ch={ch} hidden={commitsHidden || projectsHidden} />
            </Section>
            <Section id="changes" icon="chart" tone="sky" title="What changed" subtitle="How this month compares with the one before it." open={open.changes} onToggle={() => toggle("changes")}>
              <Changes ch={ch} />
            </Section>
          </div>
        )}

        <footer className="ch-nav">
          <button type="button" className="sign sign-l" onClick={() => (month > 0 ? onMonth(previousMonth) : onMap())}><Icon name="left" size={18} /> {month > 0 ? `${MONTHS[previousMonth]} 2026` : "Journey map"}</button>
          <button type="button" className="btn btn-pink btn-xl continue" onClick={cont}>{month < 11 ? `Continue to ${MONTHS[nextMonth]}` : "Finish & share"} <Icon name="arrow" size={24} /></button>
        </footer>
      </div>
    </div>
  );
}

function ProjectsCarousel({ mo, repos, onRepo, hidden = false }: { mo: Chapter["mo"]; repos: MonthRepo[]; onRepo: (n: string) => void; hidden?: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [idx, setIdx] = useState(0);
  const onScroll = () => {
    const t = track.current;
    if (!t || !t.firstElementChild) return;
    const w = (t.firstElementChild as HTMLElement).offsetWidth + 12;
    setIdx(Math.round(t.scrollLeft / w));
  };
  const by = (d: number) => { const t = track.current; if (t?.firstElementChild) t.scrollBy({ left: d * ((t.firstElementChild as HTMLElement).offsetWidth + 12), behavior: "smooth" }); };
  if (hidden) return <p className="empty light">The owner chose not to share project details for this month.</p>;
  if (!mo.repoDetail) return <p className="empty light">Repository-level activity for this month could not be retrieved, so only the calendar totals above are shown.</p>;
  if (!repos.length) return <p className="empty light">No public repository activity was recorded this month. Private work can still count toward the totals above, but its details are never shown.</p>;
  return (
    <div className="carousel">
      <ul className="track" ref={track} onScroll={onScroll} aria-label="Repositories active this month">
        {repos.map((r, i) => (
          <li key={r.name} className={`pcard tint-${i % 3}`}>
            <button type="button" onClick={() => onRepo(r.name)} aria-label={`Open details for ${r.name}`}>
              <span className="pc-top"><span className={`repo-ico tone-${["blue", "purple", "teal"][i % 3]}`}>{(r.name.split("/")[1] || r.name)[0].toUpperCase()}</span><b>{r.name.split("/")[1] || r.name}</b></span>
              {r.description && <span className="pc-desc">{r.description}</span>}
              <span className="pc-tags">
                {r.language && <span className="tag"><i style={{ background: LANG_COLORS[r.language] || "#8a7bd8" }} />{r.language}</span>}
                <span className="tag ok"><Icon name="check" size={12} /> {fmt(r.commits)} commit{r.commits === 1 ? "" : "s"}</span>
                {r.pullRequests > 0 && <span className="tag">{fmt(r.pullRequests)} PR{r.pullRequests === 1 ? "" : "s"}</span>}
                {r.stars !== null && r.stars > 0 && <span className="tag">★ {compact(r.stars)} current</span>}
              </span>
              <span className="pc-go" aria-hidden="true"><Icon name="right" size={18} /></span>
            </button>
          </li>
        ))}
      </ul>
      {repos.length > 1 && (
        <div className="car-ctl">
          <button type="button" className="round-btn round-soft" onClick={() => by(-1)} aria-label="Previous repository" disabled={idx <= 0}><Icon name="left" size={18} /></button>
          <span className="dots" aria-hidden="true">{repos.slice(0, 8).map((r, i) => <i key={r.name} className={i === idx ? "on" : ""} />)}</span>
          <button type="button" className="round-btn round-pink" onClick={() => by(1)} aria-label="Next repository" disabled={idx >= repos.length - 1}><Icon name="right" size={18} /></button>
        </div>
      )}
    </div>
  );
}

function SkillMap({ ch, onRepo, hidden = false }: { ch: Chapter; onRepo: (n: string) => void; hidden?: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const skills = ch.skills.slice(0, 6);
  if (hidden) return <p className="empty light">The owner chose not to share technology signals in this public Wrapped.</p>;
  if (!skills.length) return <p className="empty light">No technology signals were detected in this month&rsquo;s public repositories. Signals come from primary languages and current dependency files.</p>;
  const left = skills.slice(0, Math.ceil(skills.length / 2)), right = skills.slice(Math.ceil(skills.length / 2));
  const active = skills.find((s) => s.name === sel);
  const node = (s: (typeof skills)[number], i: number) => (
    <li key={s.name}><button type="button" className={`skill-node sk-${i % 6} ${sel === s.name ? "on" : ""}`} aria-pressed={sel === s.name} onClick={() => setSel(sel === s.name ? null : s.name)}><span>{s.name}</span><small>{s.projects > 0 ? `${s.projects} repo${s.projects === 1 ? "" : "s"}` : "Signal"}</small></button></li>
  );
  return (
    <div className="skillmap">
      <div className="sm-board">
        <ul className="sm-col">{left.map((s, i) => node(s, i))}</ul>
        <div className="sm-hub" aria-hidden="true"><span>&lt;/&gt;</span><b>{ch.name} skill map</b></div>
        <ul className="sm-col">{right.map((s, i) => node(s, i + left.length))}</ul>
      </div>
      <div className="sm-foot"><span><Icon name="star" size={16} fill /> {skills.length} technolog{skills.length === 1 ? "y" : "ies"} detected</span><span className="muted">Select one to see its evidence</span></div>
      {active ? (
        <div className="evidence" role="region" aria-label={`Evidence for ${active.name}`}>
          <b>{active.name} · {active.level}</b>
          <ul>{active.evidence.map((e) => <li key={e.repo + e.signal}><button type="button" onClick={() => onRepo(e.repo)}>{e.repo}</button><span>{e.signal}</span></li>)}</ul>
        </div>
      ) : null}
      <p className="fine tight">Detected in this month&rsquo;s active public repositories using their <em>current</em> languages and dependency files. A detected technology is not proof of mastery or of when you learned it.</p>
    </div>
  );
}

function Commits({ ch, hidden = false }: { ch: Chapter; hidden?: boolean }) {
  const list = ch.mo.keyCommits;
  if (hidden) return <p className="empty light">The owner chose not to share repository commit details in this public Wrapped.</p>;
  if (!ch.mo.commitDetail) return <p className="empty light">Dated commit details could not be retrieved for this report, so no commits are listed rather than guessing.</p>;
  if (!list.length) return <p className="empty light">No attributable commit highlights were retrieved for this month. Commits can be missing when work happened in private or non-default branches.</p>;
  return (
    <div className="commits">
      <ul>
        {list.map((c) => (
          <li key={c.oid}>
            <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`${c.message} in ${c.repo}, ${c.additions} additions, ${c.deletions} deletions. Opens on GitHub.`}>
              <span className="cm"><b>{c.message || "(no message)"}</b><small>{c.repo} · {prettyDate(c.date)}</small></span>
              <span className="diff"><i className="add">+{fmt(c.additions)}</i><i className="del">−{fmt(c.deletions)}</i></span>
              <Icon name="external" size={16} />
            </a>
          </li>
        ))}
      </ul>
      <p className="fine tight"><Icon name="commit" size={14} /> {fmt(ch.mo.commits)} commits this month · showing the {list.length} largest by lines changed among your recent commits in your 3 most active public repositories. Very large generated or vendor changes are excluded from highlights; aggregate totals are unchanged.</p>
    </div>
  );
}

function Changes({ ch }: { ch: Chapter }) {
  const cur = ch.mo, prev = ch.prev;
  const W = 320, H = 150, L = 34, B = 26, T = 14, R = 12;
  const curW = cur.weeks, prevW = prev?.weeks;
  const max = Math.max(1, ...curW, ...(prevW || []));
  const x = (i: number) => L + (i * (W - L - R)) / 3;
  const y = (v: number) => H - B - (v / max) * (H - B - T);
  const line = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const labels = weekLabels() as string[];
  const tile = (title: string, now: number | null, before: number | null | undefined) => {
    const d = before === null || before === undefined || now === null ? null : before > 0 ? Math.round(((now - before) / before) * 100) : null;
    return (
      <div className="ctile" key={title}>
        <small>{title}</small><b>{fmt(now)}</b>
        {prev && before !== null && before !== undefined ? <span className="vs">vs {fmt(before)} ({SHORT[prev.month]})</span> : <span className="vs">No earlier month to compare</span>}
        {d !== null ? <span className={`delta ${d >= 0 ? "up" : "down"}`}><Icon name={d >= 0 ? "up" : "down"} size={13} /> {d >= 0 ? "+" : ""}{d}%<span className="sr-only"> {d >= 0 ? "increase" : "decrease"}</span></span> : null}
      </div>
    );
  };
  return (
    <div className="changes">
      <div className="chart-card">
        <div className="chart-head"><b>Your activity by week</b><span className="legend">{prev && <span><i className="lg prev" />{SHORT[prev.month]}</span>}<span><i className="lg cur" />{SHORT[cur.month]}</span></span></div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weekly contributions in ${ch.name}: ${curW.join(", ")}${prevW ? `. Previous month: ${prevW.join(", ")}` : ""}`}>
          {[0, 0.5, 1].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(max * t)} y2={y(max * t)} className="grid" /><text x={L - 6} y={y(max * t) + 4} className="ax" textAnchor="end">{Math.round(max * t)}</text></g>)}
          {labels.map((l, i) => <text key={l} x={x(i)} y={H - 6} className="ax" textAnchor="middle">Wk {i + 1}</text>)}
          <path d={`${line(curW)} L${x(3)} ${y(0)} L${x(0)} ${y(0)} Z`} className="area" />
          {prevW && <path d={line(prevW)} className="ln prev" />}
          <path d={line(curW)} className="ln cur" />
          {curW.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={4} className="pt cur" />)}
          {prevW && prevW.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3.2} className="pt prev" />)}
        </svg>
        <p className="fine tight">Weeks are day 1–7, 8–14, 15–21 and 22 to month end, from your GitHub contribution calendar.{cur.month === 11 && ch.asOf?.startsWith("2026-12") ? ` December is partial here: data runs through ${prettyDate(ch.asOf)}, so it is not yet comparable with full months.` : ""}</p>
      </div>
      <div className="ctiles">
        {tile("Contributions", cur.total, prev?.total)}
        {tile("Active days", cur.activeDays, prev?.activeDays)}
        {tile("Pull requests", cur.pullRequests, prev?.pullRequests)}
        {tile("Reviews", cur.reviews, prev?.reviews)}
      </div>
      {!prev && <p className="fine tight">{ch.index === 0 ? "January is the first month of the report, so there is nothing earlier to compare with." : "The previous month is not available for comparison."}</p>}
    </div>
  );
}
