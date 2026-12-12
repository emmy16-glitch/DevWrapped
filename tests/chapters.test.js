import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapter, monthState, timelineHighlights, archetype, pctChange } from '../lib/chapters.js';
import { buildMonthly } from '../lib/monthly.js';
import { sample } from '../lib/sample.js';

test('pctChange is null without a previous value instead of inventing growth', () => {
  assert.equal(pctChange(10, 0), null);
  assert.equal(pctChange(15, 10), 50);
  assert.equal(pctChange(5, 10), -50);
});

test('monthly build is calendar-based, covers all twelve months and flags future months', () => {
  const days = [{ date: '2026-01-03', contributionCount: 4 }, { date: '2026-01-20', contributionCount: 2 }, { date: '2026-02-01', contributionCount: 0 }];
  const monthly = buildMonthly({ days, raw: { complete: false, byMonth: {} }, repos: [], asOf: '2026-03-10' });
  assert.equal(monthly.length, 12);
  assert.equal(monthly[0].total, 6);
  assert.deepEqual(monthly[0].weeks, [4, 0, 2, 0]);
  assert.equal(monthly[0].activeDays, 2);
  assert.equal(monthly[2].available, true);
  assert.equal(monthly[3].available, false);
  assert.equal(monthly[0].commits, null, 'no repository-level data must stay null, not zero');
});

test('monthly totals preserve repository contributions and omit oversized generated commit highlights', () => {
  const days = [{ date: '2026-01-01', contributionCount: 3 }, { date: '2026-02-01', contributionCount: 7 }];
  const raw = { complete: true, byMonth: { 0: { commits: 1, pullRequests: 0, issues: 0, reviews: 0, repositoryContributions: 2, repos: [] } } };
  const keyCommits = { complete: true, byMonth: { 0: [
    { oid: 'generated', additions: 26000, deletions: 0, date: '2026-01-02' },
    { oid: 'normal', additions: 300, deletions: 20, date: '2026-01-03' },
  ] } };
  const monthly = buildMonthly({ days, raw, keyCommits, repos: [], asOf: '2026-03-01' });
  assert.equal(monthly[0].repositoryContributions, 2);
  assert.deepEqual(monthly[0].keyCommits.map((commit) => commit.oid), ['normal']);
  const report = { monthly };
  assert.match(chapter(report, 0).insight, /30% of your recorded contributions/);
});

test('chapters never invent activity for future or empty months', () => {
  const r = { stats: { total: 6 }, monthly: buildMonthly({ days: [{ date: '2026-01-03', contributionCount: 6 }], repos: [], asOf: '2026-03-10' }) };
  assert.equal(monthState(r, 0), 'active');
  assert.equal(monthState(r, 1), 'empty');
  assert.equal(monthState(r, 8), 'future');
  assert.match(chapter(r, 1).narrative, /No GitHub contributions/);
  assert.match(chapter(r, 8).narrative, /has not happened yet/);
  assert.equal(chapter(r, 8).repos.length, 0);
});

test('sample report yields chapters, highlights and an archetype', () => {
  const r = sample();
  assert.equal(r.sample, true);
  const c = chapter(r, 8);
  assert.equal(c.state, 'active');
  assert.ok(c.repos.length > 0 && c.mo.keyCommits.length > 0);
  assert.ok(c.delta === null || Number.isInteger(c.delta));
  assert.ok(timelineHighlights(r).length >= 1);
  assert.equal(archetype(r).name, 'The Builder');
  assert.equal(chapter(r, 11).state, 'active');
  const early = sample(); early.monthly[11].available = false;
  assert.equal(chapter(early, 11).state, 'future');
});

test('AI archetype names are title-cased for display', () => {
  const r = sample();
  r.ai = { ...r.ai, archetype: 'polyglot code crafter' };
  assert.equal(archetype(r).name, 'Polyglot Code Crafter');
});
