import {test} from 'node:test';
import assert from 'node:assert/strict';
import {slides} from '../lib/story-data.js';
import {sample} from '../lib/sample.js';
test('eight story chapters use actual report totals and evidence labels',()=>{const r=sample(),s=slides(r);assert.equal(s.length,8);assert.equal(s[1].number,r.stats.total.toLocaleString());assert.equal(s[2].number,String(r.repos.length));assert.equal(s[4].number,String(r.skills.length));assert.match(s[4].body,/not proof of mastery/);assert.ok(s[7].tags.includes('@'+r.user.login));});
test('empty reports still produce a complete story without invented activity',()=>{const r={user:{login:'empty'},stats:{total:0,months:Array(12).fill(0),active:0,longest:0},repos:[],languages:[],skills:[]};const s=slides(r);assert.equal(s.length,8);assert.match(s[1].body,/No recorded/);assert.match(s[2].body,/No qualifying/);assert.equal(s[3].title,'Still exploring.');});
test('public story respects hidden project and technology visibility choices', () => {
  const r = sample();
  r.visibility = { projects: false, commits: false, skills: false };
  r.repos = [];
  r.skills = [];
  r.languages = [];
  const s = slides(r);
  assert.equal(s[2].number, 'Hidden');
  assert.match(s[2].body, /chose not to share project details/);
  assert.match(s[3].title, /hidden/);
  assert.equal(s[4].number, 'Hidden');
  assert.doesNotMatch(s[7].tags.join(' '), /projects/);
});
