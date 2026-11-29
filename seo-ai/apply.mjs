#!/usr/bin/env node
/* node seo-ai/apply.mjs <live-snapshot-dir> <out-dir>
 * Reads index.html, contact.html and llms.txt from a fresh download of the LIVE docroot,
 * writes the patched copies to <out-dir>. Writes nothing if any anchor is missing. */
import fs from 'node:fs';
import path from 'node:path';
import { applyAll } from './patch.mjs';

const [, , snapDir, outDir] = process.argv;
if (!snapDir || !outDir) { console.error('usage: node seo-ai/apply.mjs <live-snapshot-dir> <out-dir>'); process.exit(2); }
const files = {};
for (const rel of ['index.html', 'contact.html', 'llms.txt']) {
  const p = path.join(snapDir, rel);
  if (fs.existsSync(p)) files[rel] = fs.readFileSync(p, 'utf8');
}
let result;
try { result = applyAll(files); } catch (e) { console.error('PATCH FAILED, nothing written:', e.message); process.exit(1); }
for (const [rel, content] of Object.entries(result.out)) {
  fs.mkdirSync(path.join(outDir, path.dirname(rel)), { recursive: true });
  fs.writeFileSync(path.join(outDir, rel), content);
}
console.log(result.report.join('\n'));
console.log(`\n${Object.keys(result.out).length} files written to ${outDir}`);
