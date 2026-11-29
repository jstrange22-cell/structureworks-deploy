/* node --test seo-ai/test.mjs  — runs the patch on fixtures from the Nov 14 live snapshot. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAll, _test } from './patch.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const files = Object.fromEntries(['index.html', 'contact.html', 'llms.txt'].map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
const { out } = applyAll(files);
const decode = (s) => s.replace(/&amp;/g, '&');
const ld = (s) => [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('title and meta lengths', () => {
  assert.ok(decode(_test.TITLE).length <= 65, `title ${decode(_test.TITLE).length}`);
  assert.ok(_test.DESC.length <= 160, `meta ${_test.DESC.length}`);
  assert.match(out['index.html'], /<title>Roofing, Decks &amp; Outdoor Living in Knoxville, TN \| StructureWorks<\/title>/);
  assert.doesNotMatch(out['index.html'], /Custom Home Builder/);
});

test('certifications: Owens Corning first, GAF and Atlas kept', () => {
  const s = out['index.html'];
  assert.ok(s.indexOf('Owens Corning Preferred Contractor</span>') < s.indexOf('GAF Certified Contractor</span>'));
  assert.match(s, /Atlas Pro\+ Installer<\/span>/);
  assert.match(s, /<span class="badge">Owens Corning Preferred<\/span>/);
  assert.match(s, /Owens Corning Preferred, GAF Certified and Atlas Pro\+ crews/);
});

test('JSON-LD parses; hours and FAQ match the page', () => {
  const blocks = ld(out['index.html']);
  const graph = blocks.flatMap((b) => b['@graph'] || [b]);
  const gc = graph.find((n) => n['@type'] === 'GeneralContractor');
  assert.deepEqual(gc.openingHoursSpecification.map((h) => [h.opens, h.closes]), [['08:00', '18:00']]);
  assert.equal(gc.department['@id'], 'https://structureworkstn.com/roofing');
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  const visible = [...out['index.html'].matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
  assert.deepEqual(faq.mainEntity.map((q) => q.name), visible);
  assert.equal(visible.length, 7);
});

test('contact hours', () => {
  assert.match(out['contact.html'], /<p>Mon-Fri: 8AM-6PM<\/p>/);
  assert.doesNotMatch(out['contact.html'], /Saturday: 8AM-4PM/);
  const hrs = JSON.stringify(ld(out['contact.html']));
  assert.match(hrs, /"closes":"18:00"/);
  assert.doesNotMatch(hrs, /Saturday/);
});

test('llms.txt', () => {
  const s = out['llms.txt'];
  assert.match(s, /Mon–Fri 8:00am–6:00pm/);
  assert.doesNotMatch(s, /Sat 8:00am/);
  assert.match(s, /Owens Corning Preferred Contractor, GAF Certified Contractor, Atlas Pro\+ Installer/);
  assert.match(s, /roofing-lenoir-city\)/);
});

test('only the intended text changed in index.html', () => {
  const strip = (s) => s.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').split('\n');
  const a = strip(files['index.html']), b = new Set(strip(out['index.html']));
  const removed = a.filter((l) => !b.has(l));
  assert.ok(removed.length <= 12, `removed lines: ${removed.length}\n${removed.join('\n')}`);
});

test('running twice fails instead of doubling', () => {
  assert.throws(() => applyAll(out));
});
