/* SEO + AI-visibility patch for structureworkstn.com (Nov 29, 2026).
 * Pure functions: applyAll({ 'index.html': str, 'contact.html': str, 'llms.txt': str }) -> { out, report }.
 * Every edit is anchored; a missing or repeated anchor throws, so nothing is written. */

const TITLE = 'Roofing, Decks &amp; Outdoor Living in Knoxville, TN | StructureWorks';
const DESC = 'Roof replacement, custom decks and outdoor living across Knoxville and East TN. Licensed and insured. Instant roof estimate or free consult: (865) 630-4073.';
const HOURS = [{
  '@type': 'OpeningHoursSpecification',
  dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  opens: '08:00',
  closes: '18:00',
}];
const NEW_FAQ = [
  {
    q: 'What roofing brands does StructureWorks install?',
    html: 'StructureWorks is an Owens Corning Preferred Contractor, a GAF Certified Contractor and an Atlas Pro+ Installer, and our roofs are backed by manufacturer warranties. <a href="/roofing">See our roofing &rarr;</a>',
    text: 'StructureWorks is an Owens Corning Preferred Contractor, a GAF Certified Contractor and an Atlas Pro+ Installer, and every roof is backed by the manufacturer’s warranty.',
  },
  {
    q: 'How do I get a roof estimate?',
    html: 'Get an instant price range online at <a href="https://www.quickroofbids.com/">QuickRoofBids</a>, or call <a href="tel:+18656304073">(865) 630-4073</a> to book a free on-site roof inspection.',
    text: 'Get an instant price range online at QuickRoofBids (quickroofbids.com), or call (865) 630-4073 to book a free on-site roof inspection.',
  },
  {
    q: 'What are your office hours?',
    html: 'Our office is open Monday through Friday, 8 AM to 6 PM Eastern. Call <a href="tel:+18656304073">(865) 630-4073</a> or <a href="/contact">send your project details</a> any time.',
    text: 'Our office is open Monday through Friday, 8 AM to 6 PM Eastern. Call (865) 630-4073 or send your project details any time at structureworkstn.com/contact.',
  },
];

function once(src, needle, label) {
  const i = src.indexOf(needle);
  if (i < 0) throw new Error(`${label}: anchor not found`);
  if (src.indexOf(needle, i + needle.length) >= 0) throw new Error(`${label}: anchor appears more than once`);
  return i;
}
function replaceOnce(src, needle, repl, label) {
  const i = once(src, needle, label);
  return src.slice(0, i) + repl + src.slice(i + needle.length);
}
function replaceRe(src, re, repl, label) {
  const m = src.match(new RegExp(re.source, re.flags.replace('g', '') + 'g'));
  if (!m) throw new Error(`${label}: anchor not found`);
  if (m.length > 1) throw new Error(`${label}: anchor appears ${m.length} times`);
  return src.replace(re, repl);
}

/* Rewrite each JSON-LD block through fn(obj) -> obj|undefined. Returns [src, changedCount]. */
function editJsonLd(src, fn, label) {
  let changed = 0;
  const out = src.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, a, body, z) => {
    let obj;
    try { obj = JSON.parse(body); } catch (e) { throw new Error(`${label}: existing JSON-LD does not parse (${e.message})`); }
    const next = fn(obj);
    if (!next) return all;
    changed++;
    return `${a}\n${JSON.stringify(next, null, 2)}\n${z}`;
  });
  return [out, changed];
}
function nodes(obj) {
  return Array.isArray(obj['@graph']) ? obj['@graph'] : [obj];
}
function isType(n, t) {
  const ty = n['@type'];
  return Array.isArray(ty) ? ty.includes(t) : ty === t;
}

function patchIndex(src, report) {
  let s = src;
  s = replaceRe(s, /<title>[^<]*<\/title>/, `<title>${TITLE}</title>`, 'index title');
  s = replaceRe(s, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${DESC}">`, 'index meta description');
  s = replaceRe(s, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${TITLE}">`, 'index og:title');
  s = replaceRe(s, /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${TITLE}">`, 'index twitter:title');
  s = replaceRe(s, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${DESC}">`, 'index og:description');
  s = replaceRe(s, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${DESC}">`, 'index twitter:description');

  // Certifications, Owens Corning first.
  s = replaceOnce(s, '<span class="badge">GAF Certified</span>', '<span class="badge">Owens Corning Preferred</span>', 'index hero badge');
  s = replaceOnce(s, 'installed by GAF- and Atlas-certified crews', 'installed by Owens Corning Preferred, GAF Certified and Atlas Pro+ crews', 'index roofing card');
  const gafTrust = s.match(/<span class="trust-badge">(<svg[\s\S]*?<\/svg>) GAF Certified Contractor<\/span>/);
  if (!gafTrust) throw new Error('index trust strip: GAF badge not found');
  if (s.includes('Owens Corning Preferred Contractor</span>')) throw new Error('index trust strip: Owens Corning badge already present');
  s = replaceOnce(s, gafTrust[0], `<span class="trust-badge">${gafTrust[1]} Owens Corning Preferred Contractor</span>\n      ${gafTrust[0]}`, 'index trust strip');

  // Visible FAQ: add three answers after the last existing item.
  const faqClose = s.match(/(<div class="faq-list">[\s\S]*?<\/details>)(\s*<\/div>)/);
  if (!faqClose) throw new Error('index FAQ list not found');
  for (const f of NEW_FAQ) if (s.includes(`<summary>${f.q}</summary>`)) throw new Error(`index FAQ: "${f.q}" already present`);
  const items = NEW_FAQ.map((f) => `\n        <details class="faq-item"><summary>${f.q}</summary><div class="faq-a">${f.html}</div></details>`).join('');
  s = replaceOnce(s, faqClose[0], faqClose[1] + items + faqClose[2], 'index FAQ list');

  // Schema: hours, roofing division link, FAQPage entries.
  let gc = 0, faq = 0;
  [s] = editJsonLd(s, (obj) => {
    let touched = false;
    for (const n of nodes(obj)) {
      if (isType(n, 'GeneralContractor')) {
        n.openingHoursSpecification = HOURS;
        n.department = { '@id': 'https://structureworkstn.com/roofing' };
        gc++; touched = true;
      }
      if (isType(n, 'FAQPage')) {
        for (const f of NEW_FAQ) n.mainEntity.push({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.text } });
        faq++; touched = true;
      }
    }
    return touched ? obj : undefined;
  }, 'index');
  if (gc !== 1) throw new Error(`index schema: expected 1 GeneralContractor, found ${gc}`);
  if (faq !== 1) throw new Error(`index schema: expected 1 FAQPage, found ${faq}`);
  report.push('index.html: title, meta, og/twitter, 3 certification spots, 3 FAQs (visible + schema), hours, roofing department');
  return s;
}

function patchContact(src, report) {
  let s = src;
  s = replaceRe(s, /<p>Mon-Fri: 8AM-5PM<\/p>\s*<p>Saturday: 8AM-4PM<\/p>/, '<p>Mon-Fri: 8AM-6PM</p>', 'contact visible hours');
  let n = 0;
  [s] = editJsonLd(s, (obj) => {
    let touched = false;
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o.openingHoursSpecification)) { o.openingHoursSpecification = HOURS; n++; touched = true; }
      for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v);
    };
    walk(obj);
    return touched ? obj : undefined;
  }, 'contact');
  if (n !== 1) throw new Error(`contact schema: expected 1 openingHoursSpecification, found ${n}`);
  report.push('contact.html: visible hours and schema hours');
  return s;
}

function patchLlms(src, report) {
  let s = src;
  s = replaceRe(s, /Mon\S{1,3}Fri 8:00am\S{1,3}5:00pm, Sat 8:00am\S{1,3}4:00pm/, 'Mon–Fri 8:00am–6:00pm', 'llms.txt hours');
  if (!/Owens Corning/.test(s)) {
    const line = s.split('\n').find((l) => l.includes('Licensed & insured in Tennessee'));
    if (!line) throw new Error('llms.txt: licensing line not found');
    const indent = line.match(/^\s*(?:[-*]\s+)?/)[0];
    s = replaceOnce(s, line, `${indent}Certifications: Owens Corning Preferred Contractor, GAF Certified Contractor, Atlas Pro+ Installer\n${line}`, 'llms.txt certifications');
  }
  if (!/structureworkstn\.com\/exteriors/.test(s)) {
    const cities = ['knoxville', 'farragut', 'maryville', 'oak-ridge', 'lenoir-city', 'sevierville'];
    const names = { 'oak-ridge': 'Oak Ridge', 'lenoir-city': 'Lenoir City' };
    const title = (c) => names[c] || c[0].toUpperCase() + c.slice(1);
    s = s.replace(/\s*$/, '\n') + '\n## Roofing and outdoor living pages\n\n' +
      '- [Outdoor living & exteriors](https://structureworkstn.com/exteriors): decks, outdoor kitchens, fencing, hardscape and turf\n' +
      cities.map((c) => `- [Roofing in ${title(c)}](https://structureworkstn.com/roofing-${c})`).join('\n') + '\n';
  }
  report.push('llms.txt: hours, certifications, exteriors and 6 roofing city pages');
  return s;
}

export function applyAll(files) {
  const report = [];
  for (const k of ['index.html', 'contact.html', 'llms.txt']) if (typeof files[k] !== 'string') throw new Error(`${k} missing from snapshot`);
  const out = {
    'index.html': patchIndex(files['index.html'], report),
    'contact.html': patchContact(files['contact.html'], report),
    'llms.txt': patchLlms(files['llms.txt'], report),
  };
  return { out, report };
}
export const _test = { TITLE, DESC, NEW_FAQ };
