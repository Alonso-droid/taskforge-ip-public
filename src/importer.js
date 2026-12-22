import {inflateRawSync} from 'node:zlib';
import {types,importTemplates} from '../web/model.js';
export {importTemplates};
import {validDate} from '../legacy/src/dates.js';
import {Problem,requireThat} from './validation.js';

// Spreadsheet import: matters, patents, trademarks, deadlines, clients and
// contacts from a CSV file or an Excel workbook (.xlsx, first sheet).
// preview() reads the file and reports what would happen to each row.
// commit() repeats the same reading and saves every valid row in one
// transaction, so an import either lands whole or not at all.
// Imported deadlines are always Unverified, with the file and row as source.

export const importKinds = ['matter', 'patent', 'trademark', 'deadline', 'organization', 'person'];
const maxRows = 5000;
const maxFile = 8 * 1024 * 1024;

// ---------- Reading CSV and XLSX ----------

export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const delimiter = [',', ';', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function unzip(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--)
    if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  requireThat(end >= 0, 'This is not an Excel workbook. Save it as .xlsx or .csv and try again.');
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    requireThat(buffer.readUInt32LE(at) === 0x02014b50, 'The workbook is damaged.');
    const method = buffer.readUInt16LE(at + 10), size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28), extra = buffer.readUInt16LE(at + 30), comment = buffer.readUInt16LE(at + 32);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength);
    files.set(name, () => {
      const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
      const raw = buffer.subarray(start, start + size);
      if (method === 0) return raw.toString('utf8');
      requireThat(method === 8, 'The workbook uses an unsupported compression.');
      return inflateRawSync(raw, {maxOutputLength: 64 * 1024 * 1024}).toString('utf8');
    });
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

const entity = s => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[\da-f]+);/gi, (_, e) =>
  ({lt: '<', gt: '>', quot: '"', apos: "'", amp: '&'})[e.toLowerCase()] ?? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)));
const texts = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => entity(m[1])).join('');

export function parseXlsx(buffer) {
  const files = unzip(buffer);
  const read = name => files.get(name)?.();
  const book = read('xl/workbook.xml') || '';
  const rels = read('xl/_rels/workbook.xml.rels') || '';
  const firstId = book.match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
  const target = firstId && rels.match(new RegExp('<Relationship\\b[^>]*Id="' + firstId + '"[^>]*Target="([^"]+)"'))?.[1]
    || rels.match(new RegExp('<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="' + firstId + '"'))?.[1];
  const sheetName = target ? 'xl/' + target.replace(/^\/?xl\//, '').replace(/^\//, '') : 'xl/worksheets/sheet1.xml';
  const sheet = read(sheetName) || read('xl/worksheets/sheet1.xml');
  requireThat(sheet, 'The workbook has no sheet TaskForge can read.');
  const shared = [...(read('xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => texts(m[1]));
  const rows = [];
  for (const [, body] of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const [, attrs, inner = ''] of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attrs.match(/\br="([A-Z]+)\d+"/)?.[1];
      const col = ref ? [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
      const type = attrs.match(/\bt="([^"]+)"/)?.[1];
      const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let value = '';
      if (type === 's') value = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') value = texts(inner);
      else if (v !== undefined) value = entity(v);
      while (row.length < col) row.push('');
      row[col] = value;
    }
    rows.push(row);
    requireThat(rows.length <= maxRows + 1, `Import up to ${maxRows} rows at a time.`);
  }
  return rows;
}

export function readTable(name, buffer) {
  requireThat(buffer.length > 0 && buffer.length <= maxFile, 'Choose a file up to 8 MB.');
  const lower = String(name).toLowerCase();
  let rows;
  if (lower.endsWith('.xlsx') || (buffer.length >= 4 && buffer.readUInt32LE(0) === 0x04034b50)) {
    try { rows = parseXlsx(buffer); }
    catch (e) { if (e instanceof Problem) throw e; throw new Problem('The workbook is damaged or not an Excel file. Open it in Excel and save it again as .xlsx or .csv.'); }
  }
  else {
    requireThat(!lower.endsWith('.xls'), 'Older .xls files cannot be read. In Excel choose File > Save As > Excel Workbook (.xlsx) or CSV.');
    rows = parseCsv(new TextDecoder('utf-8').decode(buffer));
  }
  rows = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean));
  requireThat(rows.length >= 2, 'The file needs a header row and at least one row of data.');
  requireThat(rows.length <= maxRows + 1, `Import up to ${maxRows} rows at a time.`);
  return rows;
}

// ---------- Matching columns to fields ----------

const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Extra names people use for the same column, beyond each field's own label.
const synonyms = {
  title: ['title', 'name', 'invention title', 'matter name', 'matter title', 'action', 'deadline description'],
  description: ['notes', 'comments', 'remarks', 'description'],
  number: ['matter', 'matter no', 'matter number', 'matter reference', 'matter ref', 'docket no', 'docket number', 'attorney docket', 'attorney docket no', 'our ref', 'our reference', 'file no', 'reference'],
  practice: ['practice', 'practice area', 'matter type', 'type of matter'],
  jurisdiction: ['country', 'jurisdiction', 'country code', 'territory'],
  application: ['application no', 'application number', 'app no', 'appl no', 'serial no', 'serial number', 'application'],
  filed: ['filing date', 'filed', 'application date', 'date filed'],
  status: ['status', 'current status', 'reported status'],
  grantNumber: ['patent no', 'patent number', 'grant no', 'grant number', 'issued patent'],
  granted: ['issue date', 'grant date', 'issued', 'date issued'],
  publication: ['publication no', 'publication number', 'pub no'],
  published: ['publication date', 'pub date'],
  priorityDate: ['priority date', 'earliest priority', 'earliest priority date'],
  family: ['family', 'family reference', 'family id'],
  form: ['application type', 'mark type', 'type'],
  mark: ['mark', 'mark text', 'trademark', 'word mark'],
  registration: ['registration no', 'registration number', 'reg no', 'reg number'],
  registered: ['registration date', 'reg date', 'registered'],
  classes: ['class', 'classes', 'international class', 'intl class', 'nice class'],
  goods: ['goods', 'goods and services', 'goods services'],
  renewal: ['renewal date', 'next renewal', 'renewal'],
  due: ['due', 'due date', 'deadline', 'deadline date', 'date due', 'final date', 'response due'],
  zone: ['time zone', 'timezone', 'zone'],
  category: ['deadline type', 'category', 'type'],
  responsible: ['responsible', 'responsible person', 'attorney', 'assigned to', 'owner attorney', 'docketed for'],
  basis: ['basis', 'rule', 'legal basis', 'basis extensions'],
  trigger: ['trigger', 'triggering event', 'event'],
  triggerDate: ['trigger date', 'event date', 'mailing date', 'mail date'],
  office: ['office', 'forum', 'patent office'],
  source: ['source', 'source provenance'],
  tags: ['tags', 'labels'],
  entity: ['entity type', 'entity'],
  position: ['position', 'role', 'job title'],
  email: ['email', 'e mail', 'email address'],
  address: ['address', 'mailing address'],
  aliases: ['aliases', 'former names', 'aka']
};
// Columns that become relationships rather than fields.
const linkColumns = {
  matterRef: ['matter', 'matter no', 'matter number', 'matter reference', 'matter ref', 'docket no', 'docket number', 'attorney docket', 'attorney docket no', 'our ref', 'our reference', 'file no'],
  client: ['client', 'client name', 'customer', 'organization', 'company', 'employer'],
  owner: ['owner', 'applicant', 'assignee', 'registrant', 'owner applicant'],
  right: ['application no', 'application number', 'app no', 'serial no', 'serial number', 'patent no', 'patent number', 'registration no', 'reg no']
};
const kindLinks = {
  matter: ['client'],
  patent: ['matterRef', 'owner'],
  trademark: ['matterRef', 'owner'],
  deadline: ['matterRef', 'right'],
  organization: [],
  person: ['client']
};
const editable = kind => {
  const spec = {...types[kind][1], title: ['Title'], description: ['Notes'], source: ['Source'], tags: ['Tags']};
  for (const k of ['verification', 'reviewer', 'verifiedAt', 'state', 'evidence', 'completedAt']) delete spec[k];
  return spec;
};

export function mapColumns(kind, header) {
  requireThat(importKinds.includes(kind), 'Choose what the file holds');
  const spec = editable(kind);
  const used = new Set();
  return header.map(raw => {
    const name = norm(raw);
    if (!name) return {header: raw, field: null};
    // A matter's own reference is a field; elsewhere it links to a matter.
    for (const link of kindLinks[kind])
      if (!(kind === 'matter') && linkColumns[link].includes(name) && !used.has('link:' + link)) {
        if (link === 'right' && ['patent', 'trademark'].includes(kind)) continue;
        used.add('link:' + link);
        return {header: raw, link};
      }
    const also = k => k === 'title' && ['organization', 'person'].includes(kind) ? ['client', 'client name', 'contact', 'contact name', 'full name', 'organization', 'company'] : [];
    const candidates = Object.keys(spec).filter(k => !used.has(k) &&
      (norm(spec[k][0]) === name || norm(k) === name || (synonyms[k] || []).includes(name) || also(k).includes(name)));
    // Prefer the field whose own label matches, then the first synonym match.
    const field = candidates.find(k => norm(spec[k][0]) === name || norm(k) === name) || candidates[0];
    if (field) { used.add(field); return {header: raw, field}; }
    if (kind === 'matter' && linkColumns.client.includes(name) && !used.has('link:client')) { used.add('link:client'); return {header: raw, link: 'client'}; }
    return {header: raw, field: null};
  });
}

// ---------- Dates ----------

// Accepts 2026-03-15, 3/15/2026 (US order), 15.03.2026, "Mar 15, 2026",
// "15 March 2026" and Excel date numbers. Returns YYYY-MM-DD or null.
const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function parseDate(value) {
  const v = String(value).trim();
  if (!v) return '';
  let y, m, d, match;
  if ((match = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/))) [, y, m, d] = match;
  else if ((match = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) [, m, d, y] = match;
  else if ((match = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) [, d, m, y] = match;
  else if ((match = v.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i))) { m = monthNames.indexOf(match[1].toLowerCase()) + 1; d = match[2]; y = match[3]; }
  else if ((match = v.match(/^(\d{1,2}) ([a-z]{3})[a-z]*\.?,? (\d{4})$/i))) { d = match[1]; m = monthNames.indexOf(match[2].toLowerCase()) + 1; y = match[3]; }
  else if (/^\d{4,5}(\.\d+)?$/.test(v) && Number(v) > 3653 && Number(v) < 80000) {
    // Excel stores dates as days since 30 December 1899.
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(v)) * 86400000).toISOString().slice(0, 10);
  } else return null;
  if (String(y).length === 2) y = 2000 + Number(y);
  const out = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return Number(m) >= 1 && validDate(out) ? out : null;
}

// ---------- Planning ----------

const key = s => norm(s);
function existing(db) {
  const all = db.prepare(`SELECT r.id,r.kind,r.title,m.number,p.application pa,p.jurisdiction pj,p.grantNumber pg,t.application ta,t.jurisdiction tj,t.registration tr
    FROM records r LEFT JOIN ip_matter m ON m.id=r.id LEFT JOIN ip_patent p ON p.id=r.id LEFT JOIN ip_trademark t ON t.id=r.id WHERE r.deleted=0`).all();
  const by = {matter: new Map(), party: new Map(), right: new Map(), rightRef: new Map()};
  for (const r of all) {
    if (r.kind === 'matter') { if (r.number) by.matter.set(key(r.number), r.id); by.matter.set('title:' + key(r.title), r.id); }
    if (r.kind === 'organization' || r.kind === 'person') by.party.set(key(r.title), {id: r.id, kind: r.kind});
    for (const ref of [r.pa, r.pg, r.ta, r.tr]) if (ref) by.rightRef.set(key(ref), r.id);
    if (r.pa) by.right.set(key(r.pj || '') + '|' + key(r.pa), r.id);
    if (r.ta) by.right.set(key(r.tj || '') + '|' + key(r.ta), r.id);
  }
  return by;
}

const validZone = zone => { try { new Intl.DateTimeFormat('en', {timeZone: zone}); return true; } catch { return false; } };

export function plan(db, {kind, name, buffer, zone}) {
  requireThat(importKinds.includes(kind), 'Choose what the file holds');
  const fallbackZone = zone && validZone(zone) ? zone : 'UTC';
  const [header, ...body] = readTable(name, buffer);
  const columns = mapColumns(kind, header);
  const spec = editable(kind);
  const known = existing(db);
  requireThat(columns.some(c => c.field === 'title') || (kind === 'trademark' && columns.some(c => c.field === 'mark')),
    'No column for the ' + (kind === 'deadline' ? 'deadline description' : 'title or name') + '. Name one column "Title" and try again.');
  if (kind === 'deadline') requireThat(columns.some(c => c.field === 'due'), 'No column for the due date. Name one column "Due date" and try again.');
  const newParties = new Map(), newMatters = new Map(), seenRights = new Set();
  const rows = body.map((cells, i) => {
    const rowNumber = i + 2;
    const data = {}, links = [], problems = [], notes = [];
    const raw = {};
    columns.forEach((c, j) => { const v = cells[j] ?? ''; if (c.field) data[c.field] = v; if (c.link) raw[c.link] = v; });
    if (kind === 'trademark' && !data.title && data.mark) data.title = data.mark;
    for (const [k, v] of Object.entries(data)) {
      const input = spec[k][1];
      if (!v) { delete data[k]; continue; }
      if (input === 'date') {
        const d = parseDate(v);
        if (d === null) { problems.push(`"${v}" in ${spec[k][0]} is not a date`); delete data[k]; }
        else data[k] = d;
      } else if (Array.isArray(input)) {
        const hit = input.find(o => norm(o) === norm(v));
        if (hit) data[k] = hit;
        else { notes.push(`${spec[k][0]} "${v}" is not one of ${input.join(', ')}; ${input[0]} used`); delete data[k]; }
      } else if (input !== 'textarea' && /[\r\n]/.test(v)) data[k] = v.replace(/\s*[\r\n]+\s*/g, ' ');
    }
    if (!data.title) problems.push('No title');
    if (kind === 'deadline') {
      data.zone = data.zone || fallbackZone;
      if (!validZone(data.zone)) { problems.push(`Unknown time zone "${data.zone}"`); }
      if (!data.due) problems.push('No due date');
      data.verification = 'Unverified';
      data.source = data.source || `Imported from ${name}, row ${rowNumber}`;
    } else if (!data.source) data.source = `Imported from ${name}, row ${rowNumber}`;
    if (kind === 'matter' && data.number) {
      if (known.matter.has(key(data.number)) || newMatters.has(key(data.number))) problems.push(`Matter ${data.number} already exists`);
      else newMatters.set(key(data.number), rowNumber);
    }
    if ((kind === 'patent' || kind === 'trademark') && data.application) {
      const ref = key(data.jurisdiction || '') + '|' + key(data.application);
      if (known.right.has(ref) || seenRights.has(ref)) problems.push(`Application ${data.application} already exists`);
      seenRights.add(ref);
    }
    if (raw.matterRef) {
      const target = known.matter.get(key(raw.matterRef)) || known.matter.get('title:' + key(raw.matterRef));
      if (target) links.push({target, role: 'Related', label: 'Matter ' + raw.matterRef});
      else notes.push(`No matter "${raw.matterRef}" found; not linked`);
    }
    if (raw.right) {
      const target = known.rightRef.get(key(raw.right));
      if (target) links.push({target, role: 'Related', label: 'Right ' + raw.right});
      else notes.push(`No patent or trademark "${raw.right}" found; not linked`);
    }
    for (const [col, role] of [['client', kind === 'person' ? 'Member' : 'Client'], ['owner', 'Reported owner']]) {
      if (!raw[col]) continue;
      const party = known.party.get(key(raw[col]));
      if (party) links.push({target: party.id, role, label: role + ' ' + raw[col]});
      else { links.push({party: raw[col], role, label: role + ' ' + raw[col] + ' (new organization)'}); newParties.set(key(raw[col]), raw[col]); }
    }
    return {row: rowNumber, title: data.title || '', data, links, problems, notes, action: problems.length ? 'skip' : 'create'};
  });
  const ready = rows.filter(r => r.action === 'create');
  return {kind, name, columns, rows, counts: {create: ready.length, skip: rows.length - ready.length,
    parties: [...newParties.keys()].filter(k => ready.some(r => r.links.some(l => l.party && key(l.party) === k))).length}};
}

export function preview(db, input) {
  const p = plan(db, input);
  return {...p, rows: p.rows.slice(0, 500), truncated: p.rows.length > 500};
}

export function commit(store, input, {beforeWrite} = {}) {
  const p = plan(store.db, input);
  requireThat(p.counts.create > 0, 'Nothing to import. Fix the rows marked in the preview and try again.');
  beforeWrite?.();
  return store.atomic(() => {
    const parties = new Map();
    const created = [];
    for (const row of p.rows.filter(r => r.action === 'create')) {
      const links = row.links.map(l => {
        if (!l.party) return {target: l.target, role: l.role, basis: 'Spreadsheet import'};
        const k = key(l.party);
        if (!parties.has(k)) parties.set(k, store.write({kind: 'organization', data: {title: l.party, source: `Imported from ${p.name}`}, links: []}).id);
        return {target: parties.get(k), role: l.role, basis: 'Spreadsheet import'};
      });
      try {
        created.push(store.write({kind: p.kind, data: row.data, links}).id);
      } catch (e) {
        throw new Problem(`Row ${row.row}: ${e.message}. Nothing was imported.`, e.status || 400);
      }
    }
    return {created: created.length, parties: parties.size, kind: p.kind};
  });
}

