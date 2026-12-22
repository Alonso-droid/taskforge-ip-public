// Appearance preferences: color palette, light or dark mode, text size,
// density and the firm name in the sidebar. Stored per browser in
// localStorage; nothing here is sent to the server.
import {escapeHtml as h} from './views.js';

export const palettes = [
  ['harbor', 'Harbor', 'Navy and mint, the original look'],
  ['evergreen', 'Evergreen', 'Forest green'],
  ['oxblood', 'Oxblood', 'Burgundy with gold'],
  ['graphite', 'Graphite', 'Neutral grays'],
  ['plum', 'Plum', 'Deep violet'],
  ['ocean', 'Ocean', 'Teal and blue'],
  ['sand', 'Sand', 'Warm brown and amber']
];
export const modes = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match my computer']];
export const sizes = [['small', 'Small'], ['standard', 'Standard'], ['large', 'Large'], ['larger', 'Larger']];
export const densities = [['comfortable', 'Comfortable'], ['compact', 'Compact']];

export const defaults = {palette: 'harbor', mode: 'light', size: 'standard', density: 'comfortable', firmInSidebar: true};

const allowed = {palette: palettes, mode: modes, size: sizes, density: densities};

// Keep only known values so a damaged or old setting can never break the page.
export function normalize(input) {
  const out = {...defaults};
  if (!input || typeof input !== 'object') return out;
  for (const [key, list] of Object.entries(allowed))
    if (list.some(([value]) => value === input[key])) out[key] = input[key];
  if (typeof input.firmInSidebar === 'boolean') out.firmInSidebar = input.firmInSidebar;
  return out;
}

// Older versions stored only 'theme' = 'dark' | 'light'.
export function load(storage) {
  try {
    const saved = storage.getItem('appearance');
    if (saved) return normalize(JSON.parse(saved));
    return normalize({mode: storage.getItem('theme') === 'dark' ? 'dark' : 'light'});
  } catch {
    return {...defaults};
  }
}

export function save(storage, settings) {
  try { storage.setItem('appearance', JSON.stringify(normalize(settings))); } catch { /* private mode or preview */ }
}

export const isDark = (settings, systemDark) => settings.mode === 'dark' || (settings.mode === 'system' && systemDark);

// Apply to the <html> element. Pure attribute changes, so CSS does the rest.
export function apply(root, settings, systemDark = false) {
  const s = normalize(settings);
  root.classList.toggle('dark', isDark(s, systemDark));
  root.dataset.palette = s.palette;
  root.dataset.size = s.size;
  root.dataset.density = s.density;
  return s;
}

const radios = (name, list, current) => list.map(([value, label]) =>
  `<label class="choice"><input type="radio" name="${name}" value="${value}" ${value === current ? 'checked' : ''}> ${h(label)}</label>`).join('');

export function appearanceCard(settings) {
  const s = normalize(settings);
  return `<section class="card"><h2>Colors, text size and layout</h2><p>Changes apply at once and are saved in this browser on this computer only. Letter font and size for Word downloads are in Firm settings.</p>
  <form id="appearanceForm">
  <fieldset><legend>Color theme</legend><div class="swatches">${palettes.map(([value, label, note]) =>
    `<label class="swatch"><input type="radio" name="palette" value="${value}" ${value === s.palette ? 'checked' : ''}>
    <span class="chip" data-swatch="${value}" aria-hidden="true"><i></i><i></i><i></i></span><b>${h(label)}</b><small>${h(note)}</small></label>`).join('')}</div></fieldset>
  <div class="grid">
  <fieldset><legend>Light or dark</legend>${radios('mode', modes, s.mode)}</fieldset>
  <fieldset><legend>Text size</legend>${radios('size', sizes, s.size)}</fieldset>
  <fieldset><legend>Spacing</legend>${radios('density', densities, s.density)}</fieldset>
  <fieldset><legend>Sidebar</legend><label class="choice"><input type="checkbox" name="firmInSidebar" ${s.firmInSidebar ? 'checked' : ''}> Show the firm name under the logo</label></fieldset>
  </div>
  <div class="actions-end"><button type="button" data-act="resetAppearance" data-id="">Restore defaults</button></div>
  </form></section>`;
}

export function readForm(form) {
  const data = new FormData(form);
  return normalize({
    palette: data.get('palette'), mode: data.get('mode'), size: data.get('size'), density: data.get('density'),
    firmInSidebar: data.get('firmInSidebar') === 'on'
  });
}
