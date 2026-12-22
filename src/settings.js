import {only,cleanText,requireThat} from './validation.js';

// Firm profile shared by every letter. Stored in the settings table under
// "profile.<key>" so no schema change is needed. Plain text only.
export const profileFields = {
  firm: ['Firm name', false],
  counsel: ['Signing counsel', false],
  address: ['Firm address', true],
  email: ['Firm email', false],
  phone: ['Firm phone', false],
  zone: ['Default time zone', false],
  letterFont: ['Letter font', false],
  letterSize: ['Letter text size', false]
};

// Fonts every current Windows and Mac copy of Word can show. An empty value
// keeps the default (Calibri 11 pt).
export const letterFonts = ['Calibri', 'Aptos', 'Arial', 'Cambria', 'Garamond', 'Georgia', 'Times New Roman', 'Book Antiqua'];
export const letterSizes = ['10', '10.5', '11', '11.5', '12'];

export function readProfile(db) {
  const rows = db.prepare("SELECT key,value FROM settings WHERE key LIKE 'profile.%'").all();
  const out = Object.fromEntries(Object.keys(profileFields).map(k => [k, '']));
  for (const {key, value} of rows) {
    const k = key.slice(8);
    if (Object.hasOwn(profileFields, k)) out[k] = value;
  }
  return out;
}

export function saveProfile(workspace, input) {
  only(input, Object.keys(profileFields));
  const clean = {};
  for (const [k, [label, multiline]] of Object.entries(profileFields)) {
    if (!(k in input)) continue;
    const v = cleanText(input[k] ?? '', label, multiline ? 2000 : 300).trim();
    if (!multiline) requireThat(!/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(v), 'Use one line for ' + label);
    clean[k] = v;
  }
  if (clean.letterFont) requireThat(letterFonts.includes(clean.letterFont), 'Choose a letter font from the list');
  if (clean.letterSize) requireThat(letterSizes.includes(clean.letterSize), 'Choose a letter size from the list');
  if (clean.zone) {
    try { new Intl.DateTimeFormat('en', {timeZone: clean.zone}); } catch { requireThat(false, 'Unknown time zone'); }
  }
  workspace.atomic(() => {
    const put = workspace.db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
    for (const [k, v] of Object.entries(clean)) put.run('profile.' + k, v);
  });
  return readProfile(workspace.db);
}
