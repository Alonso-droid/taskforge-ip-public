// Reads the text of a US patent office action, page by page, and pulls out
// what a practitioner checks first. Every value carries the page and the
// line it came from, so the user can look at the scan and confirm it.
// Nothing here decides anything: when the action says two different things
// (for example 2 months on the summary form and THREE MONTHS in the body),
// both statements are returned as a conflict for the user to resolve.
//
// The text usually comes from OCR, so it can contain scanning errors. A
// value that could not be found is left empty, never guessed.

const words = {ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6};
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();
const lineAt = (text, index) => { const start = text.lastIndexOf('\n', index) + 1, end = text.indexOf('\n', index); return flat(text.slice(start, end < 0 ? undefined : end)); };
// Searches a page with line breaks folded to spaces, but reports the
// original line the match started on.
function* scan(pages, pattern) {
  for (const [i, raw] of pages.entries()) {
    const text = String(raw || '');
    const folded = text.replace(/-\n(?=[a-z])/g, '').replace(/\n/g, ' ');
    const offsets = []; // folded index -> original index
    for (let a = 0, b = 0; a < text.length; a++) {
      if (text[a] === '-' && text[a + 1] === '\n' && /[a-z]/.test(text[a + 2] || '')) { a++; continue; }
      offsets[b++] = a;
    }
    const re = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
    for (const m of folded.matchAll(re)) yield {m, page: i + 1, line: lineAt(text, offsets[m.index] ?? 0)};
  }
}
const at = (x, value, extra = {}) => ({value, page: x.page, line: x.line, ...extra});

function claimList(s) {
  const list = flat(s).replace(/[–—]/g, '-').replace(/\band\b/g, ',');
  if (!/\d/.test(list)) return '';
  return list.split(/\s*,\s*/).filter(Boolean).join(', ').replace(/\s*-\s*/g, '-');
}
export const expand = list => list.split(/,\s*/).flatMap(part => { const [a, b] = part.split('-').map(Number); return b >= a && b - a < 500 ? Array.from({length: b - a + 1}, (_, k) => a + k) : Number.isFinite(a) ? [a] : []; });

// The case name, without the sentence in front of it: the first party keeps
// only its trailing words that have a capital letter (buySAFE, Inc.), with
// "of", "the", "and" or "&" allowed between them but not in front.
function caseName(raw) {
  const text = flat(raw);
  if (/^In re\b/.test(text)) return text;
  const [left, ...right] = text.split(/\s+v\.\s+/);
  const words = left.split(' '), keep = [];
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i];
    if (/[A-Z]/.test(w) && !/^(?:See|Also|Cf\.?|In)$/.test(w)) keep.unshift(w);
    else if (/^(?:of|the|and|&|de|du)$/.test(w) && keep.length) keep.unshift(w);
    else break;
  }
  while (keep.length && /^(?:of|the|and|&|de|du)$/.test(keep[0])) keep.shift();
  return (keep.join(' ') || left) + ' v. ' + right.join(' v. ');
}

export function readAction(pages) {
  pages = pages.map(p => String(p || ''));
  const out = {application: null, notified: null, final: null, periods: [], claims: {}, rejections: [], authorities: [], conflicts: [], missing: []};

  // The number is printed on most pages. Take the reading most pages agree
  // on, and show any page that reads differently: one wrong digit from the
  // scan would otherwise put the action on the wrong matter.
  const numbers = [...scan(pages, /\b(\d{2}\/\d{3},\d{3})\b/g)];
  if (numbers.length) {
    const count = new Map();
    for (const x of numbers) count.set(x.m[1], (count.get(x.m[1]) || 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1])[0][0];
    const first = numbers.find(x => x.m[1] === best);
    out.application = at(first, best, {pages: [...new Set(numbers.filter(x => x.m[1] === best).map(x => x.page))]});
    if (count.size > 1) out.conflicts.push({what: 'Application number', statements: [...count.keys()].map(v => { const x = numbers.find(n => n.m[1] === v); return {value: v, page: x.page, line: x.line, where: count.get(v) + (count.get(v) === 1 ? ' reading' : ' readings')}; })});
  }
  for (const x of scan(pages, /\b(\d{2})\/(\d{2})\/(\d{4})\s+(ELECTRONIC|PAPER)\b/)) { out.notified = at(x, x.m[3] + '-' + x.m[1] + '-' + x.m[2]); break; }

  // Reply periods: every "set to expire N months" statement, with its page.
  for (const x of scan(pages, /SET TO EXPIRE\s+(\d|ONE|TWO|THREE|FOUR|FIVE|SIX)\s*(?:\(\d\)\s*)?-?\s*MONTHS?/gi)) {
    const months = Number(x.m[1]) || words[x.m[1].toUpperCase()];
    out.periods.push(at(x, months, {where: /SHORTENED STATUTORY PERIOD FOR REPLY IS SET/i.test(x.m.input.slice(Math.max(0, x.m.index - 60), x.m.index + 20)) && x.page <= 2 ? 'summary form' : 'action text'}));
  }

  // Final or not: the body sentence is more reliable than OCR of a checkbox.
  const finals = [];
  for (const x of scan(pages, /THIS ACTION IS MADE FINAL/gi)) finals.push(at(x, true, {how: 'action text'}));
  for (const x of scan(pages, /2a\)\s*\[\s*[Xx]\s*\]\s*This action is FINAL/g)) finals.push(at(x, true, {how: 'summary form box'}));
  for (const x of scan(pages, /2b\)\s*\[\s*[Xx]\s*\]\s*This action is non-final/gi)) finals.push(at(x, false, {how: 'summary form box'}));
  if (finals.length) out.final = finals[0];
  if (new Set(finals.map(f => f.value)).size > 1) out.conflicts.push({what: 'Final or non-final', statements: finals.map(f => ({value: f.value ? 'final' : 'non-final', page: f.page, line: f.line}))});

  // Claims, from the summary form.
  for (const x of scan(pages, /Claim\(s\)\s+([\d][\d\s,\-–and]*?)\s+is\/are\s+(pending|allowed|rejected|objected to)/gi)) {
    const key = x.m[2].toLowerCase().replace(' to', '');
    if (!out.claims[key]) out.claims[key] = at(x, claimList(x.m[1]));
  }
  // Rejections, from the body.
  for (const x of scan(pages, /Claims?\s+([\d][\d\s,\-–and]*?)\s+(?:is|are)\s+rejected\s+under\s+(35\s*U\.?\s*S\.?\s*C\.?\s*§?\s*\d+(?:\s*\([a-z0-9]+\))?)/gi))
    out.rejections.push(at(x, claimList(x.m[1]), {basis: flat(x.m[2]).replace(/\s+(?=\()/, '').replace(/U\.?\s*S\.?\s*C\.?/, 'U.S.C.')}));

  // Authorities the examiner relies on.
  const seen = new Set();
  const add = (x, type, cite) => { const key = type + '|' + cite.toLowerCase(); if (seen.has(key)) return; seen.add(key); out.authorities.push(at(x, cite, {type})); };
  for (const x of scan(pages, /MPEP\s*(?:§+\s*)?(\d{3,4}(?:\.\d+)*(?:\([a-z]\))?)/g)) add(x, 'MPEP', 'MPEP § ' + x.m[1]);
  for (const x of scan(pages, /35\s*U\.?\s*S\.?\s*C\.?\s*§?\s*(\d{2,3})((?:\s*\([a-z0-9]+\))*)/g)) add(x, 'Statute', '35 U.S.C. ' + x.m[1] + x.m[2].replace(/\s+/g, ''));
  for (const x of scan(pages, /37\s*C\.?\s*F\.?\s*R\.?\s*§?\s*(1\.\d+)((?:\s*\([a-z0-9]+\))*)/g)) add(x, 'Rule', '37 CFR ' + x.m[1] + x.m[2].replace(/\s+/g, ''));
  for (const x of scan(pages, /((?:In re\s+[A-Z][A-Za-z0-9.&'’-]*(?:\s+[A-Z][A-Za-z0-9.&'’-]*){0,3})|(?:[A-Za-z][A-Za-z0-9.,&'’ -]{1,60}?\s+v\.\s+[A-Za-z][A-Za-z0-9.,&'’ -]{1,80}?)),?\s+(\d{1,4}\s+(?:F\.\s?(?:2d|3d|4th)|Fed\.\s?App(?:x|’x|'x)\.?|U\.\s?S\.|S\.\s?Ct\.|USPQ2d|F\.\s?Supp\.(?:\s?[23]d)?)\s+\d{1,5})(?:\s*\(([^)]{2,40})\))?/g))
    add(x, 'Case', caseName(x.m[1]) + ', ' + flat(x.m[2]) + (x.m[3] ? ' (' + flat(x.m[3]) + ')' : ''));

  // Conflicts the user must resolve.
  const periodValues = new Set(out.periods.map(p => p.value));
  if (periodValues.size > 1) out.conflicts.push({what: 'Reply period', statements: out.periods.map(p => ({value: p.value + (p.value === 1 ? ' month' : ' months'), page: p.page, line: p.line, where: p.where}))});
  if (out.claims.rejected && out.rejections.length) {
    const summary = new Set(expand(out.claims.rejected.value)), body = new Set(out.rejections.flatMap(r => expand(r.value)));
    const onlySummary = [...summary].filter(c => !body.has(c)), onlyBody = [...body].filter(c => !summary.has(c));
    if (onlySummary.length || onlyBody.length) out.conflicts.push({what: 'Rejected claims', statements: [
      {value: 'Summary form: ' + out.claims.rejected.value, page: out.claims.rejected.page, line: out.claims.rejected.line},
      ...out.rejections.map(r => ({value: 'Action text: ' + r.value + ' under ' + r.basis, page: r.page, line: r.line}))]});
  }
  for (const [key, label] of [['application', 'Application number'], ['notified', 'Notification date'], ['final', 'Final or non-final']]) if (!out[key]) out.missing.push(label);
  if (!out.periods.length) out.missing.push('Reply period');
  return out;
}
