// Cited references for an office action: paste the list (for example from
// the PTO-892 or the action itself), and TaskForge keeps one document record
// per reference, linked to the office event, in one of three states:
//   On file            a copy is stored in TaskForge
//   Available          a patent or published application: an official or
//                      free source can show it (links open in your browser)
//   You need to get it usually non-patent literature, or a number TaskForge
//                      could not read; attach your copy when you have it
// Nothing is looked up automatically and nothing is sent anywhere: the links
// open in the user's browser only when clicked. TaskForge never claims to
// have read a reference it does not hold.

export const citedTag = 'cited-reference';

const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const offices = 'US|EP|WO|JP|CN|KR|DE|GB|FR|CA|AU|TW|IN|BR|RU|ES|IT|NL|SE|CH|AT|DK|FI|NO|IL|MX|SG';

// Reads one line as a patent document number where it confidently can, and
// otherwise keeps it as non-patent literature. A number is only accepted if
// its digits fit that office's usual shapes; anything else is kept as text
// with a note, never guessed. Japanese numbers keep their era letter (S
// Showa, H Heisei, R Reiwa) and era year exactly as written, because
// converting them is easy to get wrong; a JP number with no kind code is
// marked "check".
const shapes = {
  US: n => /^\d{6,8}$/.test(n) || /^(19|20)\d{9}$/.test(n) || /^(RE|D|PP)\d{4,6}$/.test(n),
  EP: n => /^\d{7}$/.test(n),
  WO: n => /^(19|20)\d{8}$/.test(n) || /^\d{7}$/.test(n),
  JP: n => /^[SHR]\d{8}$/.test(n) || /^(19|20)\d{8}$/.test(n) || /^\d{7}$/.test(n),
  CN: n => /^\d{9}$/.test(n) || /^\d{12}$/.test(n) || /^\d{8}[\dX]$/.test(n),
  KR: n => /^(10|20)(19|20)\d{9}$/.test(n) || /^\d{7}$/.test(n),
  DE: n => /^\d{7,8}$/.test(n) || /^\d{12}$/.test(n) || /^\d{15}$/.test(n),
  other: n => /^\d{5,12}$/.test(n)
};
function normalNumber(office, text) {
  let n = text.toUpperCase().replace(/[\s,.\/-]/g, '');
  if (office === 'JP') { const era = text.toUpperCase().match(/^([SHR])\s?-?(\d{1,2})\s?-?(\d{3,7})$/); if (era) n = era[1] + era[2].padStart(2, '0') + era[3].padStart(6, '0'); }
  if (office === 'US') { const pub = text.match(/^((?:19|20)\d{2})\s?[\/-]\s?(\d{6})$/); if (pub) n = pub[1] + '0' + pub[2]; }
  return n;
}
export function readCitation(line) {
  let raw = clean(line).replace(/^\s*(\d+[.)]|[-*•])\s+/, '');
  raw = raw.replace(new RegExp('^[A-Z]\\s*\\*?\\s+(?=(?:' + offices + '|U\\.S\\.)[\\s-]?[\\dSHR])'), '');
  if (!raw) return null;
  const head = raw.replace(/^U\.\s?S\.?\s*(?:Pat(?:ent)?\.?\s*(?:App(?:lication)?\.?\s*)?(?:Pub(?:lication)?\.?\s*)?No\.?\s*)?/i, 'US ');
  const m = head.match(new RegExp('^\\*?\\s*(' + offices + ')[\\s-]*([SHR]?[\\d][\\d ,./-]*\\d|[SHR]\\d)[\\s-]*([A-Z]\\d?)?(?=$|[\\s,;(])(.*)$', 'i'));
  if (!m) return {type: 'npl', raw, text: raw};
  const office = m[1].toUpperCase();
  const valid = shapes[office] || shapes.other;
  // Try the whole run of digits first, then drop trailing groups (such as a
  // date) until the number fits.
  let digits = m[2], kind = (m[3] || '').toUpperCase(), rest = m[4], number = '';
  for (;;) {
    const n = normalNumber(office, digits);
    if (valid(n)) { number = n; break; }
    const cut = digits.match(/^(.*\d)[\s,./-]+(\d+)$/);
    if (!cut) break;
    rest = digits.slice(cut[1].length) + (kind ? ' ' + kind : '') + rest;
    kind = '';
    digits = cut[1];
  }
  if (!number) return {type: 'npl', raw, text: raw, notes: ['Looked like a patent number but its digits did not fit. Check it.']};
  const notes = [];
  if (office === 'US' && /^(19|20)\d{2}0\d{6}$/.test(number) && /^(?:19|20)\d{2}\s?[\/-]\s?\d{6}$/.test(digits)) notes.push('Publication number padded to 11 digits; check it.');
  if (office === 'JP') {
    if (!kind) notes.push('No kind code: Japanese numbers repeat across application, publication and patent series. Check which document is meant.');
    if (/^[SHR]/.test(number)) notes.push('Imperial-era year kept as written (' + number.slice(0, 3) + ').');
    const serial = digits.toUpperCase().match(/^[SHR]\s?-?\d{1,2}\s?-?(\d{3,7})$/);
    if (serial && serial[1].length < 6) notes.push('Serial padded with zeros to 6 digits; check it.');
  }
  return {type: 'patent', raw, office, number, kind, id: office + number + kind, rest: clean(rest.replace(/^[\s,;:-]+/, '')), notes};
}

export function readList(text) {
  const seen = new Set();
  return String(text || '').split(/\r?\n/).map(readCitation).filter(Boolean).filter(c => {
    const key = c.type === 'patent' ? c.office + c.number : c.raw.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Links that open in the user's browser. Search links carry the citation
// text in the address, so that text reaches the site only when clicked.
export function linksFor(c) {
  const q = encodeURIComponent;
  if (c.type === 'patent') {
    const pn = c.office + c.number + c.kind;
    const out = [['Google Patents', 'https://patents.google.com/patent/' + q(pn)], ['Espacenet', 'https://worldwide.espacenet.com/patent/search?q=pn%3D' + q(c.office + c.number)]];
    if (c.office === 'US') out.push(['USPTO Patent Public Search', 'https://ppubs.uspto.gov/pubwebapp/']);
    if (c.office === 'JP') out.push(['J-PlatPat (machine translation available there)', 'https://www.j-platpat.inpit.go.jp/']);
    return out;
  }
  return [['Google Scholar', 'https://scholar.google.com/scholar?q=' + q(c.text.slice(0, 250))], ['Google Patents (includes Scholar)', 'https://patents.google.com/?q=' + q('"' + c.text.slice(0, 120) + '"')]];
}

// The state of a saved reference record.
export function stateOf(doc, parsed) {
  if (doc?.files?.length) return {key: 'file', label: 'On file', note: 'A copy is stored in TaskForge.'};
  if (parsed?.type === 'patent') return {key: 'available', label: 'Available', note: parsed.office === 'US' || parsed.office === 'EP' || parsed.office === 'WO'
    ? 'Published patent documents are free to view at the links. TaskForge has not read it.'
    : 'Free to view at the links, usually in the original language. The USPTO usually sends a copy of a cited foreign document with the action; attach that copy. TaskForge has not read it.'};
  return {key: 'get', label: 'You need to get it', note: 'Usually sent with the office action, or from a library or the publisher. Attach your copy here.'};
}

export const confirmedDoi = d => (String(d?.description || '').match(/You confirmed the match: DOI (\S+)/) || [])[1] || '';
export function referencesCard(event, docs, {button, h}) {
  const list = docs.map(d => ({d, c: readCitation(d.reference || d.title)})).map(({d, c}) => ({d, c, s: stateOf(d, c)}));
  const counts = ['file', 'available', 'get'].map(k => list.filter(x => x.s.key === k).length);
  const rows = list.map(({d, c, s}) => `<tr class="ref-${s.key}">
    <td><span class="refstate ${s.key}">${h(s.label)}</span></td>
    <td><b>${h(c?.type === 'patent' ? c.office + ' ' + c.number + (c.kind ? ' ' + c.kind : '') : d.title)}</b>${c?.rest ? '<br><small>' + h(c.rest) + '</small>' : ''}${(c?.notes || []).map(n => '<br><small class="warn">' + h(n) + '</small>').join('')}<br><small>${h(s.note)}</small>${confirmedDoi(d) ? '<br><small><b>You confirmed:</b> <a href="https://doi.org/' + h(confirmedDoi(d)) + '" target="_blank" rel="noopener noreferrer">doi.org/' + h(confirmedDoi(d)) + '</a></small>' : ''}<div class="refmatch" id="match-${h(d.id)}"></div></td>
    <td class="acts">${c?.type !== 'patent' && !d.files?.length && !confirmedDoi(d) ? button('refCrossref', 'Find at Crossref', d.id) : ''}${confirmedDoi(d) && !d.files?.length ? button('refFree', 'Find a free copy (Unpaywall)', d.id) : ''}${linksFor(c || {type: 'npl', text: d.title}).map(([label, url]) => `<a class="button" href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(label)}</a>`).join('')}${button('show', s.key === 'file' ? 'Open' : 'Attach copy', d.id)}</td></tr>`).join('');
  return `<section class="card refs"><h2>Cited references · ${list.length}</h2>
   ${list.length ? `<p><span class="refstate file">${counts[0]} on file</span> <span class="refstate available">${counts[1]} available</span> <span class="refstate get">${counts[2]} you need to get</span></p>
   <table class="refs"><tbody>${rows}</tbody></table>` : '<p>No references listed yet.</p>'}
   <form id="refsForm" data-event="${h(event.id)}"><label>Paste the cited references, one per line (for example from the Notice of References Cited)
    <textarea name="list" placeholder="US 2015/0123456 A1 Smith&#10;JP 2003-123456 A&#10;Doe, J. &quot;Widget design.&quot; J. Mech. 12 (2010): 34-56"></textarea></label>
    <div class="row"><button class="primary">Add to the list</button></div></form>
   <p><small>Nothing is looked up automatically. The links open in your browser only when you click them; search links send the citation text to that site. A related family member or a machine translation is not the cited document: rely on the copy that was cited.</small></p></section>`;
}

// Crossref match for literature, only when the user asks for it. The score
// is the share of the found title's words that appear in the citation; it
// says how alike the two look, not that they are the same paper.
const words = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2);
export function matchScore(citation, hit) {
  const have = new Set(words(citation)), title = words(hit?.title);
  if (!title.length) return 0;
  return title.filter(w => have.has(w)).length / title.length;
}
export function crossrefQuery(text) {
  return clean(text).replace(/[^\p{L}\p{N} '&.,:;()\/-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 180).trim();
}
export function matchLine(citation, hit) {
  if (!hit) return {strength: 'none', label: 'Crossref found nothing that looks like it.'};
  const score = matchScore(citation, hit), short = words(hit.title).length < 4;
  const doi = (hit.source || '').replace(/^Crossref · DOI /, '');
  // A short title matches too easily to call it likely.
  const strength = score >= 0.8 && !short ? 'likely' : score >= 0.8 ? 'possible' : 'weak';
  const lead = {likely: 'Likely match, not confirmed: ', possible: 'Possible match (short title, check the authors and year): ', weak: 'Weak match, probably not it: '}[strength];
  return {strength, doi, title: hit.title, score, label: lead + hit.title + (doi ? ' · doi.org/' + doi : '')};
}
