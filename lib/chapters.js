// Deterministic, evidence-grounded chapter content. No AI, no invented values.
import { skillSignals } from './analytics.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SHORT = MONTHS.map(m => m.slice(0, 3));
export const LABELS = ['The Beginning', 'Finding Your Rhythm', 'The Exploration Phase', 'The Builder Phase', 'The Growth Phase', 'The Experimentation Phase', 'The Expansion Phase', 'The Collaboration Phase', 'The Momentum Phase', 'The Innovation Phase', 'The Refinement Phase', 'The Celebration'];

const n = v => Number(v || 0);
const fmt = v => n(v).toLocaleString('en-US');

// AI archetypes sometimes arrive lowercase ("polyglot code crafter"); display them title-cased everywhere.
export function titleCase(value) {
  return String(value || '').trim().replace(/\b[\p{L}][\p{L}'-]*/gu, word => word.charAt(0).toUpperCase() + word.slice(1));
}

export function pctChange(current, previous) {
  if (previous === null || previous === undefined || !(previous > 0)) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function monthState(report, m) {
  const mo = report.monthly?.[m];
  if (!mo || !mo.available) return 'future';
  return mo.total > 0 ? 'active' : 'empty';
}

export function topStack(repos) {
  const counts = {};
  for (const r of repos) if (r.language) counts[r.language] = (counts[r.language] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2).map(x => x[0]);
  return top.length ? top.join(' + ') : null;
}

export function chapter(report, m) {
  const mo = report.monthly?.[m];
  const state = monthState(report, m);
  const prev = m > 0 ? report.monthly?.[m - 1] : null;
  const prevAvailable = prev && prev.available;
  const delta = state === 'active' && prevAvailable ? pctChange(mo.total, prev.total) : null;
  const availableMonths = (report.monthly || []).filter(x => x.available);
  const best = Math.max(0, ...availableMonths.map(x => x.total));
  const yearTotal = availableMonths.reduce((sum, x) => sum + (Number(x.total) || 0), 0);
  const yearShare = yearTotal > 0 ? Math.round((mo.total / yearTotal) * 100) : 0;
  const base = { index: m, number: m + 1, name: MONTHS[m], short: SHORT[m], state, mo, prev: prevAvailable ? prev : null, delta, asOf: report.asOf };
  if (state === 'future') {
    return { ...base, title: 'Not Yet Written', narrative: `${MONTHS[m]} has not happened yet in this report. This chapter stays blank until GitHub has activity to show.`, insight: 'Nothing is shown for future months.', repos: [], skills: [] };
  }
  if (state === 'empty') {
    return { ...base, title: 'A Quiet Chapter', narrative: `No GitHub contributions were recorded in ${MONTHS[m]}. Work outside GitHub, or in private places GitHub does not count, is not visible here.`, insight: 'A quiet month on GitHub says nothing about your growth elsewhere.', repos: [], skills: [] };
  }
  const repos = mo.repos || [];
  const skills = Array.isArray(mo.skills) ? mo.skills : skillSignals(repos.map(r => ({ name: r.name, url: r.url, language: r.language, signals: r.signals })));
  const pieces = [`${fmt(mo.total)} contribution${mo.total === 1 ? '' : 's'} across ${mo.activeDays} active day${mo.activeDays === 1 ? '' : 's'}.`];
  if (delta !== null) pieces.push(`That is ${delta >= 0 ? 'up' : 'down'} ${Math.abs(delta)}% from ${MONTHS[m - 1]}.`);
  if (mo.busiest) pieces.push(`Your busiest day was ${MONTHS[m]} ${Number(mo.busiest.date.slice(8))} with ${fmt(mo.busiest.count)}.`);
  let insight;
  if (yearShare >= 25) insight = `${yearShare}% of your recorded contributions this year landed in ${MONTHS[m]}.`;
  else if (mo.total === best && best > 0) insight = `${MONTHS[m]} led the year in activity, accounting for ${yearShare}% of your recorded contributions.`;
  else if (delta !== null && Math.abs(delta) >= 10) insight = `Your activity ${delta > 0 ? 'rose' : 'fell'} ${Math.abs(delta)}% compared with ${MONTHS[m - 1]}.`;
  else if (mo.pullRequests > 0 || mo.reviews > 0) insight = `You collaborated through ${fmt(mo.pullRequests)} pull request${mo.pullRequests === 1 ? '' : 's'} and ${fmt(mo.reviews)} code review${mo.reviews === 1 ? '' : 's'}.`;
  else insight = `Your activity was spread across ${mo.activeDays} days this month.`;
  const stack = topStack(repos) || (skills.length ? skills.slice(0, 2).map(skill => skill.name).join(' + ') : null);
  // August's fixed label claims collaboration; only use it when reviews/PRs actually support it.
  const collaborative = n(mo.pullRequests) + n(mo.reviews) >= Math.max(10, mo.total * 0.05);
  const title = m === 7 && !collaborative ? 'The Deep Work Phase' : LABELS[m];
  return { ...base, title, narrative: pieces.join(' '), insight, repos, skills, stack };
}

export function timelineHighlights(report) {
  const items = (report.monthly || []).filter(x => x.available && x.total > 0);
  if (!items.length) return [];
  const picks = new Map();
  const add = (mo, note) => { if (!picks.has(mo.month)) picks.set(mo.month, { month: mo.month, short: SHORT[mo.month], note }); };
  add(items[0], 'First month with recorded activity');
  const busiest = [...items].sort((a, b) => b.total - a.total)[0];
  add(busiest, `Busiest month · ${fmt(busiest.total)} contributions`);
  const prMax = [...items].sort((a, b) => n(b.pullRequests) - n(a.pullRequests))[0];
  if (n(prMax.pullRequests) > 0) add(prMax, `Most pull requests · ${fmt(prMax.pullRequests)}`);
  add(items[items.length - 1], 'Latest month with activity');
  return [...picks.values()].sort((a, b) => a.month - b.month).slice(0, 4);
}

// Playful, evidence-derived label used when AI enrichment is unavailable. Not a personality diagnosis.
export function archetype(report) {
  if (report.ai?.archetype) return { name: titleCase(report.ai.archetype), source: 'ai', tags: tagsFor(report) };
  const c = report.counts || {};
  const created = (report.repos || []).filter(r => r.relationship === 'Created in 2026').length;
  let name = 'The Explorer';
  if (!report.stats.total) name = 'The Quiet Observer';
  else if (n(c.pullRequests) + n(c.reviews) > n(c.commits) * 0.4) name = 'The Collaborator';
  else if (created >= 3) name = 'The Builder';
  else if (report.stats.longest >= 14) name = 'The Steady Climber';
  return { name, source: 'rules', tags: tagsFor(report) };
}

function tagsFor(report) {
  const tags = [];
  if (report.languages?.[0]) tags.push(`${report.languages[0][0]}-leaning`);
  if (report.categories?.[0] && report.categories[0][0] !== 'Other') tags.push(report.categories[0][0]);
  if (report.stats.longest >= 7) tags.push(`${report.stats.longest}-day streak`);
  if (n(report.counts?.reviews) > 0) tags.push('Reviews others\' code');
  return tags.slice(0, 3);
}

export function weekLabels() { return ['Days 1–7', 'Days 8–14', 'Days 15–21', 'Day 22+']; }
