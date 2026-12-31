// "New at the USPTO": the explainer, the switch, what the daily check found
// and its log. Everything shown is computed from this build's settings
// (src/watch.js) and the user's own portfolio; nothing here contacts the USPTO.

const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const when = iso => iso ? new Date(iso).toLocaleString() : '';

// Published limits, as summarized from USPTO documentation by third parties
// (the USPTO's own pages could not be read when this was written).
export const limits = {odpWeek: 5000000, tsdrMinute: 60};

function explainer(state, {h}) {
  const patents = state.patents || 0, marks = state.marks || 0, total = patents + marks;
  const share = total ? (patents * 7 / limits.odpWeek * 100) : 0;
  const pctText = !patents ? '0%' : share < 0.001 ? '<0.001%' : share.toFixed(3) + '%';
  const perMinute = Math.round(60000 / state.pace.tsdr);
  const seconds = (patents * state.pace.uspto + marks * state.pace.tsdr) / 1000;
  const duration = seconds < 60 ? 'under 1 min' : '~' + Math.ceil(seconds / 60) + ' min';
  return `<div class="watchx">
   <div class="watchx-hero"><div class="watchx-badge" aria-hidden="true">✓</div><div><h2>A daily look at the USPTO, on your terms</h2>
    <p>Once a day TaskForge can ask the USPTO whether anything new happened on your open US applications and marks: a new office action, a notice of allowance, a status change. You see the news here and decide what to do. It is off until you turn it on.</p></div></div>
   <div class="watchx-flow" role="img" aria-label="Your computer sends application numbers and your key to the USPTO and gets the public file history back">
    <div class="node you"><b>Your computer</b><small>TaskForge, with your records</small></div>
    <div class="pipe"><span class="out">→ application and serial numbers<br>→ your own API key</span><span class="back">← the public file history and status</span></div>
    <div class="node office"><b>USPTO</b><small>api.uspto.gov · tsdrapi.uspto.gov</small></div>
   </div>
   <div class="watchx-grid">
    <div class="wtile sent"><h3>What is sent</h3><ul><li>The application or serial number of each open US patent application and trademark</li><li>Your own USPTO key, the one you saved in Research</li></ul></div>
    <div class="wtile never"><h3>What is never sent</h3><ul><li>Titles, clients, notes, documents or deadlines</li><li>Anything about foreign, closed, abandoned or expired rights</li><li>Anything to anyone other than the USPTO</li></ul></div>
    <div class="wtile calm"><h3>Why we don't think it is a concern</h3><ul>
     <li><b>Public data.</b> It reads the USPTO's public file data for numbers you already handle. The key is a data key, not your USPTO.gov password, which TaskForge never asks for. Unpublished applications are not in that public data, so the check usually finds nothing for them until they publish.</li>
     <li><b>Your key, your choice.</b> It runs on the free key you requested for yourself. Nobody else's key is used, and nothing runs until you tick the box below.</li>
     <li><b>Gentle.</b> One request at a time, a pause between each, once a day. If the USPTO answers “slow down” (HTTP 429) or refuses the key, the check stops at once and waits for tomorrow.</li>
     <li><b>Read only.</b> It never files, changes or submits anything at the USPTO, and it never changes your records by itself.</li></ul></div>
   </div>
   <div class="watchx-meter">
    <div><span class="big">${total}</span><small>requests a day for your portfolio<br>${h(plural(patents, 'patent application'))} · ${h(plural(marks, 'mark'))}</small></div>
    <div><span class="big">${h(pctText)}</span><small>of the weekly patent-data allowance per key (about ${limits.odpWeek.toLocaleString()} requests)</small></div>
    <div><span class="big">${perMinute}</span><small>trademark requests a minute at most, under the TSDR limit of ${limits.tsdrMinute}</small></div>
    <div><span class="big">${duration}</span><small>for a full check, plus the USPTO's answer time, in the background</small></div>
   </div>
   <p class="watchx-fine"><small>Limits as published for the USPTO Open Data Portal and TSDR and summarized in developer documentation; the USPTO can change them, so check data.uspto.gov for current figures. A check covers at most 400 rights a day. The check can miss or misread an event: the USPTO's data can lag its mailings, and event names change. It is a second pair of eyes, not a replacement for your own docket review. What the USPTO logs about requests made with your key is set by its own terms, which you accepted when you requested the key.</small></p>
  </div>`;
}

// What each kind of event usually asks of the practitioner, in plain words.
// Guidance only: the action itself sets what is due and when.
const nextSteps = {
  finalOA: {rank: 1, what: 'Final rejection', task: 'Review the final rejection and choose how to respond', next: 'Decide the route: amend after final, interview, request continued examination or appeal. The action states the reply period; read it there.'},
  pNonFinal: {rank: 2, what: 'Non-final rejection', task: 'Review the office action and plan the response', next: 'Read the rejections, report to the client and prepare a response. The action states the reply period; read it there.'},
  tmOA: {rank: 2, what: 'Trademark office action', task: 'Review the trademark office action and plan the response', next: 'Read the refusals or requirements, report to the client and prepare a response by the date in the action.'},
  pRestriction: {rank: 3, what: 'Restriction or election requirement', task: 'Review the restriction requirement and get the client\'s election', next: 'Ask the client which group or species to elect, then reply by the date in the action.'},
  pMissingParts: {rank: 3, what: 'Notice to file missing parts', task: 'File the missing parts and fees', next: 'Check what is missing and file it by the date in the notice.'},
  pAllowance: {rank: 4, what: 'Notice of allowance', task: 'Report the allowance and pay the issue fee', next: 'Tell the client, consider continuations, and pay the issue fee by the date in the notice. That period cannot be extended.'},
  tmNOA: {rank: 4, what: 'Trademark notice of allowance', task: 'Report the allowance and plan the statement of use', next: 'Tell the client and diary the statement of use or an extension request.'},
  pAbandoned: {rank: 1, what: 'Abandonment', task: 'Review the abandonment and decide on a petition to revive', next: 'Check whether this was intended. If not, consider a petition to revive promptly.'},
  issued: {rank: 5, what: 'Patent issued', task: 'Report the issued patent and docket maintenance fees', next: 'Send the patent to the client and docket the maintenance fee windows.'},
  tmReg: {rank: 5, what: 'Mark registered', task: 'Report the registration and docket maintenance', next: 'Send the certificate to the client and docket the maintenance filings.'},
  tmPublished: {rank: 5, what: 'Published for opposition', task: 'Tell the client the mark is published', next: 'Watch the opposition period; nothing is usually due from you.'}
};
const fallback = {rank: 6, what: 'Something changed', task: 'Check the USPTO record for this change', next: 'TaskForge could not tell what this event means. Open the record at the USPTO and decide.'};
export const stepFor = n => nextSteps[n.form] || (n.label === 'Abandoned' ? nextSteps.pAbandoned : fallback);
const addDays = (iso, days) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

// A tick list, grouped by what the item asks of you. Ticked items become
// tasks in one step; each row's menu holds everything else.
const shortDate = iso => { const d = new Date(String(iso) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(undefined, {month: 'short', day: 'numeric', timeZone: 'UTC'}); };
const goodNews = ['pAllowance', 'tmNOA', 'issued', 'tmReg', 'tmPublished'];
export const groupOf = n => goodNews.includes(n.form) ? 'good' : stepFor(n) === fallback ? 'other' : 'respond';
export const taskDays = 7;
export function newsList(news, rows, {button, h}) {
  if (!news.length) return '';
  const items = [...news].sort((a, b) => stepFor(a).rank - stepFor(b).rank || String(b.date).localeCompare(String(a.date)));
  const row = n => {
    const st = stepFor(n), name = rows.find(r => r.id === n.id)?.title || '(record not found)';
    const dates = n.form && !['issued', 'tmReg', 'tmPublished'].includes(n.form);
    return `<div class="tickrow"><label><input type="checkbox" name="pick" value="${h(n.key)}" checked><span class="t"><b>${h(st.task)}</b><span>${h(name)}</span></span></label><small class="d">${h(shortDate(n.date))}</small>
     <details class="rowmenu"><summary aria-label="More">⋯</summary><div class="menu">
      ${button('show', 'Open the matter', n.id)}${dates ? button('gapForm', 'Work out the response date', n.form + '|' + n.id) : ''}${button('watchEvent', 'Save to matter history only', n.key)}${button('watchDismiss', 'Dismiss', n.key)}
      <p><small>${h(st.next)}</small></p><p><small>USPTO shows: ${h(n.text)}${n.code ? ' (' + h(n.code) + ')' : ''}, dated ${h(n.date || 'unknown')}. Found ${h(String(n.foundAt || '').slice(0, 10))}.</small></p>
     </div></details></div>`;
  };
  const groups = [['respond', 'Needs a response'], ['good', 'Good news'], ['other', 'Check these yourself']]
    .map(([k, label]) => [label, items.filter(n => groupOf(n) === k)]).filter(([, list]) => list.length);
  return `<form id="watchTicks"><div class="ticklist">${groups.map(([label, list]) => `<h2>${h(label)}</h2>${list.map(row).join('')}`).join('')}</div>
   <div class="tickfoot"><small>Ticked items become tasks, due in a week, and are saved to each matter's history. You can change them afterwards.</small><button class="primary" id="tickAdd">Add ${items.length} ${items.length === 1 ? 'task' : 'tasks'}</button></div></form>`;
}

// The check's status in one line. Skipped or failed rights stay visible, so a
// quiet page never reads as an all-clear.
export function statusLine(state, rows, {h}) {
  const last = (state.log || [])[0];
  if (!last) return '<p class="watchstatus">Not checked yet. Choose <b>Check now</b> for the first check.</p>';
  const problems = [last.stopped, last.skipped ? last.skipped + ' skipped (no key)' : '', last.errors ? last.errors + ' could not be read' : ''].filter(Boolean);
  const missed = last.missed || [];
  const names = id => (rows.find(r => r.id === id)?.title) || '';
  const list = missed.length ? '<ul>' + missed.slice(0, 20).map(m => `<li>${names(m.id) ? h(names(m.id)) + ' · ' : ''}US ${h(m.number)}: ${h(m.why)}</li>`).join('') + (missed.length > 20 ? '<li>and ' + (missed.length - 20) + ' more</li>' : '') + '</ul>' : '';
  const bad = problems.length || missed.length;
  const when = new Date(last.at), today = new Date().toDateString() === when.toDateString();
  const lead = 'Checked ' + (today ? 'today at ' + when.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) : when.toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})) + ' · ' + (state.patents + state.marks) + ' matters';
  return `<div class="watchstatus">${h(lead)}${bad ? ` · <details class="missed"><summary>${missed.length ? h(missed.length + (missed.length === 1 ? " couldn't be checked" : " couldn't be checked")) : 'the check stopped early'}</summary>${last.stopped ? '<p>' + h(last.stopped) + '</p>' : ''}${list}<p><small>Look at these at the USPTO yourself.</small></p></details>` : ''} · ${'<button type="button" class="link" data-act="watchCheck" data-id="">Check now</button>'}</div>`;
}

function log(list, {h}) {
  if (!list.length) return '<p><small>No checks yet.</small></p>';
  return `<table class="watchlog"><thead><tr><th>When</th><th>How</th><th>Checked</th><th>Requests</th><th>New</th><th>Result</th></tr></thead><tbody>${list.map(r => `<tr>
   <td>${h(when(r.at))}</td><td>${r.reason === 'manual' ? 'Check now' : 'Daily'}</td><td>${r.checked}</td><td>${r.requests}</td><td>${r.found}</td>
   <td>${r.stopped ? `<b class="warn">${h(r.stopped)}</b>` : r.errors ? h(plural(r.errors, 'answer')) + ' could not be read' : r.skipped ? h(plural(r.skipped, 'right')) + ' skipped (no key)' : 'OK'}</td></tr>`).join('')}</tbody></table>`;
}

export function watchPage(state, rows, {button, h}) {
  const head = '';
  if (!state) return head + '<section class="card"><p>Loading…</p></section>';
  if (state.preview) return head + '<section class="card">' + explainer({patents: 3, marks: 2, pace: {uspto: 250, tsdr: 1500}}, {h}) + '<p class="notice">The USPTO check is available when TaskForge runs on your computer.</p></section>';
  if (state.sample) return head + '<section class="card">' + explainer(state, {h}) + '<p class="notice">The check reads your own portfolio. Turn it on from TaskForge, not the sample workspace.</p></section>';
  const keys = state.keys || {}, noKey = !keys.uspto && !keys.tsdr;
  const switchForm = state.enabled
    ? `<div class="row watchon"><span class="pill ok">On since ${h(when(state.agreedAt))}</span>${button('watchCheck', 'Check now', '', 'primary')}${button('watchOff', 'Turn off')}</div>
       ${!keys.uspto ? '<p class="notice">No USPTO key saved, so patent applications are skipped. Add one in Research &gt; US patents.</p>' : ''}${!keys.tsdr ? '<p class="notice">No TSDR key saved, so trademarks are skipped. Add one in Research &gt; Trademarks.</p>' : ''}`
    : `<form id="watchForm" class="offsite">
       <label class="check"><input type="checkbox" name="agreed" required> I agree: once a day, send the application and serial numbers of my open US rights, with my own USPTO keys, to the USPTO, as described above.</label>
       <div class="row"><button class="primary" ${noKey ? 'disabled' : ''}>Turn on the daily check</button></div>
       ${noKey ? '<p class="notice">First save your free USPTO key (patents) or TSDR key (trademarks) in Research. Both are free from the USPTO.</p>' : ''}
      </form>`;
  if (!state.enabled) return head + `<section class="card">${explainer(state, {h})}${switchForm}</section>`;
  const list = newsList(state.news || [], rows, {button, h});
  return `${statusLine(state, rows, {h})}
   ${state.warning ? `<p class="notice"><b>The check runs when TaskForge starts, but not yet while it is closed.</b> ${h(state.warning)}.</p>` : ''}
   ${list || '<p class="quiet">Nothing new since the last check.</p>'}
   <details class="watchsettings"><summary>Settings, what is sent, and the check log</summary>
    <div class="row watchon"><span class="pill ok">On since ${h(when(state.agreedAt))}</span>${button('watchOff', 'Turn off')}</div>
    ${!keys.uspto ? '<p class="notice">No USPTO key saved, so patent applications are skipped. Add one in Research &gt; US patents.</p>' : ''}${!keys.tsdr ? '<p class="notice">No TSDR key saved, so trademarks are skipped. Add one in Research &gt; Trademarks.</p>' : ''}
    ${explainer(state, {h})}<h3>Check log</h3>${log(state.log || [], {h})}</details>`;
}

// Without a key: a link to the official record and a dated "I checked
// this today" note, so a hand check is on file too.
export const handCheckTag = 'uspto-hand-check';
export function officialLink(r) {
  if (!r || !['patent', 'trademark'].includes(r.kind)) return '';
  if (r.jurisdiction && !/^(us|usa|united states)$/i.test(String(r.jurisdiction).trim())) return '';
  const n = String(r.application || '').replace(/\D/g, '');
  if (!/^\d{8}$/.test(n)) return '';
  return r.kind === 'patent' ? 'https://patentcenter.uspto.gov/applications/' + n
    : 'https://tsdr.uspto.gov/#caseNumber=' + n + '&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch';
}
export function usptoCard(r, notes, {button, h}) {
  const url = officialLink(r);
  if (!url) return '';
  const checks = notes.filter(n => String(n.tags || '').includes(handCheckTag)).map(n => String(n.created || '').slice(0, 10)).sort().reverse();
  return `<div class="card"><b>At the USPTO</b><p>${r.kind === 'patent' ? 'Patent Center shows the file history. For an unpublished application you may need to sign in there.' : 'TSDR shows the status and every document.'} No key needed: TaskForge only opens the page in your browser.</p>
   <div class="row"><a class="button" href="${h(url)}" target="_blank" rel="noopener noreferrer">Open at the USPTO</a>${button('handCheck', 'I checked this today', r.id)}</div>
   <p><small>${checks.length ? 'Last checked by hand: ' + h(checks[0]) + (checks.length > 1 ? ' · ' + checks.length + ' checks on file' : '') : 'No hand check on file yet.'}</small></p></div>`;
}
