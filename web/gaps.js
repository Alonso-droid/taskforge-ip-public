// Docket gaps: live matters and rights with no open deadline, and office
// events with no response date. A missed deadline usually starts as a date
// nobody entered, so this looks for what is absent rather than what is late.
// Pure function: safe to import from Node tests and the browser.
import {active,docket,related} from './views.js';

// Office statuses that mean nothing is left to docket.
const ended = /abandon|expired|lapsed|withdrawn|revoked|cancel|dead|inactive|surrender|invalid/i;
// Tag that says "no deadline needed here", set from the gaps page.
export const noDeadlineTag = 'no-deadline';
export const waived = r => new RegExp(`(^|[\\s,;])${noDeadlineTag}([\\s,;]|$)`, 'i').test(r.tags || '');
const us = r => !r.jurisdiction || /^(us|usa|united states)$/i.test(r.jurisdiction.trim());

export function docketGaps(rows, {today = new Date().toISOString().slice(0, 10), eventDays = 180} = {}) {
  const live = rows.filter(active);
  const deadlines = live.filter(r => r.kind === 'deadline');
  const open = deadlines.filter(docket);
  const linked = (r, list) => list.some(d => related(d, r));
  const rights = live.filter(r => r.kind === 'patent' || r.kind === 'trademark');
  const out = [];
  for (const r of rights) {
    if (waived(r) || ended.test(r.status || '') || linked(r, open)) continue;
    const matter = live.find(m => m.kind === 'matter' && related(m, r));
    if (r.kind === 'patent') {
      const granted = Boolean(r.grantNumber || r.granted);
      out.push(granted
        ? {record: r, matter, reason: 'Granted patent with no open maintenance or annuity date', form: us(r) ? 'pMaintenance' : ''}
        : {record: r, matter, reason: 'Pending patent application with no open deadline', form: ''});
    } else {
      const registered = Boolean(r.registration || r.registered);
      out.push(registered
        ? {record: r, matter, reason: 'Registered mark with no open maintenance or renewal date', form: us(r) ? 'tmMaintain' : ''}
        : {record: r, matter, reason: 'Pending trademark application with no open deadline', form: ''});
    }
  }
  // An active matter counts as covered when it, or any right linked to it, has an open deadline.
  for (const m of live.filter(r => r.kind === 'matter' && r.status !== 'Closed' && r.status !== 'On hold')) {
    if (waived(m) || linked(m, open)) continue;
    const mine = rights.filter(r => related(m, r));
    if (mine.some(r => linked(r, open))) continue;
    if (mine.some(r => out.some(g => g.record === r))) continue; // already listed under its right
    out.push({record: m, matter: m, reason: 'Active matter with no open deadline', form: ''});
  }
  // A recent office event is answered by any deadline linked to it, or by a
  // deadline on the same right whose trigger date is on or after the event.
  const since = new Date(Date.parse(today + 'T00:00:00Z') - eventDays * 86400000).toISOString().slice(0, 10);
  for (const e of live.filter(r => r.kind === 'event' && r.eventDate && r.eventDate >= since && r.eventDate <= today)) {
    if (waived(e) || linked(e, deadlines)) continue;
    const right = rights.find(r => related(e, r));
    if (right && deadlines.some(d => related(d, right) && (d.triggerDate || '') >= e.eventDate)) continue;
    const matter = right && live.find(m => m.kind === 'matter' && related(m, right));
    out.push({record: e, matter, right, reason: `Office event on ${e.eventDate} with no response date`, form: ''});
  }
  const order = {event: 0, patent: 1, trademark: 1, matter: 2};
  return out.sort((a, b) => order[a.record.kind] - order[b.record.kind] || a.record.title.localeCompare(b.record.title));
}

const kindName = {patent: 'Patent', trademark: 'Trademark', matter: 'Matter', event: 'Office event'};

export function gapsPage(list, {button, link, h}) {
  const intro = '<p>Open patents, trademarks and active matters with no open deadline, and office events from the last six months with no response date. A missed deadline usually starts as a date nobody entered. Add the date, or mark the record <b>No deadline needed</b> if nothing is due (you can undo that by removing the <code>' + noDeadlineTag + '</code> tag).</p>';
  if (!list.length) return intro + '<div class="card empty">Every open right and active matter has an open deadline.</div>';
  return intro + `<div class="scroll"><table class="gaps"><thead><tr><th>Record</th><th>What is missing</th><th>Matter</th><th>Action</th></tr></thead><tbody>${list.map(g => {
    const target = g.right || g.record;
    const actions = [
      g.form ? button('gapForm', 'Fill in the form', g.form + '|' + (g.matter?.id || ''), 'primary') : '',
      button('gapDeadline', 'Add deadline', target.id, g.form ? '' : 'primary'),
      button('gapWaive', 'No deadline needed', g.record.id)
    ].join('');
    return `<tr><td>${link(g.record)}<br><small>${h(kindName[g.record.kind])}${g.record.status ? ' · ' + h(g.record.status) : ''}</small></td><td>${h(g.reason)}</td><td>${g.matter && g.matter !== g.record ? link(g.matter) : '—'}</td><td class="actions">${actions}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
