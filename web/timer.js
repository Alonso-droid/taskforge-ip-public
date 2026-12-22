// Time and billing screens: the timer dock, the Time page, invoices and dialogs.
// HTML only. web/app.js wires the actions to POST /api/time.
import {escapeHtml as h} from './views.js';
import {agedBalances, paymentMethods, activities, increments, steps, entries, invoices, entryData, running, worked, clockParts, hms, signed, matterLabel, money, centsText, hoursText, billedHours, rateFor, filterEntries, logRows, invoiceLines, normalizeInvoice, clientsOfMatter, billableClients, mattersFor, billableEntries, parseMoney} from './time.js';

const clockTag = (data, cls = '') => {
  const {base, since} = clockParts(data);
  const now = since ? base + Math.floor((Date.now() - since) / 1000) : base;
  return `<b class="clock ${cls}" data-clock data-base="${base}" data-since="${since}">${hms(now)}</b>`;
};
const matters = rows => rows.filter(r => r.kind === 'matter' && !r.deleted).sort((a, b) => matterLabel(a).localeCompare(matterLabel(b)));
const matterOptions = (rows, current, {options}, none = 'No matter (assign later)') =>
  options([['', none], ...matters(rows).map(m => [m.id, matterLabel(m)])], current || '');
const activityList = () => `<datalist id="activityList">${activities.map(a => `<option value="${h(a)}"></option>`).join('')}</datalist>`;
const short = text => text.length > 28 ? text.slice(0, 27) + '…' : text;

// Adjust controls for one entry: quick steps, a custom amount and a reason.
export function adjustControls(id, {button}) {
  return `<div class="adjust" role="group" aria-label="Adjust time">
  ${steps.map(s => button('tAdj', signed(s), id + '|' + s, s < 0 ? 'minus' : 'plus')).join('')}</div>
  <div class="row adjust-more"><input data-custom-for="${h(id)}" placeholder="Other: 2m, 1:15, 45s" aria-label="Other amount" size="12">
  ${button('tAdjCustom', '− Subtract', id + '|-1')}${button('tAdjCustom', '＋ Add', id + '|1')}
  <input data-reason-for="${h(id)}" class="grow" placeholder="Reason (optional), e.g. call from another client" aria-label="Reason" maxlength="500"></div>`;
}

function startForm(rows, ui, id, matter = '') {
  return `<form id="${id}" class="row start-form"><select name="matter" aria-label="Matter">${matterOptions(rows, matter, ui)}</select>
  <input name="activity" list="activityList" placeholder="What are you working on?" aria-label="Activity" maxlength="200" class="grow">
  <button type="submit" class="primary">▶ Start timer</button></form>`;
}

// The timer lives in the top bar on every page. The bar shows the running
// timer; the side panel adds the adjust controls, moving time, a new timer
// and recent timers.
export function dockHtml(rows, expanded, ui) {
  const {button} = ui;
  const byId = new Map(rows.map(r => [r.id, r]));
  const list = entries(rows);
  const live = list.find(e => running(e.data));
  const current = live || list.find(e => !e.data.invoice);
  const label = e => matterLabel(byId.get(e.data.matter));
  const toggle = `<button type="button" data-act="tDock" data-id="" class="dock-toggle ${expanded ? 'on' : ''}" aria-expanded="${expanded}" aria-controls="timerPanel" title="${expanded ? 'Close the timer panel' : 'Open the timer panel'}">${expanded ? 'Close ✕' : 'Timers ›'}</button>`;
  const bar = current
    ? `<span class="dot ${live ? 'live' : ''}" aria-hidden="true"></span>${clockTag(current.data)}<span class="dock-what" title="${h(label(current) + ' · ' + (current.data.activity || ''))}">${h(short(current.data.matter ? (byId.get(current.data.matter)?.number || label(current)) : 'No matter'))}${current.data.activity ? ' · ' + h(short(current.data.activity)) : ''}</span>` +
      (live ? button('tPause', '❚❚', current.r.id, 'icon-btn pause') : button('tStart', '▶', current.r.id, 'icon-btn play')) + toggle
    : `<span class="dot" aria-hidden="true"></span><span class="dock-what">No timer running</span>` + toggle;
  if (!expanded) return {bar, panel: ''};
  const others = list.filter(e => e !== current && !e.data.invoice).slice(0, 6);
  const panel = `<div class="row spread panel-head"><h2>Timers</h2>${button('tDock', '✕', '', 'icon-btn closer')}</div>
  ${current ? `<section class="dock-current ${live ? 'live' : ''}"><small>${h(label(current))} · ${h(current.data.date)}${current.data.billable ? '' : ' · non-billable'}</small>
   <div class="dock-big">${clockTag(current.data, 'big')}<span class="state">${live ? 'Running' : 'Paused'}</span></div>
   ${current.data.invoice ? '<p class="note">On an invoice. Discard or void the invoice to change this time.</p>' : `
   <label class="rename">What are you working on?<input data-rename="${h(current.r.id)}" list="activityList" value="${h(current.data.activity)}" placeholder="e.g. Prior art search" maxlength="200"></label>
   <div class="row">${live ? button('tPause', '❚❚ Pause', current.r.id, 'primary') : button('tStart', '▶ Resume', current.r.id, 'primary')}${button('tEdit', 'Edit details', current.r.id)}${button('tLog', 'Sessions', current.r.id, 'link')}</div>
   <h3>Add or subtract time</h3>${adjustControls(current.r.id, ui)}
   <div class="row">${button('tMove', '⇄ Move time to another matter…', current.r.id)}</div>`}</section>` : '<p>No timers yet. Start one below or from a matter.</p>'}
  <h3>Start a new timer</h3>${startForm(rows, ui, 'dockStart')}
  <p class="muted"><small>Starting a timer pauses the one that is running.</small></p>
  ${others.length ? '<h3>Recent timers</h3>' + others.map(e => `<div class="dock-item"><div class="grow"><b>${h(short(e.data.activity || 'Time entry'))}</b><small>${h(short(label(e)))} · ${h(e.data.date)}</small></div>${clockTag(e.data)}${button('tStart', '▶', e.r.id, 'icon-btn')}</div>`).join('') : ''}
  <div class="row spread dock-foot">${button('tManual', '＋ Add time manually', '')}${button('go', 'Time log ›', 'Time', 'link')}</div>${activityList()}`;
  return {bar, panel};
}

// Time page: start, current entries with full controls, and the log with exports.
export function timePage(rows, filters, ui, billing, zone) {
  const {button, options} = ui;
  const byId = new Map(rows.map(r => [r.id, r]));
  const all = entries(rows);
  const open = all.filter(e => !e.data.invoice).slice(0, 6);
  const clientMatters = filters.client ? new Set(mattersFor(rows, filters.client).map(m => m.id)) : null;
  const list = filterEntries(all, filters).filter(e => !clientMatters || clientMatters.has(e.data.matter));
  const log = logRows(list, rows, billing, zone);
  const totals = log.reduce((t, e) => ({seconds: t.seconds + e.seconds, hours: t.hours + e.hours, cents: t.cents + e.amountCents}), {seconds: 0, hours: 0, cents: 0});
  const chosen = filters.matter && filters.matter !== 'none' ? byId.get(filters.matter) : null;
  const billable = list.filter(e => e.data.billable && !e.data.invoice && !running(e.data));
  const card = ({r, data}) => {
    const live = running(data);
    return `<section class="card timer-card ${live ? 'live' : ''}"><div class="row spread"><div><div class="eyebrow">${h(matterLabel(byId.get(data.matter)))} · ${h(data.date)}${data.billable ? '' : ' · non-billable'}</div>
    <h2>${h(data.activity || 'Time entry')}</h2>${data.narrative ? `<p>${h(data.narrative)}</p>` : ''}</div>
    <div class="timer-side">${clockTag(data, 'big')}<small>bills ${hoursText(data.billable ? billedHours(worked(data), Number(billing.increment)) : 0)} h</small></div></div>
    <div class="row">${live ? button('tPause', '❚❚ Pause', r.id, 'primary') : button('tStart', '▶ Resume', r.id, 'primary')}${button('tMove', 'Move time…', r.id)}${button('tEdit', 'Edit', r.id)}${button('tLog', 'Sessions & changes', r.id, 'link')}</div>
    <details><summary>Add or subtract time</summary>${adjustControls(r.id, ui)}</details></section>`;
  };
  const filter = (key, caption, items) => `<label>${caption}<select data-tfilter="${key}">${options(items, filters[key] || '')}</select></label>`;
  const head = `<section class="card"><h2>Start a timer</h2><p><small>One timer runs at a time: starting another pauses the first, so time is never counted twice. Every start, pause and change is kept with its date, time and reason.</small></p>${startForm(rows, ui, 'pageStart', chosen?.id)}
  <div class="row">${button('tManual', '＋ Add time manually', chosen?.id || '')}<small>For a call or task you already finished.</small></div>${activityList()}</section>`;
  const current = open.length ? `<h2>Recent unbilled time</h2><div class="timer-grid">${open.map(card).join('')}</div>` : '';
  const table = log.length ? `<div class="scroll"><table class="time-log"><thead><tr><th>Date</th><th>Matter</th><th>Activity</th><th>Worked</th><th>Bills</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>${log.map(e => `<tr>
   <td>${h(e.date)}</td><td>${h(e.matter)}</td><td>${h(e.activity)}${e.narrative ? '<br><small>' + h(e.narrative.slice(0, 140)) + '</small>' : ''}</td>
   <td>${e.running ? '<b>running</b> ' : ''}${hms(e.seconds)}${e.adjustments.length ? '<br><small>' + e.adjustments.length + ' change(s)</small>' : ''}</td>
   <td>${e.billable ? hoursText(e.hours) + ' h' : '—'}</td><td>${e.billable && e.amountCents ? h(money(e.amountCents, billing.currency)) : '—'}</td>
   <td>${e.invoice ? 'Invoice ' + h(e.invoice) : e.billable ? 'Unbilled' : 'Non-billable'}</td><td>${button('tLog', 'Details', e.id, 'link')}</td></tr>`).join('')}</tbody>
   <tfoot><tr><th colspan="3">Total · ${log.length} entries</th><th>${hms(totals.seconds)}</th><th>${hoursText(totals.hours)} h</th><th>${h(money(totals.cents, billing.currency))}</th><th colspan="2"></th></tr></tfoot></table></div>` : '<div class="card empty">No time in this view yet.</div>';
  return head + current + `<h2>Time log</h2>
  <div class="row filters">${filter('client', 'Client', [['', 'All clients'], ...billableClients(rows).map(c => [c.id, c.title]), ['none', 'No client']])}${filter('matter', 'Matter', [['', 'All matters'], ['none', 'No matter'], ...matters(rows).map(m => [m.id, matterLabel(m)])])}
  <label>From<input type="date" data-tfilter="from" value="${h(filters.from || '')}"></label><label>To<input type="date" data-tfilter="to" value="${h(filters.to || '')}"></label>
  ${filter('state', 'Status', [['', 'Any status'], ['unbilled', 'Unbilled'], ['billed', 'On an invoice'], ['nonbillable', 'Non-billable']])}${button('tReset', 'Reset')}</div>
  ${log.length ? `<div class="row exports"><span>Export this view:</span>${button('tExport', 'Word report', 'docx')}${button('tExport', 'Excel', 'xlsx')}${button('tExport', 'CSV summary', 'csv')}${button('tExport', 'CSV every session', 'csvDetail')}${button('tExport', 'Print or PDF', 'print')}</div>` : ''}
  ${chosen && billable.length ? `<div class="row">${button('tInvoice', 'Draft an invoice from ' + billable.length + ' unbilled entr' + (billable.length === 1 ? 'y' : 'ies'), 'matter:' + chosen.id, 'primary')}</div>` : ''}
  ${table}`;
}

const statusClass = status => status === 'Draft' ? 'draft' : status === 'Issued' ? 'issued' : status === 'Paid' ? 'paid' : 'void';
const clientName = (rows, id) => id === 'none' ? 'Matters with no client' : rows.find(r => r.id === id)?.title || 'Unknown client';

// Unbilled time and amounts per matter, grouped by client.
export function readyToBill(rows, billing) {
  const groups = new Map();
  const increment = Number(billing.increment);
  for (const m of rows.filter(r => r.kind === 'matter' && !r.deleted)) {
    const list = billableEntries(rows, [m.id]);
    if (!list.length) continue;
    const seconds = list.reduce((t, e) => t + worked(e.data), 0);
    const cents = list.reduce((t, e) => t + (rateFor(e.data, billing) ? Math.round(billedHours(worked(e.data), increment) * rateFor(e.data, billing)) : 0), 0);
    const noRate = list.some(e => !rateFor(e.data, billing));
    for (const c of clientsOfMatter(m).length ? clientsOfMatter(m).slice(0, 1) : ['none']) {
      if (!groups.has(c)) groups.set(c, []);
      groups.get(c).push({matter: m, count: list.length, seconds, cents, noRate});
    }
  }
  return [...groups].map(([client, items]) => ({client, items})).sort((a, b) => clientName(rows, a.client).localeCompare(clientName(rows, b.client)));
}

export function invoicesPage(rows, ui, billing, profile, filters = {}, today = '') {
  const {button, options} = ui;
  const all = invoices(rows).filter(i => !i.r.deleted).map(i => ({...i, data: normalizeInvoice(i.data)}));
  const list = all.filter(({data}) => (!filters.client || (filters.client === 'none' ? !data.clientId && !data.client : data.clientId === filters.client)) && (!filters.status || data.status === filters.status));
  const ready = readyToBill(rows, billing);
  const clients = billableClients(rows);
  const outstanding = all.filter(i => i.data.status === 'Issued').reduce((t, i) => t + i.data.balanceCents, 0);
  const aged = today ? agedBalances(all.map(i => i.data), today) : [];
  const drafts = all.filter(i => i.data.status === 'Draft').length;
  return `<div class="row spread"><p class="lede">One invoice goes to one client and can cover several of their matters.</p>${button('tInvoice', '＋ New invoice', '', 'primary')}</div>
  <div class="stat-row"><div class="stat"><small>Ready to bill</small><b>${ready.reduce((t, g) => t + g.items.length, 0)} matter(s)</b></div><div class="stat"><small>Drafts</small><b>${drafts}</b></div><div class="stat"><small>Owed on issued invoices</small><b>${h(money(outstanding, billing.currency))}</b></div></div>
  ${aged.length ? `<h2>Owed by client</h2><div class="scroll"><table class="aged"><thead><tr><th>Client</th><th>Not yet due</th><th>1–30 days late</th><th>31–60 days late</th><th>Over 60 days late</th><th>Total owed</th></tr></thead><tbody>${aged.map(a => `<tr><td>${h(a.client)}</td>${[a.current, a.d30, a.d60, a.d90].map((c, i) => `<td>${c ? (i ? '<b>' : '') + h(money(c, a.currency)) + (i ? '</b>' : '') : '—'}</td>`).join('')}<td><b>${h(money(a.total, a.currency))}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
  <h2>Ready to bill</h2>
  ${ready.length ? ready.map(g => `<section class="card bill-group"><div class="row spread"><h3>${h(clientName(rows, g.client))}</h3>${g.client !== 'none' && g.items.length > 1 ? button('tInvoice', 'Bill all ' + g.items.length + ' matters together', 'client:' + g.client, 'primary') : ''}</div>
   <table><thead><tr><th>Matter</th><th>Entries</th><th>Time</th><th>Approx. fees</th><th></th></tr></thead><tbody>${g.items.map(i => `<tr><td>${h(matterLabel(i.matter))}</td><td>${i.count}</td><td>${hms(i.seconds)}</td><td>${h(money(i.cents, billing.currency))}${i.noRate ? ' <span class="badge warn">needs a rate</span>' : ''}</td><td>${button('tInvoice', 'Draft invoice', 'matter:' + i.matter.id)}</td></tr>`).join('')}</tbody></table></section>`).join('')
    : '<div class="card empty">No unbilled time. Time you track on a matter appears here, grouped by client. You can still create an invoice for costs or a flat fee with ＋ New invoice.</div>'}
  <div class="row spread"><h2>Invoices · ${list.length}${list.length !== all.length ? ' of ' + all.length : ''}</h2>
  <div class="row filters"><label>Client<select data-ifilter="client">${options([['', 'All clients'], ...clients.map(c => [c.id, c.title]), ['none', 'No client']], filters.client || '')}</select></label>
  <label>Status<select data-ifilter="status">${options([['', 'Any status'], ['Draft', 'Draft'], ['Issued', 'Issued'], ['Paid', 'Paid'], ['Void', 'Void']], filters.status || '')}</select></label></div></div>
  ${list.length ? `<div class="scroll"><table class="invoice-list"><thead><tr><th>Number</th><th>Client</th><th>Matters</th><th>Date</th><th>Due</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${list.map(({r, data}) => `<tr>
   <td>${button('tInvOpen', data.number, r.id, 'link')}</td><td>${h(data.client || '—')}</td><td>${data.matters.map(m => h(m.label)).join('<br>')}</td><td>${h(data.issued)}</td><td>${h(data.due || '')}</td>
   <td><b>${h(money(data.totalCents, data.currency))}</b>${data.expenses.length ? '<br><small>incl. ' + h(money(data.expensesCents, data.currency)) + ' costs</small>' : ''}${data.paidCents && data.status === 'Issued' ? '<br><small>' + h(money(data.balanceCents, data.currency)) + ' still owed</small>' : ''}</td>
   <td><span class="status ${statusClass(data.status)}">${h(data.status)}</span></td><td class="nowrap">${button('tInvOpen', 'Open', r.id)}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="card empty">No invoices match.</div>'}
  <details class="card settings-card" ${billing.rateCents ? '' : 'open'}><summary><b>Billing settings</b> · ${billing.rateCents ? h(money(billing.rateCents, billing.currency)) + ' per hour, ' + h(increments.find(([v]) => v === billing.increment)?.[1] || '') : 'set your hourly rate first'}</summary>
  <form id="billingForm" class="grid">
  <label>Default hourly rate<input name="rate" value="${h(billing.rate)}" placeholder="350.00" inputmode="decimal"></label>
  <label>Billing increment<select name="increment">${options(increments, billing.increment)}</select></label>
  <label>Currency<select name="currency">${options(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'JPY', 'CHF'].map(c => [c, c]), billing.currency)}</select></label>
  <label>Payment due (days)<input name="terms" value="${h(billing.terms)}" inputmode="numeric"></label>
  <label class="full">Note printed on every invoice<textarea name="note" maxlength="2000" placeholder="Payment instructions, trust account notice, or the statement your state requires">${h(billing.note)}</textarea></label>
  <div class="actions full"><button type="submit" class="primary">Save billing settings</button></div></form>
  <form id="matterRateForm" class="row"><label class="grow">Rate for one matter<select name="matter">${options([['', 'Choose a matter'], ...matters(rows).map(m => [m.id, matterLabel(m) + (billing.matterRates[m.id] ? ' · ' + centsText(billing.matterRates[m.id]) : '')])], '')}</select></label>
  <label>Hourly rate<input name="matterRate" placeholder="blank = default" inputmode="decimal"></label><button type="submit">Save matter rate</button></form>
  <p><small>Rates apply in this order: a rate on the time entry, then the matter's rate, then the default. Firm name and address on invoices come from ${button('go', 'Firm settings', 'Settings', 'link')}.${profile.firm ? '' : ' None saved yet.'}</small></p></details>`;
}

// New invoice dialog. `draft` is the dialog state kept in app.js:
// {client, matters:[], from, to, skip:[entry ids left out], expenses:[{date,description,amount,matter}], rate, issued, note}
export function invoiceDialog(draft, rows, ui, billing) {
  const {button, options} = ui;
  const clients = billableClients(rows);
  const noClient = mattersFor(rows, 'none');
  const clientChoices = [['', 'Choose the client…'], ...clients.map(c => [c.id, c.title]), ...(noClient.length ? [['none', 'Matters with no client linked']] : [])];
  const head = `<div class="grid"><label>Bill to<select data-inv="client">${options(clientChoices, draft.client || '')}</select></label>
  <label>Invoice date<input type="date" data-inv="issued" value="${h(draft.issued)}"></label></div>`;
  if (!draft.client) return `<form id="invoiceForm">${head}<p>${clients.length ? 'Choose who the invoice goes to. Their matters and unbilled time appear next.' : 'No matter has a client linked yet. Link a client on the matter (Matters › Matter details › Edit › Link record › Client), or choose "Matters with no client linked".'}</p><div class="actions">${button('close', 'Cancel')}</div></form>`;
  const options2 = mattersFor(rows, draft.client);
  const chosen = draft.matters.filter(id => options2.some(m => m.id === id));
  const unbilled = id => billableEntries(rows, [id]);
  const fallback = parseMoney(draft.rate) || 0;
  const list = billableEntries(rows, chosen, draft);
  const lines = invoiceLines(list, billing, Date.now(), fallback);
  const included = lines.filter(l => !draft.skip.includes(l.entry));
  const missingRate = included.some(l => !l.rateCents);
  const runningHere = entries(rows).filter(e => chosen.includes(e.data.matter) && running(e.data)).length;
  const fees = included.reduce((t, l) => t + l.amountCents, 0);
  const costs = draft.expenses.reduce((t, e) => t + (parseMoney(e.amount) || 0), 0);
  const label = id => matterLabel(rows.find(r => r.id === id));
  return `<form id="invoiceForm">${head}
  <h3>Matters</h3><div class="check-list">${options2.map(m => `<label class="check"><input type="checkbox" data-inv-matter="${h(m.id)}" ${chosen.includes(m.id) ? 'checked' : ''}> ${h(matterLabel(m))} <small>${unbilled(m.id).length ? unbilled(m.id).length + ' unbilled entr' + (unbilled(m.id).length === 1 ? 'y' : 'ies') + ', ' + hms(unbilled(m.id).reduce((t, e) => t + worked(e.data), 0)) : 'no unbilled time'}</small></label>`).join('') || '<p>No active matters for this client.</p>'}</div>
  ${chosen.length ? `<div class="grid"><label>Time from<input type="date" data-inv="from" value="${h(draft.from)}"></label><label>Time to<input type="date" data-inv="to" value="${h(draft.to)}"></label></div>
  <h3>Time · ${included.length} of ${lines.length}</h3>${runningHere ? '<p class="note">A running timer on these matters is left out. Pause it to include it.</p>' : ''}
  ${lines.length ? `<div class="scroll"><table><thead><tr><th></th><th>Date</th><th>Matter</th><th>Activity</th><th>Worked</th><th>Bills</th><th>Rate</th><th>Amount</th></tr></thead><tbody>
  ${lines.map(l => `<tr class="${draft.skip.includes(l.entry) ? 'skipped' : ''}"><td><input type="checkbox" data-inv-entry="${h(l.entry)}" ${draft.skip.includes(l.entry) ? '' : 'checked'} aria-label="Include"></td><td>${h(l.date)}</td><td>${h(label(l.matter))}</td><td>${h(l.activity)}${l.narrative ? '<br><small>' + h(l.narrative.slice(0, 120)) + '</small>' : ''}</td><td>${hms(l.seconds)}</td><td>${hoursText(l.hours)} h</td>
  <td>${l.rateCents ? h(money(l.rateCents, billing.currency)) : '<span class="badge warn">No rate</span>'}</td><td>${h(money(l.amountCents, billing.currency))}</td></tr>`).join('')}</tbody></table></div>` : '<p>No unbilled time in these matters and dates. You can still bill costs below.</p>'}
  ${missingRate || draft.rate ? `<label>Hourly rate for time without one<input data-inv="rate" value="${h(draft.rate)}" placeholder="350.00" inputmode="decimal"></label>` : ''}
  <div class="row spread"><h3>Costs and disbursements</h3>${button('tInvCost', '＋ Add a cost', '')}</div>
  ${draft.expenses.map((e, i) => `<div class="cost-row"><input type="date" data-exp="${i}|date" value="${h(e.date)}" aria-label="Date"><input data-exp="${i}|description" value="${h(e.description)}" placeholder="e.g. USPTO filing fee" aria-label="Description" maxlength="300">
   <input data-exp="${i}|amount" value="${h(e.amount)}" placeholder="0.00" inputmode="decimal" aria-label="Amount">${chosen.length > 1 ? `<select data-exp="${i}|matter" aria-label="Matter">${options(chosen.map(id => [id, label(id)]), e.matter || chosen[0])}</select>` : ''}${button('tInvCostRemove', '✕', String(i), 'icon-btn')}</div>`).join('') || '<p><small>Office fees, courier, translation or other costs you paid for the client.</small></p>'}
  <label class="full">Note on this invoice<textarea data-inv="note" maxlength="2000">${h(draft.note)}</textarea></label>
  <div class="invoice-total" data-fees="${fees}"><span>Fees ${h(money(fees, billing.currency))}</span><span>Costs ${h(money(costs, billing.currency))}</span><b>Total ${h(money(fees + costs, billing.currency))}</b></div>` : '<p>Tick at least one matter.</p>'}
  <div class="actions">${button('close', 'Cancel')}<button type="submit" class="primary" ${chosen.length && (included.length || draft.expenses.length) && !missingRate ? '' : 'disabled'}>Create draft invoice</button></div>
  ${missingRate ? '<p class="warn">Some time has no hourly rate. Enter one above, or set rates in Billing settings.</p>' : ''}</form>`;
}

export function invoiceView(r, data, ui, paper) {
  const {button} = ui;
  const inv = normalizeInvoice(data);
  return `<p><span class="status ${statusClass(inv.status)}">${h(inv.status)}${r.deleted ? ' · discarded' : ''}</span> · ${h(inv.client || 'No client')} · ${inv.matters.map(m => h(m.label)).join('; ')}</p>
 <div class="row">${button('tInvExport', 'Word', r.id + '|docx')}${button('tInvExport', 'Excel', r.id + '|xlsx')}${button('tInvExport', 'CSV', r.id + '|csv')}${button('tInvExport', 'Print or PDF', r.id + '|print')}
 ${r.deleted ? '' : inv.status === 'Draft' ? button('tInvStatus', 'Mark issued', r.id + '|Issued', 'primary') + button('tInvStatus', 'Discard draft', r.id + '|Discard', 'warn') : inv.status === 'Issued' && !inv.payments.length ? button('tInvStatus', 'Void', r.id + '|Void', 'warn') : ''}${button('tHistory', 'Version history', r.id, 'link')}</div>
 ${inv.status === 'Draft' ? '<p><small>To change lines, discard this draft (its time becomes unbilled again) and create a new one.</small></p>' : ''}${paymentsHtml(r, inv, ui)}${paper}`;
}

// Payments received, the balance, and the form to record another.
function paymentsHtml(r, inv, {button, options}) {
  if (r.deleted || !['Issued', 'Paid'].includes(inv.status)) return '';
  const c = inv.currency;
  return `<section class="payments"><h3>Payments · ${h(money(inv.paidCents, c))} received · ${h(money(inv.balanceCents, c))} owed</h3>
  ${inv.payments.length ? `<table><tbody>${inv.payments.map(p => `<tr><td>${h(p.date)}</td><td>${h(p.method)}${p.reference ? ' · ' + h(p.reference) : ''}</td><td>${h(money(p.amountCents, c))}</td><td>${button('tPayRemove', 'Remove', r.id + '|' + p.id, 'link')}</td></tr>`).join('')}</tbody></table>` : '<p><small>No payments recorded yet.</small></p>'}
  ${inv.balanceCents > 0 ? `<form id="paymentForm" data-invoice="${h(r.id)}" class="row">
   <label>Received<input type="date" name="date" required value="${h(new Date().toISOString().slice(0, 10))}"></label>
   <label>Amount<input name="amount" required inputmode="decimal" value="${h(centsText(inv.balanceCents))}"></label>
   <label>How<select name="method">${options(paymentMethods.map(m => [m, m]), 'Check')}</select></label>
   <label class="grow">Reference<input name="reference" maxlength="200" placeholder="Check number, transfer ID"></label>
   <button class="primary">Record payment</button></form>` : '<p><small>Paid in full.</small></p>'}</section>`;
}

export function moveDialog(entry, rows, ui) {
  const {button, options} = ui;
  const data = entryData(entry);
  const targets = entries(rows).filter(e => e.r.id !== entry.id && !e.data.invoice);
  const byId = new Map(rows.map(r => [r.id, r]));
  return `<form id="moveForm"><p>Take time off <b>${h(data.activity || 'this entry')}</b> (${h(matterLabel(byId.get(data.matter)))}, now ${hms(worked(data))}) and put it on another matter. Both entries keep a note of the move.</p>
  <div class="grid"><label>How much<input name="amount" required placeholder="15m, 0:15, 1h 5m, 45s" autofocus></label>
  <div class="row quick">${[['30s', 30], ['6m', 360], ['15m', 900], ['30m', 1800]].map(([t, s]) => `<button type="button" data-act="tFill" data-id="${s}">${t}</button>`).join('')}</div>
  <label>Move to<select name="toMatter">${matterOptions(rows, '', ui, 'No matter (assign later)')}</select></label>
  <label>Or add to an existing entry<select name="toEntry">${options([['', 'New entry on the matter at left'], ...targets.map(e => [e.r.id, (e.data.activity || 'Time entry') + ' · ' + matterLabel(byId.get(e.data.matter)) + ' · ' + e.data.date])], '')}</select></label>
  <label>Activity for the new entry<input name="activity" list="activityList" value="Client call" maxlength="200"></label>
  <label class="full">Reason<input name="reason" maxlength="500" placeholder="e.g. Call from Beta Co. 2:10 to 2:25 pm"></label></div>${activityList()}
  <div class="actions">${button('close', 'Cancel')}<button type="submit" class="primary">Move time</button></div></form>`;
}

export function entryDialog(entry, rows, ui, billing) {
  const {button} = ui;
  const data = entryData(entry);
  const locked = Boolean(data.invoice);
  return `<form id="entryForm">${locked ? '<p class="note">This time is on an invoice. Discard or void that invoice to change it.</p>' : ''}<div class="grid">
  <label>Matter<select name="matter" ${locked ? 'disabled' : ''}>${matterOptions(rows, data.matter, ui)}</select></label>
  <label>Date<input type="date" name="date" value="${h(data.date)}" required></label>
  <label class="full">Activity<input name="activity" list="activityList" value="${h(data.activity)}" maxlength="200"></label>
  <label class="full">Description for the invoice<textarea name="narrative" maxlength="4000" placeholder="What was done, in words the client will understand">${h(data.narrative)}</textarea></label>
  <label>Hourly rate for this entry<input name="rate" value="${h(centsText(data.rateCents))}" placeholder="${h(centsText(rateFor({}, billing, data.matter)) || 'default')}" inputmode="decimal"></label>
  <label class="check"><input type="checkbox" name="billable" ${data.billable ? 'checked' : ''}> Billable</label></div>${activityList()}
  <div class="actions">${locked || running(data) ? '' : button('tDiscard', 'Delete entry', entry.id, 'warn')}${button('close', 'Cancel')}${locked ? '' : '<button type="submit" class="primary">Save entry</button>'}</div></form>`;
}

export function manualDialog(rows, ui, matter, today) {
  const {button} = ui;
  return `<form id="manualForm"><p>Record time you already spent, such as a call or a meeting.</p><div class="grid">
  <label>Matter<select name="matter">${matterOptions(rows, matter, ui)}</select></label>
  <label>Date worked<input type="date" name="date" value="${h(today)}" required></label>
  <label>How long<input name="amount" required placeholder="0:25, 25m, 1h 10m"></label>
  <label>Activity<input name="activity" list="activityList" value="Client call" maxlength="200"></label>
  <label class="full">Description<textarea name="narrative" maxlength="4000"></textarea></label>
  <label class="full">Note on when it happened (optional)<input name="reason" maxlength="500" placeholder="e.g. 2:10 to 2:35 pm, phone"></label>
  <label class="check"><input type="checkbox" name="billable" checked> Billable</label></div>${activityList()}
  <div class="actions">${button('close', 'Cancel')}<button type="submit" class="primary">Add time</button></div></form>`;
}

// Sessions and changes for one entry: the record a client asks for.
export function entryLog(entry, rows, ui, billing, zone) {
  const {button} = ui;
  const [e] = logRows([{r: entry, data: entryData(entry)}], rows, billing, zone);
  return `<p>${h(e.matter)} · ${h(e.date)} · worked <b>${hms(e.seconds)}</b>${e.billable ? ' · bills ' + hoursText(e.hours) + ' h' : ' · non-billable'}${e.invoice ? ' · invoice ' + h(e.invoice) : ''}. Times shown in ${h(zone)}.</p>
  ${e.narrative ? `<p>${h(e.narrative)}</p>` : ''}
  <h3>Work sessions</h3>${e.sessions.length ? `<table><thead><tr><th>Day</th><th>Start</th><th>End</th><th>Length</th></tr></thead><tbody>${e.sessions.map(s => `<tr><td>${h(s.day)}</td><td>${h(s.from)}</td><td>${h(s.until)}</td><td>${hms(s.seconds)}</td></tr>`).join('')}</tbody></table>` : '<p>No timed sessions. This time was entered or moved.</p>'}
  <h3>Changes</h3>${e.adjustments.length ? `<table><thead><tr><th>When</th><th>Change</th><th>Reason</th></tr></thead><tbody>${e.adjustments.map(a => `<tr><td>${h(a.when)}</td><td>${h(signed(a.seconds))}</td><td>${h(a.reason)}${a.direction ? ' <small>(moved ' + a.direction + ' ' + h(a.other) + ')</small>' : ''}</td></tr>`).join('')}</tbody></table>` : '<p>No changes.</p>'}
  <div class="actions">${button('tExportOne', 'Word report', entry.id + '|docx')}${button('tExportOne', 'Print or PDF', entry.id + '|print')}${button('tHistory', 'Full version history', entry.id)}${button('close', 'Close')}</div>`;
}
