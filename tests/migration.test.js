import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Netlify Database migration creates the persistent public Wrapped report store',async()=>{
  const sql=await readFile(new URL('../netlify/database/migrations/202612110001_create_wrapped_reports.sql',import.meta.url),'utf8');
  assert.match(sql,/CREATE TABLE IF NOT EXISTS wrapped_reports/i);
  assert.match(sql,/id TEXT PRIMARY KEY/i);
  assert.match(sql,/owner_login TEXT NOT NULL UNIQUE/i);
  assert.match(sql,/report JSONB NOT NULL/i);
  assert.match(sql,/created_at TIMESTAMPTZ/i);
  assert.match(sql,/wrapped_reports_created_at_idx/i);
});
