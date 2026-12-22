// Time and billing: pure helpers shared by the browser and the server.
//
// A time entry is a note tagged "time:entry" and an invoice is a note tagged
// "time:invoice". Their structured data is JSON in the note description, so
// schema 2 is unchanged and every change is a normal versioned write with a
// history snapshot. Money is kept in whole cents.
//
// Entry data:
//   {type:'time-entry', v:1, matter, activity, narrative, date, billable,
//    rateCents|null, segments:[{start,end|null}], adjustments:[{at,seconds,reason,to?,from?}],
//    invoice|null}
// Worked time = closed and running segments + adjustments.

export const entryTag = 'time:entry';
export const invoiceTag = 'time:invoice';
export const activities = ['Research', 'Drafting', 'Review', 'Client call', 'Meeting', 'Correspondence', 'Filing', 'Docketing', 'Strategy', 'Travel', 'Administrative'];
export const increments = [['0', 'Exact (no rounding)'], ['1', '1 minute'], ['6', '6 minutes (0.1 hour)'], ['10', '10 minutes'], ['15', '15 minutes (0.25 hour)']];
// Quick adjustment buttons, in seconds.
export const steps = [-360, -60, -30, -15, 15, 30, 60, 360];

const tagged = (r, tag) => r?.kind === 'note' && String(r.tags || '').split(/\s+/).includes(tag);
export const isEntry = r => tagged(r, entryTag);
export const isInvoice = r => tagged(r, invoiceTag);
export const isTime = r => isEntry(r) || isInvoice(r);

function parse(r, type) {
  try {
    const data = JSON.parse(r.description);
    return data && data.type === type ? data : null;
  } catch { return null; }
}
export const entryData = r => isEntry(r) ? parse(r, 'time-entry') : null;
export const invoiceData = r => isInvoice(r) ? parse(r, 'invoice') : null;

export function blankEntry({matter = null, activity = '', narrative = '', date, billable = true, rateCents = null} = {}) {
  return {type: 'time-entry', v: 1, matter, activity, narrative, date, billable, rateCents, segments: [], adjustments: [], invoice: null};
}

export const running = data => Boolean(data?.segments.length && data.segments.at(-1).end === null);

// Seconds worked, including a running segment up to `now` (ms) and adjustments.
export function worked(data, now = Date.now()) {
  if (!data) return 0;
  let ms = 0;
  for (const s of data.segments) ms += Math.max(0, (s.end ? Date.parse(s.end) : now) - Date.parse(s.start));
  const adjusted = data.adjustments.reduce((sum, a) => sum + a.seconds, 0);
  return Math.max(0, Math.floor(ms / 1000) + adjusted);
}
// Seconds excluding the running segment, and the running start (ms) if any.
export function clockParts(data) {
  if (!running(data)) return {base: worked(data), since: 0};
  const closed = {...data, segments: data.segments.slice(0, -1)};
  return {base: worked(closed), since: Date.parse(data.segments.at(-1).start)};
}

// Bill in whole increments, rounded up. 0 bills exact minutes to the second.
export function billedHours(seconds, increment = 6) {
  if (seconds <= 0) return 0;
  if (!increment) return seconds / 3600;
  const units = Math.ceil(seconds / (increment * 60));
  return units * increment / 60;
}
export function amountCents(seconds, rateCents, increment = 6) {
  if (!rateCents || seconds <= 0) return 0;
  if (!increment) return Math.round(seconds * rateCents / 3600);
  return Math.round(Math.ceil(seconds / (increment * 60)) * increment * rateCents / 60);
}

export function parseMoney(text) {
  const s = String(text ?? '').trim().replace(/[$,\s]/g, '');
  if (!s) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return NaN;
  const [whole, frac = ''] = s.split('.');
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2));
}
export function money(cents, currency = 'USD') {
  try { return new Intl.NumberFormat('en-US', {style: 'currency', currency}).format((cents || 0) / 100); }
  catch { return currency + ' ' + ((cents || 0) / 100).toFixed(2); }
}
export const centsText = cents => cents === null || cents === undefined ? '' : (cents / 100).toFixed(2);

export function hms(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
// Signed short form for adjustments: +30s, -6m, +1h 15m.
export function signed(seconds) {
  const sign = seconds < 0 ? '−' : '+';
  let s = Math.abs(seconds);
  const parts = [];
  if (s >= 3600) { parts.push(Math.floor(s / 3600) + 'h'); s %= 3600; }
  if (s >= 60) { parts.push(Math.floor(s / 60) + 'm'); s %= 60; }
  if (s || !parts.length) parts.push(s + 's');
  return sign + parts.join(' ');
}
// Words rather than a leading sign, so spreadsheets never read it as a formula.
export const changeWords = seconds => (seconds < 0 ? 'removed ' : 'added ') + signed(seconds).slice(1);
export const hoursText = hours => (Math.round(hours * 100) / 100).toFixed(2);

// Accept "1:30", "1:30:15", "90", "90m", "1h 30m", "45s", "0.5h".
export function parseDuration(text) {
  const s = String(text ?? '').trim().toLowerCase();
  if (!s) return NaN;
  let m = s.match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0);
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s) * 60);
  m = s.match(/^(?:(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+)\s*m(?:in(?:utes?)?)?)?\s*(?:(\d+)\s*s(?:ec(?:onds?)?)?)?$/);
  if (m && (m[1] || m[2] || m[3])) return Math.round(Number(m[1] || 0) * 3600) + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return NaN;
}

// Local wall-clock text in a zone, for logs and exports.
export function clock(iso, zone) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {timeZone: zone || undefined, hour: 'numeric', minute: '2-digit', second: '2-digit'}).format(new Date(iso));
  } catch { return iso; }
}
export function localDay(iso, zone) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone: zone || undefined, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date(iso));
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k).value).join('-');
}
export function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function matterLabel(m) {
  if (!m) return 'No matter';
  return [m.number, m.title].filter(Boolean).join(' · ');
}
export function clientOf(rows, matter) {
  if (!matter) return null;
  const link = matter.links.find(l => l.role === 'Client');
  return link ? rows.find(r => r.id === link.target) : null;
}

// All entries with parsed data, newest first.
export function entries(rows) {
  return rows.filter(r => !r.deleted && isEntry(r)).map(r => ({r, data: entryData(r)})).filter(e => e.data)
    .sort((a, b) => (b.data.date || '').localeCompare(a.data.date || '') || b.r.modified.localeCompare(a.r.modified));
}
export function invoices(rows) {
  return rows.filter(r => isInvoice(r)).map(r => ({r, data: invoiceData(r)})).filter(e => e.data)
    .sort((a, b) => b.data.issued.localeCompare(a.data.issued) || b.data.number.localeCompare(a.data.number));
}
export const runningEntry = rows => entries(rows).find(e => running(e.data)) || null;

export function rateFor(data, billing, matterId) {
  if (data?.rateCents) return data.rateCents;
  const own = billing?.matterRates?.[matterId ?? data?.matter];
  return own || billing?.rateCents || 0;
}

// Filters: {matter, from, to, state: ''|'unbilled'|'billed'|'nonbillable'}
export function filterEntries(list, {matter = '', from = '', to = '', state = ''} = {}) {
  return list.filter(({data}) =>
    (!matter || (matter === 'none' ? !data.matter : data.matter === matter)) &&
    (!from || data.date >= from) && (!to || data.date <= to) &&
    (!state || (state === 'billed' ? Boolean(data.invoice) : state === 'nonbillable' ? !data.billable : data.billable && !data.invoice)));
}

// Rows for the time log and its exports. Each entry lists its work sessions
// (clock in and out) and every adjustment with its reason.
export function logRows(list, rows, billing, zone, now = Date.now()) {
  const byId = new Map(rows.map(r => [r.id, r]));
  const increment = Number(billing?.increment ?? 6);
  return list.map(({r, data}) => {
    const seconds = worked(data, now);
    const rate = data.billable ? rateFor(data, billing) : 0;
    const invoice = data.invoice ? invoiceData(byId.get(data.invoice)) : null;
    return {
      id: r.id, date: data.date, matter: matterLabel(byId.get(data.matter)), activity: data.activity || r.title,
      narrative: data.narrative || '', seconds, hours: data.billable ? billedHours(seconds, increment) : 0,
      rateCents: rate, amountCents: data.billable ? amountCents(seconds, rate, increment) : 0,
      billable: data.billable, invoice: invoice ? invoice.number : '', running: running(data),
      sessions: data.segments.map(s => ({start: s.start, end: s.end, from: clock(s.start, zone), until: s.end ? clock(s.end, zone) : 'running',
        day: localDay(s.start, zone), seconds: Math.max(0, Math.floor(((s.end ? Date.parse(s.end) : now) - Date.parse(s.start)) / 1000))})),
      adjustments: data.adjustments.map(a => ({...a, when: a.at ? localDay(a.at, zone) + ' ' + clock(a.at, zone) : '',
        other: matterLabel(byId.get(entryData(byId.get(a.to || a.from))?.matter)), direction: a.to ? 'to' : a.from ? 'from' : ''}))
    };
  });
}

const csvCell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
export const toCsv = table => table.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';

// One row per work session and per adjustment: the detailed "when and how long" record.
export function activityTable(log) {
  const head = ['Date', 'Matter', 'Activity', 'Description', 'Line', 'Start', 'End', 'Duration', 'Change', 'Change recorded', 'Reason', 'Entry worked', 'Billed hours', 'Rate', 'Amount', 'Status'];
  const out = [head];
  for (const e of log) {
    const status = e.invoice ? 'Invoice ' + e.invoice : !e.billable ? 'Non-billable' : e.running ? 'Running' : 'Unbilled';
    const total = [hms(e.seconds), e.billable ? hoursText(e.hours) : '0.00', e.rateCents ? centsText(e.rateCents) : '', e.billable ? centsText(e.amountCents) : '', status];
    if (!e.sessions.length && !e.adjustments.length) out.push([e.date, e.matter, e.activity, e.narrative, 'Entry', '', '', hms(0), '', '', '', ...total]);
    for (const s of e.sessions) out.push([s.day, e.matter, e.activity, e.narrative, 'Session', s.from, s.until, hms(s.seconds), '', '', '', ...total]);
    for (const a of e.adjustments) {
      const reason = [a.reason, a.direction ? 'moved ' + a.direction + ' ' + a.other : ''].filter(Boolean).join(' · ');
      out.push([e.date, e.matter, e.activity, e.narrative, 'Adjustment', '', '', '', changeWords(a.seconds), a.when, reason, ...total]);
    }
  }
  return out;
}
// One row per entry: the summary a client usually wants first.
export function summaryTable(log) {
  const out = [['Date', 'Matter', 'Activity', 'Description', 'Worked (h:mm:ss)', 'Billed hours', 'Rate', 'Amount', 'Status']];
  for (const e of log) out.push([e.date, e.matter, e.activity, e.narrative, hms(e.seconds), e.billable ? hoursText(e.hours) : '0.00',
    e.rateCents ? centsText(e.rateCents) : '', e.billable ? centsText(e.amountCents) : '', e.invoice ? 'Invoice ' + e.invoice : !e.billable ? 'Non-billable' : 'Unbilled']);
  return out;
}

// Plain text for Word and print: a time report a client can read.
export function reportText(log, {title, firm = '', zone = '', increment = 6, currency = 'USD', from = '', to = ''} = {}) {
  const lines = [];
  if (firm) lines.push('**' + firm + '**');
  lines.push('# ' + title);
  lines.push('Period: ' + (from || 'start') + ' to ' + (to || 'today') + (zone ? ' · times shown in ' + zone : ''));
  lines.push('Billing increment: ' + (Number(increment) ? increment + ' minutes, rounded up per entry' : 'exact time, no rounding'));
  lines.push('');
  let seconds = 0, hours = 0, cents = 0;
  for (const e of log) {
    seconds += e.seconds; hours += e.hours; cents += e.amountCents;
    lines.push('**' + e.date + ' · ' + e.activity + ' · ' + e.matter + '**');
    if (e.narrative) lines.push(e.narrative);
    for (const s of e.sessions) lines.push('    Worked ' + s.day + ' ' + s.from + ' to ' + s.until + ' (' + hms(s.seconds) + ')');
    for (const a of e.adjustments) lines.push('    Adjusted ' + signed(a.seconds) + (a.when ? ' on ' + a.when : '') + (a.reason ? ': ' + a.reason : '') + (a.direction ? ' (moved ' + a.direction + ' ' + a.other + ')' : ''));
    lines.push('    Total worked ' + hms(e.seconds) + (e.billable ? ' · billed ' + hoursText(e.hours) + ' h' + (e.rateCents ? ' × ' + money(e.rateCents, currency) + ' = ' + money(e.amountCents, currency) : '') : ' · not billed') + (e.invoice ? ' · invoice ' + e.invoice : ''));
    lines.push('');
  }
  lines.push('# Totals');
  lines.push('Entries: ' + log.length + ' · worked ' + hms(seconds) + ' · billed ' + hoursText(hours) + ' h' + (cents ? ' · ' + money(cents, currency) : ''));
  return lines.join('\n');
}

// Build invoice data from entries. Lines are frozen copies so later edits do not change a sent bill.
export function invoiceLines(list, billing, now = Date.now(), fallbackCents = 0) {
  const increment = Number(billing?.increment ?? 6);
  return list.map(({r, data}) => {
    const seconds = worked(data, now), rateCents = rateFor(data, billing) || fallbackCents;
    return {entry: r.id, matter: data.matter, date: data.date, activity: data.activity || r.title, narrative: data.narrative || '', seconds,
      hours: billedHours(seconds, increment), rateCents, amountCents: amountCents(seconds, rateCents, increment)};
  }).sort((a, b) => a.date.localeCompare(b.date));
}

// Older invoices (v1) had one matter and no costs. Normalize before use.
export function normalizeInvoice(inv) {
  const matters = inv.matters || (inv.matter ? [{id: inv.matter, label: inv.matterLabel || ''}] : []);
  const label = id => matters.find(m => m.id === id)?.label || inv.matterLabel || '';
  const lines = (inv.lines || []).map(l => ({...l, matter: l.matter || matters[0]?.id, matterLabel: l.matterLabel || label(l.matter || matters[0]?.id)}));
  const expenses = (inv.expenses || []).map(e => ({...e, matterLabel: e.matterLabel || label(e.matter)}));
  const feesCents = inv.feesCents ?? lines.reduce((s, l) => s + l.amountCents, 0);
  const expensesCents = inv.expensesCents ?? expenses.reduce((s, e) => s + e.amountCents, 0);
  const totalCents = inv.totalCents ?? feesCents + expensesCents;
  const payments = inv.payments || [];
  const paidCents = payments.reduce((s, p) => s + p.amountCents, 0);
  return {...inv, matters, lines, expenses, feesCents, expensesCents, totalCents, payments, paidCents, balanceCents: totalCents - paidCents};
}

export const paymentMethods = ['Check', 'Bank transfer', 'Card', 'Cash', 'Trust account transfer', 'Other'];

// Unpaid balances per client, by how far past the due date they are.
// Only issued invoices with money still owed count.
export function agedBalances(list, today) {
  const days = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 86400000);
  const byClient = new Map();
  for (const raw of list) {
    const inv = normalizeInvoice(raw);
    if (inv.status !== 'Issued' || inv.balanceCents <= 0) continue;
    const key = inv.clientId || inv.client || 'none';
    const row = byClient.get(key) || {client: inv.client || 'No client', current: 0, d30: 0, d60: 0, d90: 0, total: 0, currency: inv.currency};
    const late = inv.due ? days(today, inv.due) : 0;
    row[late <= 0 ? 'current' : late <= 30 ? 'd30' : late <= 60 ? 'd60' : 'd90'] += inv.balanceCents;
    row.total += inv.balanceCents;
    byClient.set(key, row);
  }
  return [...byClient.values()].sort((a, b) => b.total - a.total);
}

export function invoiceText(raw, {profile = {}} = {}) {
  const inv = normalizeInvoice(raw);
  const c = inv.currency || 'USD';
  const several = inv.matters.length > 1;
  const lines = [];
  if (profile.firm) lines.push('**' + profile.firm + '**');
  for (const l of String(profile.address || '').split('\n').filter(Boolean)) lines.push(l);
  if (profile.email || profile.phone) lines.push([profile.email, profile.phone].filter(Boolean).join(' · '));
  lines.push('');
  lines.push('# ' + (inv.status === 'Draft' ? 'DRAFT INVOICE ' : inv.status === 'Void' ? 'VOID INVOICE ' : 'INVOICE ') + inv.number);
  lines.push('Invoice date: ' + inv.issued + (inv.due ? ' · Payment due: ' + inv.due : ''));
  lines.push('Bill to: ' + (inv.client || '[Client]'));
  lines.push((several ? 'Matters: ' : 'Matter: ') + inv.matters.map(m => m.label).join('; '));
  if (inv.from || inv.to) lines.push('Services from ' + (inv.from || '…') + ' to ' + (inv.to || '…'));
  for (const m of inv.matters) {
    const fees = inv.lines.filter(l => l.matter === m.id), costs = inv.expenses.filter(e => e.matter === m.id);
    if (!fees.length && !costs.length) continue;
    if (several) { lines.push(''); lines.push('# ' + m.label); }
    if (fees.length) {
      lines.push('');
      lines.push(several ? '**Professional services**' : '# Professional services');
      for (const l of fees) {
        lines.push('**' + l.date + ' · ' + l.activity + '** · ' + hoursText(l.hours) + ' h × ' + money(l.rateCents, c) + ' = ' + money(l.amountCents, c));
        if (l.narrative) lines.push(l.narrative);
      }
    }
    if (costs.length) {
      lines.push('');
      lines.push(several ? '**Costs and disbursements**' : '# Costs and disbursements');
      for (const e of costs) lines.push(e.date + ' · ' + e.description + ' · ' + money(e.amountCents, c));
    }
    if (several) lines.push('Subtotal for this matter: ' + money(fees.reduce((s, l) => s + l.amountCents, 0) + costs.reduce((s, e) => s + e.amountCents, 0), c));
  }
  lines.push('');
  lines.push('# Summary');
  const hours = inv.lines.reduce((s, l) => s + l.hours, 0);
  lines.push('Professional services: ' + hoursText(hours) + ' h · ' + money(inv.feesCents, c));
  if (inv.expenses.length) lines.push('Costs and disbursements: ' + money(inv.expensesCents, c));
  if (inv.payments.length) {
    lines.push('Total: ' + money(inv.totalCents, c));
    for (const p of inv.payments) lines.push('Payment received ' + p.date + (p.method ? ' · ' + p.method : '') + ' · ' + money(p.amountCents, c));
    lines.push('**Balance due: ' + money(inv.balanceCents, c) + '**');
  } else lines.push('**Total due: ' + money(inv.totalCents, c) + '**');
  if (inv.lines.length) lines.push('Basis: hourly rates shown above, time billed in ' + (Number(inv.increment) ? inv.increment + '-minute increments (rounded up per entry)' : 'exact minutes') + '. A detailed record of when the work was done is available on request.');
  if (inv.note) { lines.push(''); lines.push(inv.note); }
  return lines.join('\n');
}
export function invoiceTable(raw) {
  const inv = normalizeInvoice(raw);
  const out = [['Matter', 'Date', 'Type', 'Activity or cost', 'Description', 'Worked (h:mm:ss)', 'Billed hours', 'Rate', 'Amount']];
  for (const l of inv.lines) out.push([l.matterLabel, l.date, 'Fee', l.activity, l.narrative, hms(l.seconds), hoursText(l.hours), centsText(l.rateCents), centsText(l.amountCents)]);
  for (const e of inv.expenses) out.push([e.matterLabel, e.date, 'Cost', e.description, '', '', '', '', centsText(e.amountCents)]);
  out.push(['', '', '', 'Total', '', '', hoursText(inv.lines.reduce((s, l) => s + l.hours, 0)), '', centsText(inv.totalCents)]);
  return out;
}

// Clients are the organizations and people linked as Client from a matter.
export function clientsOfMatter(matter) {
  return (matter?.links || []).filter(l => l.role === 'Client').map(l => l.target);
}
export function billableClients(rows) {
  const ids = new Set(rows.filter(r => r.kind === 'matter' && !r.deleted).flatMap(clientsOfMatter));
  return rows.filter(r => ids.has(r.id) && !r.deleted).sort((a, b) => a.title.localeCompare(b.title));
}
export function mattersFor(rows, clientId) {
  return rows.filter(r => r.kind === 'matter' && !r.deleted && (clientId === 'none' ? !clientsOfMatter(r).length : clientsOfMatter(r).includes(clientId)))
    .sort((a, b) => matterLabel(a).localeCompare(matterLabel(b)));
}
// Unbilled, billable, stopped time ready for an invoice.
export function billableEntries(rows, matterIds, {from = '', to = ''} = {}) {
  const set = new Set(matterIds);
  return entries(rows).filter(e => set.has(e.data.matter) && e.data.billable && !e.data.invoice && !running(e.data) &&
    (!from || e.data.date >= from) && (!to || e.data.date <= to)).sort((a, b) => a.data.date.localeCompare(b.data.date));
}
