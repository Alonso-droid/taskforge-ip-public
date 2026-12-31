// The screen that shows what was read from an office action. Every value
// shows the page and the line it came from. Disagreements are shown side by
// side for the user to settle against the scan. Nothing is saved from here
// without the user choosing to.
import {escapeHtml as h} from './views.js';

export function progressHtml(job, {button}) {
  const pages = job.pages || 0, done = job.done || 0;
  return `<div class="oaread"><p><b>Reading ${h(job.name || 'the file')} on this computer.</b> Nothing is sent anywhere.</p>
   <progress class="oabar" max="${pages || 1}" value="${done}"></progress>
   <p class="quiet">Page ${Math.min(done + 1, pages)} of ${pages} · a few seconds a page</p>
   <div>${button('readStop', 'Stop', job.job)}</div></div>`;
}

import {expand} from './oaread.js';

// Alonso's wording: the user stays responsible for everything taken from here.
export const readerNotice = 'No generative AI was used and nothing was sent anywhere. OCR can misread letters, numbers and dates, so check every value against the scan. You are responsible for everything you send or file.';

const low = 60; // a line with a word below this confidence is unclear
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${months[m[2] - 1]} ${Number(m[3])}, ${m[1]}` : String(iso || ''); };
const usNumber = s => String(s || '').replace(/\D/g, '');
const claimWord = list => expand(String(list || '')).length === 1 ? 'Claim' : 'Claims';
const claimText = list => String(list || '').replace(/-/g, '–').replace(/,\s*(?=[^,]*$)/, expand(String(list)).length > 1 && /,/.test(list) ? ' and ' : ', ');
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

// Where a value sits on its page: the words of its line that hold it, else
// the whole line. Boxes are in the page's own pixels.
export function locate(job, x, value) {
  const page = (job.results || []).find(p => p.page === x?.page);
  if (!page?.lines?.length) return null;
  const want = String(x.line || '').replace(/\s+/g, ' ').trim();
  let at = page.lines.findIndex(l => l.text === want);
  if (at < 0) at = page.lines.findIndex(l => want && (l.text.includes(want) || want.includes(l.text)) && l.text.length > 3);
  if (at < 0) return null;
  let line = page.lines[at], box = line.box;
  const tokens = String(value ?? '').split(/[^A-Za-z0-9]+/).filter(t => t.length > 0);
  const spelled = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  const has = (w, t) => { const word = w.text.replace(/[^A-Za-z0-9]/g, '').toLowerCase(); return word.includes(t.toLowerCase()) || (spelled[t] && word === spelled[t]); };
  // A value can start on the next line or two (a case name after a line
  // break, say); look there before falling back to the whole line.
  for (let k = at; tokens.length && k < Math.min(page.lines.length, at + 3); k++) {
    const words = page.lines[k].words || [];
    const first = words.findIndex(w => has(w, tokens[0]));
    if (first < 0) continue;
    let last = first;
    for (let i = first; i < words.length && i < first + 12; i++) if (has(words[i], tokens.at(-1))) { last = i; break; }
    const ws = words.slice(first, last + 1);
    const x0 = Math.min(...ws.map(w => w.box[0])), y0 = Math.min(...ws.map(w => w.box[1]));
    line = page.lines[k];
    box = [x0, y0, Math.max(...ws.map(w => w.box[0] + w.box[2])) - x0, Math.max(...ws.map(w => w.box[1] + w.box[3])) - y0];
    break;
  }
  return {page: page.page, box, confidence: line.confidence};
}
// A value read on one page only, from a line the scanner was unsure of.
export function unclear(job, x, value) {
  const spot = locate(job, x, value);
  if (!spot || spot.confidence >= low) return false;
  const v = String(value ?? '').replace(/\s+/g, '');
  return (job.results || []).filter(p => p.text.replace(/\s+/g, '').includes(v)).length <= 1;
}

export function reviewHtml(job, read, {button, matter, matterRecord}) {
  const pages = job.results || [];
  const flagged = new Set();
  // A value the user can click to see on the scan.
  const val = (text, x, value = text) => {
    const spot = x && locate(job, x, value);
    if (!spot) return `<span class="oav none">${h(text)}</span>`;
    return `<button type="button" class="oav" data-act="oaShow" data-id="${spot.page}:${spot.box.join(',')}" title="Show on page ${spot.page}">${h(text)}</button>`;
  };
  const pageTag = x => x?.page ? `<span class="oapg">page ${x.page}</span>` : '';
  const check = (x, value) => { if (!x || !unclear(job, x, value)) return ''; flagged.add(x.page); return ` <span class="oatag">unclear on the scan · check page ${x.page}</span>`; };

  // Disagreements first: the user picks after reading the pages.
  const own = matter && usNumber(matter.application || matter.number);
  const attention = read.conflicts.map((c, i) => {
    c.statements.forEach(s => flagged.add(s.page));
    const name = 'pick' + i;
    return `<fieldset class="oaattn" data-what="${h(c.what)}"><legend>${h(c.what === 'Application number' ? 'The application number reads differently on some pages' : c.what === 'Reply period' ? 'The action gives different reply periods' : c.what === 'Final or non-final' ? 'The action says both final and non-final' : 'The rejected claims differ between the summary and the action text')}</legend>
      ${c.statements.map((s, k) => `<label class="oaopt"><input type="radio" name="${name}" value="${k}" required data-act="oaShow" data-id="${(locate(job, s, s.value)?.page || s.page) + ':' + (locate(job, s, s.value)?.box || []).join(',')}"><b>${h(s.value)}</b><span class="where">${h(s.where || '“' + String(s.line || '').slice(0, 70) + '”')}</span>${c.what === 'Application number' && own && usNumber(s.value) === own ? '<span class="pill ok">matches the matter</span>' : ''}${pageTag(s)}</label>`).join('')}
      <small class="quiet">Choose the one that is right after reading the pages. TaskForge does not choose for you.</small></fieldset>`;
  }).join('');

  // The practitioner's summary.
  const finalValue = read.final === null ? null : read.final.value;
  const conflictOn = what => read.conflicts.some(c => c.what === what);
  const rejected = read.claims.rejected?.value || read.rejections.map(r => r.value).join(', ');
  const nRejected = rejected ? expand(rejected).length : 0, nAllowed = read.claims.allowed ? expand(read.claims.allowed.value).length : 0;
  const kind = conflictOn('Final or non-final') || finalValue === null ? 'Office action' : finalValue ? 'Final office action' : 'Non-final office action';
  const lead = nRejected ? `${conflictOn('Final or non-final') || finalValue === null ? 'Rejection' : finalValue ? 'Final rejection' : 'Non-final rejection'} of ${plural(nRejected, 'claim')}${nAllowed ? `; ${plural(nAllowed, 'claim')} allowed` : ''}` : nAllowed ? `${plural(nAllowed, 'claim')} allowed` : kind;
  const bases = [...new Set(read.rejections.map(r => r.basis))];
  const sub = read.rejections.length ? read.rejections.slice(0, 3).map(r => `${claimWord(r.value)} ${claimText(r.value)} ${expand(r.value).length === 1 ? 'is' : 'are'} rejected under ${r.basis}.`).join(' ') + (read.rejections.length > 3 ? ` ${read.rejections.length - 3} more rejections in the action.` : '') : '';
  const periods = [...new Set(read.periods.map(p => p.value))];
  const row = (label, body) => `<dt>${h(label)}</dt><dd>${body}</dd>`;
  const notFound = '<span class="quiet">not found · read it on the scan</span>';
  const appNote = !read.application || !own ? '' : own === usNumber(read.application.value) ? ' <span class="pill ok">matches the matter</span>' : ` <span class="pill bad">not the matter’s number (${h(matter.application || matter.number)})</span>`;
  // Rules printed on the USPTO summary and cover forms are the same in every
  // action; they are listed apart from what the examiner cites.
  const formPage = n => /Office Action Summary|PTOL-(?:90|326)/i.test(pages.find(p => p.page === n)?.text || '');
  const examiner = read.authorities.filter(a => !formPage(a.page)), printed = read.authorities.filter(a => formPage(a.page));
  const cites = list => list.map(a => val(a.value, a, a.value.replace(/^(MPEP §|35 U\.S\.C\.|37 CFR) /, ''))).join(', ');
  const summary = `<dl class="oagrid">
    ${row('Application', read.application ? val(read.application.value, read.application) + appNote + check(read.application, read.application.value) : notFound)}
    ${row('Notified', read.notified ? val(longDate(read.notified.value), read.notified, read.notified.value.slice(5, 7) + '/' + read.notified.value.slice(8) + '/' + read.notified.value.slice(0, 4)) + check(read.notified, read.notified.value.slice(5, 7) + '/' + read.notified.value.slice(8) + '/' + read.notified.value.slice(0, 4)) : notFound)}
    ${row('Final', conflictOn('Final or non-final') ? '<span class="quiet">choose above</span>' : read.final ? val(read.final.value ? 'Yes' : 'No', read.final, read.final.value ? 'FINAL' : 'non-final') + ` <span class="quiet">· from the ${h(read.final.how)}</span>` : '<span class="quiet">not stated clearly · you choose below</span>')}
    ${row('Reply period', conflictOn('Reply period') ? '<span class="quiet">choose above</span>' : periods.length ? val(plural(periods[0], 'month'), read.periods[0], 'EXPIRE') + ' <span class="quiet">· dates are worked out in the letter and stay unverified</span>' : notFound)}
    ${['allowed', 'rejected', 'objected', 'pending'].filter(k => read.claims[k]).map(k => row(k === 'objected' ? 'Objected to' : k[0].toUpperCase() + k.slice(1), val(claimWord(read.claims[k].value) + ' ' + claimText(read.claims[k].value), read.claims[k], read.claims[k].value) + check(read.claims[k], read.claims[k].value))).join('')}
    ${read.rejections.length ? row('Grounds', read.rejections.map(r => val(r.basis, r, r.basis.replace(/[^\d()a-z]/g, ' ').trim())).join(', ')) : ''}
    ${examiner.length ? row('Cited', cites(examiner.slice(0, 4)) + (examiner.length > 4 ? ` <details class="oamore"><summary>and ${examiner.length - 4} more</summary>${cites(examiner.slice(4))}</details>` : '')) : ''}
    ${printed.length ? row('On the forms', `<details class="oamore"><summary>${plural(printed.length, 'standard rule')} printed on every action</summary>${cites(printed)}</details>`) : ''}
   </dl>`;

  const needFinal = finalValue === null && !conflictOn('Final or non-final');
  const thumbs = pages.map(p => `<button type="button" class="oathumb${flagged.has(p.page) ? ' flag' : ''}" data-act="oaShow" data-id="${p.page}:" aria-label="Page ${p.page}"><canvas data-page="${p.page}" width="52" height="67"></canvas><b>${p.page}</b></button>`).join('');
  const blocked = attention || needFinal;
  return `<div class="oareview" data-job="${h(job.job)}">
   <p class="oaduty">TaskForge read ${plural(pages.length, 'scanned page')} with text-recognition software (Tesseract OCR) on this computer, in ${job.seconds} seconds. <b>${h(readerNotice)}</b></p>
   ${job.skipped?.length ? `<p class="tip">Not read: ${job.skipped.map(s => 'page ' + s.page + ' (' + h(s.why) + ')').join(', ')}.</p>` : ''}
   <div class="oacols">
    <section class="oaviewer"><div class="oathumbs">${thumbs}</div>
     <div class="oapage"><canvas id="oaCanvas" width="1080" height="1398" aria-label="The scanned page"></canvas><p id="oaCaption" class="quiet">Page 1 of ${pages.length}</p></div></section>
    <form id="oaLetterForm" class="oaside">
     ${attention ? `<div><h3 class="oah">Check these against the scan first</h3>${attention}</div>` : ''}
     ${needFinal ? `<fieldset class="oaattn"><legend>Final or non-final? The text does not say clearly.</legend>
       <label class="oaopt"><input type="radio" name="final" value="final" required><b>Final</b></label>
       <label class="oaopt"><input type="radio" name="final" value="nonfinal"><b>Non-final</b></label></fieldset>` : ''}
     ${!matter && read.application ? `<div class="oanew"><p><b>${matterRecord ? h([matterRecord.number, matterRecord.title].filter(Boolean).join(' · ')) + ' has no patent record yet.' : 'This file is not linked to a patent record.'}</b> TaskForge read application number ${h(read.application.value)}. Check it on the scan, then create the record if you want it on file. The letter works either way.</p><div>${button('oaPatent', 'Create the patent record', job.job)}</div></div>` : ''}
     <div class="oasum"><p class="oalead">${h(lead)}</p>${sub ? `<p class="oasub">${h(sub)}</p>` : ''}${summary}
      ${read.missing.length ? `<p class="tip">Not found: ${h(read.missing.join(', '))}. Read these on the scan.</p>` : ''}</div>
     <div class="actions oafoot"><small class="quiet">Click a value to see it on the scan. Dates taken from here stay unverified until you confirm them.</small>
      ${button('readSaveText', 'Save the text', job.job)}<button class="primary" id="oaGo"${blocked ? ' disabled' : ''}>Start the reporting letter</button></div>
    </form>
   </div></div>`;
}

// What the user chose for each disagreement, and the note the letter shows
// the user (not printed or sent) when its dates rest on one of those choices.
export function choices(read, formEl) {
  const data = new FormData(formEl), out = {notes: []};
  read.conflicts.forEach((c, i) => {
    const s = c.statements[Number(data.get('pick' + i))];
    if (!s) return;
    if (c.what === 'Application number') out.application = s.value;
    if (c.what === 'Final or non-final') out.final = s.value === 'final';
    if (c.what === 'Reply period') {
      out.period = Number.parseInt(s.value, 10);
      const others = c.statements.filter(x => x !== s).map(x => `page ${x.page} says ${x.value}`).join(', ');
      out.notes.push(`The dates in this letter use the ${(['', 'one', 'two', 'three', 'four', 'five', 'six'][Number.parseInt(s.value, 10)] || Number.parseInt(s.value, 10))}-month reply period that you chose on ${longDate(new Date().toISOString().slice(0, 10))} (page ${s.page}); ${others}. Check them against the action.`);
    }
    if (c.what === 'Rejected claims') out.rejectedNote = `You chose “${s.value}” where the summary and the action text differ (page ${s.page}).`;
  });
  if (out.rejectedNote) out.notes.push(out.rejectedNote);
  const final = data.get('final');
  if (final) { out.final = final === 'final'; out.notes.push(`You chose ${final === 'final' ? 'final' : 'non-final'} because the text does not say clearly.`); }
  if (out.final === undefined && read.final) out.final = read.final.value;
  return out;
}

// The values the reporting letter forms take, with the page each came from.
export function letterValues(read, final, picked = {}) {
  const values = {}, scanned = {};
  const put = (key, value, x) => { if (value === undefined || value === null || value === '') return; values[key] = String(value); scanned[key] = x?.page; };
  put('appNumber', picked.application || read.application?.value, read.application);
  put('mailed', read.notified?.value, read.notified);
  put('pending', read.claims.pending?.value, read.claims.pending);
  put('rejected', read.claims.rejected?.value, read.claims.rejected);
  put('allowedClaims', read.claims.allowed?.value, read.claims.allowed);
  if (final) put('objectedClaims', read.claims.objected?.value, read.claims.objected);
  else {
    const periods = picked.period ? [picked.period] : [...new Set(read.periods.map(p => p.value))];
    if (periods.length === 1 && [1, 2, 3].includes(periods[0])) put('period', periods[0] + (periods[0] === 1 ? ' month' : ' months'), read.periods[0]);
    if (read.rejections.length) put('rejections', read.rejections.map(r => 'Claims ' + r.value + ' rejected under ' + r.basis + '.').join('\n'), read.rejections[0]);
  }
  return {form: final ? 'finalOA' : 'pNonFinal', values, scanned};
}

export function textNote(job) {
  return (job.results || []).map(p => `--- Page ${p.page} (read with ${p.confidence}% average confidence) ---\n${p.text.trim()}`).join('\n\n');
}
