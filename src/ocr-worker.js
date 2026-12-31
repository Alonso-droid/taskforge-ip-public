// The OCR worker: loads the vendored Tesseract engine once and reads each
// page image it is given. See src/ocr.js.
import {parentPort, workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync, deflateSync, crc32} from 'node:zlib';
import {fileURLToPath} from 'node:url';

// A small grey PNG of the page, for the review screen to show beside the
// values read from it. Made from the engine's own decoded copy of the page
// (a leptonica Pix), so every format the reader accepts can be shown.
const chunk = (type, data) => {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
};
function pagePicture(M, bytes, maxWidth = 1300) {
  const ptr = M._malloc(bytes.length);
  try {
    M.HEAPU8.set(bytes, ptr);
    const pix = M._pixReadMem(ptr, bytes.length);
    if (!pix) return null;
    // struct Pix: w, h, d, spp, wpl, refcount, xres, yres, informat, special, text, colormap, data
    const [w, h, d, , wpl, , , , , , , cmap, data] = new Uint32Array(M.HEAPU8.buffer, pix, 13);
    if (cmap || ![1, 8, 32].includes(d) || !w || !h) return null;
    const words = new Uint32Array(M.HEAPU8.buffer, data, wpl * h);
    const s = Math.max(1, Math.ceil(w / maxWidth)), W = Math.floor(w / s), H = Math.floor(h / s);
    const raw = Buffer.alloc((W + 1) * H);
    const value = d === 1 ? (x, y) => (words[y * wpl + (x >>> 5)] >>> (31 - (x & 31))) & 1 ? 0 : 255
      : d === 8 ? (x, y) => (words[y * wpl + (x >>> 2)] >>> (24 - 8 * (x & 3))) & 255
      : (x, y) => { const v = words[y * wpl + x]; return ((v >>> 24) * 77 + ((v >>> 16) & 255) * 150 + ((v >>> 8) & 255) * 29) >> 8; };
    for (let y = 0; y < H; y++) {
      raw[y * (W + 1)] = 0;
      for (let x = 0; x < W; x++) {
        let sum = 0;
        for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) sum += value(x * s + i, y * s + j);
        raw[y * (W + 1) + 1 + x] = Math.round(sum / (s * s));
      }
    }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0;
    return {width: w, height: h, scale: s, png: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))])};
  } catch { return null; } finally { M._free(ptr); }
}

const dir = fileURLToPath(new URL('../vendor/tesseract/', import.meta.url));
try {
  const Core = createRequire(import.meta.url)(dir + 'tesseract-core-simd-lstm.cjs');
  const M = await Core({locateFile: f => dir + f, print: () => {}, printErr: () => {}});
  M.FS.writeFile('/eng.traineddata', gunzipSync(readFileSync(dir + 'eng.traineddata.gz')));
  const api = new M.TessBaseAPI();
  if (api.Init('/', 'eng', 1, null)) throw new Error('The reader could not start.');
  api.SetVariable('preserve_interword_spaces', '0');
  for (const {page, file} of workerData.pages) {
    M.FS.writeFile('/input', file);
    if (api.SetImageFile(1, 0)) { parentPort.postMessage({page, text: '', confidence: 0, lines: [], why: 'The page image could not be opened.'}); continue; }
    api.SetPageSegMode(3);
    api.Recognize(null);
    // Words with their confidence and place on the page (in the page's own
    // pixels), grouped into lines, so doubtful values can be marked and the
    // review screen can point at where each value was read.
    const lines = [];
    let key = null;
    for (const row of api.GetTSVText(0).split('\n')) {
      const c = row.split('\t');
      if (c[0] !== '5' || !c[11]) continue;
      const k = c.slice(2, 5).join('.');
      if (k !== key) { lines.push({words: []}); key = k; }
      lines.at(-1).words.push({text: c[11], confidence: Math.round(Number(c[10])), box: c.slice(6, 10).map(Number)});
    }
    const union = ws => { const x = Math.min(...ws.map(w => w.box[0])), y = Math.min(...ws.map(w => w.box[1])); return [x, y, Math.max(...ws.map(w => w.box[0] + w.box[2])) - x, Math.max(...ws.map(w => w.box[1] + w.box[3])) - y]; };
    const picture = pagePicture(M, file);
    parentPort.postMessage({
      page, text: api.GetUTF8Text(), confidence: api.MeanTextConf(),
      lines: lines.map(l => ({text: l.words.map(w => w.text).join(' '), confidence: Math.min(...l.words.map(w => w.confidence)), box: union(l.words), words: l.words})),
      width: picture?.width, height: picture?.height, picture: picture?.png,
    });
    api.Clear();
  }
  api.End();
  parentPort.postMessage({done: true});
} catch (e) {
  parentPort.postMessage({error: e.message || String(e)});
}
