#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const VALID_DOMAINS = new Set([
  'vla', 'world-model', 'humanoid', 'dexterous', 'sim2real', 'data-eval', 'hardware',
]);

let errors = 0;
function fail(msg) {
  console.error('ERROR:', msg);
  errors += 1;
}

const worksPath = path.join(root, 'data', 'works.json');
const digestsPath = path.join(root, 'data', 'digests.json');

const worksDoc = JSON.parse(fs.readFileSync(worksPath, 'utf8'));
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
    if (w.links) {
      if (!Array.isArray(w.links)) fail(`work ${w.id}: links must be array`);
      for (const lk of w.links) {
        if (!lk.url || !/^https?:\/\//.test(lk.url)) fail(`work ${w.id}: invalid link url ${lk.url}`);
      }
    }
  }
}

const digestsDoc = JSON.parse(fs.readFileSync(digestsPath, 'utf8'));
if (!Array.isArray(digestsDoc.digests)) {
  fail('data/digests.json: digests must be an array');
} else {
  for (const d of digestsDoc.digests) {
    for (const k of ['day', 'headline', 'summary']) {
      if (!d[k] || typeof d[k] !== 'string') fail(`digest ${d.day || '?'}: missing field ${k}`);
    }
  }
}

if (errors > 0) {
  console.error(`\nValidation failed with ${errors} error(s).`);
  process.exit(1);
}
console.log(`EmbodiedPeer site data valid: ${worksDoc.works.length} works, ${digestsDoc.digests.length} digests.`);
