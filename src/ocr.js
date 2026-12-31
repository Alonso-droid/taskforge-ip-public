// Reads scanned pages on this computer with Tesseract (vendored in
// vendor/tesseract, see vendor/tesseract/NOTICE.md). Nothing is sent
// anywhere. The engine runs in a worker thread so the app stays responsive;
// one page takes a few seconds.
import {Worker} from 'node:worker_threads';

const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
export const ocrAvailable = () => simd;

// pages: [{page, file}] from pageImages. onPage(result) is called after each
// page with {page, text, confidence, lines:[{text, confidence}]}.
export function readPages(pages, {onPage = () => {}, signal} = {}) {
  if (!simd) return Promise.reject(new Error('This computer’s Node.js cannot run the reader (WebAssembly SIMD is missing).'));
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./ocr-worker.js', import.meta.url), {workerData: {pages: pages.map(p => ({page: p.page, file: p.file}))}, resourceLimits: {maxOldGenerationSizeMb: 1024}});
    const out = [];
    signal?.addEventListener('abort', () => { worker.terminate(); reject(new Error('Stopped')); }, {once: true});
    worker.on('message', m => {
      if (m.page) { out.push(m); onPage(m); }
      if (m.done) { worker.terminate(); resolve(out); }
      if (m.error) { worker.terminate(); reject(new Error(m.error)); }
    });
    worker.on('error', reject);
    worker.on('exit', code => { if (code && !signal?.aborted) reject(new Error('The reader stopped (code ' + code + ').')); });
  });
}
