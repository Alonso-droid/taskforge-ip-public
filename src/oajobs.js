// Reading an office action file on this computer: one job at a time, kept
// in memory only. The text is returned to the browser for the user to check;
// nothing is saved unless the user saves it.
import {randomUUID} from 'node:crypto';
import {verifiedFile} from './evidence.js';
import {pageImages} from './pdfimages.js';
import {readPages, ocrAvailable} from './ocr.js';
import {Problem, requireThat} from './validation.js';

let job = null;
const maxPages = 60;
const view = j => j && ({job: j.id, document: j.document, revision: j.revision, name: j.name, status: j.status, pages: j.pages.length, done: j.results.length,
  results: j.status === 'done' ? j.results.map(({picture, ...r}) => ({...r, picture: Boolean(picture)})) : undefined, skipped: j.skipped, error: j.error, seconds: Math.round(((j.ended || Date.now()) - j.started) / 1000)});

export function readJob(store, input) {
  const action = input?.action;
  if (action === 'status') return view(job && job.id === input.job ? job : null) || {status: 'none'};
  if (action === 'stop') { if (job && job.id === input.job && job.status === 'running') { job.abort.abort(); job.status = 'stopped'; job.ended = Date.now(); } return view(job) || {status: 'none'}; }
  // A page picture for the review screen, as base64 PNG.
  if (action === 'picture') {
    const r = job && job.id === input.job ? job.results.find(x => x.page === input.page) : null;
    requireThat(r?.picture, 'That page has no picture.', 404);
    return {page: r.page, png: Buffer.from(r.picture).toString('base64')};
  }
  requireThat(action === 'start', 'Unknown action');
  requireThat(ocrAvailable(), 'This computer’s Node.js cannot run the reader.');
  requireThat(!job || job.status !== 'running', 'Another file is being read. Wait for it to finish or stop it.', 409);
  requireThat(typeof input.document === 'string' && Number.isInteger(input.revision), 'Choose a file version');
  const file = verifiedFile(store.db, input.document, input.revision);
  const bytes = Buffer.from(file.content), name = String(file.name);
  let pages;
  if (/\.pdf$/i.test(name)) {
    try { pages = pageImages(bytes); } catch (e) { throw new Problem(e.message); }
  } else if (/\.(jpe?g|png)$/i.test(name)) pages = [{page: 1, file: bytes, kind: 'picture'}];
  else throw new Problem('Only PDF, JPEG and PNG files can be read.');
  requireThat(pages.length <= maxPages, `This file has ${pages.length} pages. Up to ${maxPages} can be read at once.`);
  const readable = pages.filter(p => p.file), skipped = pages.filter(p => !p.file).map(p => ({page: p.page, why: p.why}));
  requireThat(readable.length, skipped.some(p => /text page/.test(p.why)) ? 'This PDF has no scanned pages. It looks like a text PDF, which this version cannot read yet.' : 'No page images were found in this file.');
  job = {id: randomUUID(), document: input.document, revision: input.revision, name, status: 'running', pages: readable.map(p => p.page), results: [], skipped, started: Date.now(), abort: new AbortController()};
  const mine = job;
  readPages(readable, {signal: mine.abort.signal, onPage: r => mine.results.push(r)})
    .then(() => { if (mine.status === 'running') mine.status = 'done'; })
    .catch(e => { if (mine.status === 'running') { mine.status = 'failed'; mine.error = e.message; } })
    .finally(() => { mine.ended = Date.now(); });
  return view(job);
}
