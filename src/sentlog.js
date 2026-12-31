import path from 'node:path';
import {homedir} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';

// A plain record of every request TaskForge sent with one of the user's
// USPTO keys: when, which service, the address asked for and why. The key
// itself is never written here. Kept on this computer, newest 200.
const file = () => path.join(homedir(), '.taskforge-ip', 'sent-with-key.json');
export function readSent(service) {
  try { const all = JSON.parse(readFileSync(file(), 'utf8')); return Array.isArray(all) ? all.filter(e => !service || e.service === service) : []; }
  catch { return []; }
}
export function noteSent(service, url, why, status) {
  try {
    const entry = {at: new Date().toISOString(), service, url: String(url).replace(/[?&](api_?key|key)=[^&]*/gi, ''), why, status};
    const all = [entry, ...readSent()].slice(0, 200);
    mkdirSync(path.dirname(file()), {recursive: true, mode: 0o700});
    writeFileSync(file(), JSON.stringify(all, null, 1), {mode: 0o600});
  } catch { /* the log must never stop a request's answer */ }
}
export function clearSent(service) {
  try { writeFileSync(file(), JSON.stringify(readSent().filter(e => e.service !== service)), {mode: 0o600}); } catch {}
}
