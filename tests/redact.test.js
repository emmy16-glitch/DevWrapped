import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample } from '../lib/sample.js';
import { redactReport } from '../lib/redact.js';

test('commit messages are private by default', () => {
  const report = redactReport(sample());
  assert.equal(report.visibility.commits, false);
  assert.ok(report.monthly.every((month) => month.keyCommits.length === 0 && month.commitDetail === false));
});

test('project visibility removes repository and commit-level identifiers before publishing', () => {
  const source = sample();
  const report = redactReport(source, { projects: false, commits: true, skills: true });
  assert.equal(report.repos.length, 0);
  assert.ok(report.monthly.every((month) => month.repos.length === 0 && month.keyCommits.length === 0));
  assert.ok(report.skills.every((skill) => skill.evidence.length === 0));
  assert.ok(report.monthly.every((month) => Array.isArray(month.skills)));
  assert.ok(report.monthly.some((month) => month.skills.length > 0), 'month-level technology names can remain visible without repository identities');
  assert.equal(report.ai, null);
  assert.equal(report.publicSummary.repositories, source.repos.length);
  assert.notEqual(report, source);
  assert.ok(source.repos.length > 0, 'the private in-memory report must not be mutated');
});

test('technology visibility removes languages, dependency signals and AI narrative', () => {
  const source = sample();
  const report = redactReport(source, { projects: true, commits: true, skills: false });
  assert.deepEqual(report.skills, []);
  assert.deepEqual(report.languages, []);
  assert.ok(report.repos.every((repo) => repo.language === null && repo.signals.length === 0));
  assert.ok(report.monthly.every((month) => month.repos.every((repo) => repo.language === null && repo.signals.length === 0)));
  assert.equal(report.ai, null);
});

test('commit visibility hides dated messages but preserves aggregate contribution counts', () => {
  const source = sample();
  const report = redactReport(source, { projects: true, commits: false, skills: true });
  assert.ok(report.monthly.every((month) => month.keyCommits.length === 0 && month.commitDetail === false));
  assert.equal(report.counts.commits, source.counts.commits);
  assert.equal(report.stats.total, source.stats.total);
});
