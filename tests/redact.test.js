import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redact } from '../lib/redact.js';

const fixture = () => ({
  user: { login: 'builder' },
  repos: [{ name: 'builder/app', signals: ['react'] }],
  categories: [['Web Applications', 1]],
  skills: [{ name: 'React', projects: 1, evidence: [{ repo: 'builder/app', url: 'https://github.com/builder/app', signal: 'react' }] }],
  languages: [['TypeScript', 1]],
  monthly: [{ repos: [{ name: 'builder/app', signals: ['react'] }], keyCommits: [{ message: 'private visibility choice' }] }],
  ai: { projects: [{ name: 'builder/app' }], story: 'The builder shipped builder/app with React.', chapters: [{ title: 'React month', text: 'builder/app' }], roadmap: ['Use React'] },
  aiError: 'temporary', publishError: 'temporary', shareId: 'not-public', connected: true,
});

test('redaction applies project, commit and skill visibility before public storage', () => {
  const result = redact(fixture(), { projects: false, commits: false, skills: false });
  assert.deepEqual(result.repos, []);
  assert.deepEqual(result.categories, []);
  assert.deepEqual(result.skills, []);
  assert.deepEqual(result.languages, []);
  assert.deepEqual(result.ai.projects, []);
  assert.equal(result.ai.archetype, 'The Builder');
  assert.equal(result.ai.story, 'The owner chose to keep project and technology details private in this public Wrapped.');
  assert.deepEqual(result.ai.chapters, []);
  assert.deepEqual(result.ai.roadmap, []);
  assert.deepEqual(result.monthly[0].repos, []);
  assert.deepEqual(result.monthly[0].keyCommits, []);
  assert.deepEqual(result.monthly[0].repos, []);
  assert.equal(result.aiError, undefined);
  assert.equal(result.publishError, undefined);
  assert.equal(result.shareId, undefined);
  assert.equal(result.connected, undefined);
});

test('redaction never mutates the original report', () => {
  const source = fixture();
  redact(source, { projects: true, commits: false, skills: true });
  assert.equal(source.monthly[0].keyCommits.length, 1);
  assert.equal(source.repos[0].signals[0], 'react');
  assert.match(source.ai.story, /builder\/app/);
});

test('hiding projects removes repository identifiers from otherwise visible skill signals', () => {
  const source = fixture();
  const result = redact(source, { projects: false, commits: true, skills: true });
  assert.equal(result.skills[0].name, 'React');
  assert.deepEqual(result.skills[0].evidence, []);
  assert.deepEqual(result.repos, []);
  assert.deepEqual(result.monthly[0].repos, []);
});

test('hiding technology signals also removes primary-language evidence', () => {
  const result = redact(fixture(), { projects: true, commits: true, skills: false });
  assert.deepEqual(result.languages, []);
  assert.deepEqual(result.skills, []);
  assert.equal(result.repos[0].language, null);
  assert.equal(result.monthly[0].repos[0].language, null);
});
