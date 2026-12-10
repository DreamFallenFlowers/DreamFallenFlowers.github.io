#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const VALID_DOMAINS = new Set([
  'vla', 'world-model', 'humanoid', 'dexterous', 'sim2real', 'data-eval', 'hardware',
]);
const VALID_WORK_TYPES = new Set([
  'paper', 'model', 'open_source', 'hardware', 'tool', 'platform', 'guide', 'competition', 'other',
]);
const VALID_UPDATE_CATS = new Set(['award', 'work', 'release', 'milestone', 'discussion', 'hiring', 'resource']);

let errors = 0;
function fail(msg) {
  console.error('ERROR:', msg);
  errors += 1;
}

const worksDoc = JSON.parse(fs.readFileSync(path.join(root, 'data', 'works.json'), 'utf8'));
if (!Array.isArray(worksDoc.works)) {
  fail('data/works.json: works must be an array');
} else {
  const seen = new Set();
  for (const w of worksDoc.works) {
    for (const k of ['id', 'title', 'domain', 'tldr']) {
      if (!w[k] || typeof w[k] !== 'string') fail(`work ${w.id || '?'}: missing string field ${k}`);
    }
    if (w.id && seen.has(w.id)) fail(`duplicate work id: ${w.id}`);
    seen.add(w.id);
    if (w.domain && !VALID_DOMAINS.has(w.domain)) fail(`work ${w.id}: invalid domain ${w.domain}`);
    if (w.work_type && !VALID_WORK_TYPES.has(w.work_type)) fail(`work ${w.id}: invalid work_type ${w.work_type}`);
    if (w.links) {
      if (!Array.isArray(w.links)) fail(`work ${w.id}: links must be array`);
      for (const lk of w.links) {
        if (!lk.url || !/^https?:\/\//.test(lk.url)) fail(`work ${w.id}: invalid link url ${lk.url}`);
      }
    }
  }
}

const updatesDoc = JSON.parse(fs.readFileSync(path.join(root, 'data', 'updates.json'), 'utf8'));
if (!Array.isArray(updatesDoc.updates)) {
  fail('data/updates.json: updates must be an array');
} else {
  for (const u of updatesDoc.updates) {
    for (const k of ['id', 'date', 'title', 'summary']) {
      if (!u[k] || typeof u[k] !== 'string') fail(`update ${u.id || '?'}: missing field ${k}`);
    }
    if (u.category && !VALID_UPDATE_CATS.has(u.category)) fail(`update ${u.id}: invalid category ${u.category}`);
  }
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
}
console.log(`EmbodiedPeer site data valid: ${worksDoc.works.length} works, ${updatesDoc.updates.length} community updates.`);
