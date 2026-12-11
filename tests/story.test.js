import {test} from 'node:test';
import assert from 'node:assert/strict';
import {slides} from '../public/story-data.js';
import {sample} from '../public/sample.js';
test('eight story chapters use actual report totals and evidence labels',()=>{const r=sample(),s=slides(r);assert.equal(s.length,8);assert.equal(s[1].number,r.stats.total.toLocaleString());assert.equal(s[2].number,String(r.repos.length));assert.equal(s[4].number,String(r.skills.length));assert.match(s[4].body,/not proof of mastery/);assert.ok(s[7].tags.includes('@'+r.user.login));});
test('empty reports still produce a complete story without invented activity',()=>{const r={user:{login:'empty'},stats:{total:0,months:Array(12).fill(0),active:0,longest:0},repos:[],languages:[],skills:[]};const s=slides(r);assert.equal(s.length,8);assert.match(s[1].body,/No recorded/);assert.match(s[2].body,/No qualifying/);assert.equal(s[3].title,'Still exploring.');});
