// Finds the scanned page images inside a PDF and turns each into a file that
// the OCR engine can read. Office actions from the USPTO are scans: one
// black-and-white image per page, usually CCITT Group 4 or Flate. This is
// not a general PDF reader. It reads plain and compressed object streams,
// follows the page tree in order, and takes the largest image on each page.
// Anything it cannot read is reported for that page, never guessed.
import {inflateSync} from 'node:zlib';

const limit = 80e6; // pixels in one page image

class Lexer {
  constructor(buf, at = 0) { this.b = buf; this.i = at; }
  ws() {
    const b = this.b;
    for (;;) {
      while (this.i < b.length && (b[this.i] <= 32)) this.i++;
      if (b[this.i] === 37) { while (this.i < b.length && b[this.i] !== 10 && b[this.i] !== 13) this.i++; continue; }
      return;
    }
  }
  value() {
    this.ws();
    const b = this.b, c = b[this.i];
    if (c === 60 && b[this.i + 1] === 60) {
      this.i += 2; const d = {};
      for (;;) {
        this.ws();
        if (b[this.i] === 62 && b[this.i + 1] === 62) { this.i += 2; return d; }
        if (this.i >= b.length) throw new Error('Unfinished dictionary');
        const k = this.value();
        if (!k || k.name === undefined) throw new Error('Bad dictionary key');
        d[k.name] = this.value();
      }
    }
    if (c === 91) {
      this.i++; const a = [];
      for (;;) { this.ws(); if (b[this.i] === 93) { this.i++; return a; } if (this.i >= b.length) throw new Error('Unfinished array'); a.push(this.value()); }
    }
    if (c === 47) {
      let j = ++this.i;
      while (j < b.length && b[j] > 32 && !'/[]<>(){}%'.includes(String.fromCharCode(b[j]))) j++;
      const name = b.latin1Slice(this.i, j).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
      this.i = j; return {name};
    }
    if (c === 40) {
      let depth = 1, j = this.i + 1; const out = [];
      while (j < b.length && depth) {
        const x = b[j++];
        if (x === 92) { const y = b[j++]; out.push({110: 10, 114: 13, 116: 9, 98: 8, 102: 12}[y] ?? y); continue; }
        if (x === 40) depth++; else if (x === 41 && !--depth) break;
        out.push(x);
      }
      this.i = j; return {string: Buffer.from(out).latin1Slice()};
    }
    if (c === 60) { const j = b.indexOf(62, this.i); if (j < 0) throw new Error('Unfinished string'); const s = b.latin1Slice(this.i + 1, j); this.i = j + 1; return {string: Buffer.from(s.replace(/\s/g, ''), 'hex').latin1Slice()}; }
    let j = this.i;
    while (j < b.length && b[j] > 32 && !'/[]<>(){}%'.includes(String.fromCharCode(b[j]))) j++;
    const word = b.latin1Slice(this.i, j); this.i = j;
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null' || word === '') return null;
    const n = Number(word);
    if (Number.isFinite(n)) {
      // "12 0 R" is a reference.
      const save = this.i;
      const m = /^\s+(\d+)\s+R(?![A-Za-z])/.exec(b.latin1Slice(this.i, Math.min(b.length, this.i + 24)));
      if (Number.isInteger(n) && m) { this.i = save + m[0].length; return {ref: n}; }
      return n;
    }
    return {word};
  }
}

export function readPdf(buf) {
  buf = Buffer.from(buf);
  if (buf.latin1Slice(0, Math.min(1024, buf.length)).indexOf('%PDF-') < 0) throw new Error('This is not a PDF.');
  const text = buf.latin1Slice();
  if (/\/Encrypt\b/.test(text)) throw new Error('This PDF is encrypted, so it cannot be read here.');
  const objects = new Map();
  for (const m of text.matchAll(/(?<![\d.])(\d+)\s+(\d+)\s+obj\b/g)) {
    try {
      const lx = new Lexer(buf, m.index + m[0].length);
      const value = lx.value();
      lx.ws();
      let stream;
      if (buf.latin1Slice(lx.i, Math.min(buf.length, lx.i + 6)) === 'stream') {
        let s = lx.i + 6;
        if (buf[s] === 13) s++;
        if (buf[s] === 10) s++;
        stream = {start: s};
      }
      objects.set(Number(m[1]), {value, stream}); // a later copy wins
    } catch { /* a damaged object is skipped */ }
  }
  const get = v => { for (let n = 0; v && v.ref !== undefined && n < 32; n++) v = objects.get(v.ref)?.value; return v; };
  const bytesOf = o => {
    if (!o?.stream) return null;
    let len = get(o.value.Length);
    if (!Number.isInteger(len) || len < 0 || o.stream.start + len > buf.length || !/^\s*endstream/.test(buf.latin1Slice(o.stream.start + len, Math.min(buf.length, o.stream.start + len + 12)))) {
      const end = text.indexOf('endstream', o.stream.start);
      len = (end < 0 ? buf.length : end) - o.stream.start;
      while (len > 0 && (buf[o.stream.start + len - 1] === 10 || buf[o.stream.start + len - 1] === 13)) len--;
    }
    return buf.subarray(o.stream.start, o.stream.start + len);
  };
  // Objects kept inside compressed object streams.
  for (const [, o] of [...objects]) {
    if (o.value?.Type?.name !== 'ObjStm') continue;
    try {
      const data = decode(bytesOf(o), o.value, get).data;
      const n = get(o.value.N), first = get(o.value.First);
      const head = new Lexer(data); const pairs = [];
      for (let k = 0; k < n; k++) pairs.push([head.value(), head.value()]);
      for (const [num, off] of pairs) {
        if (objects.has(num) && !objects.get(num).inStream) continue;
        try { objects.set(num, {value: new Lexer(data, first + off).value(), inStream: true}); } catch { /* skipped */ }
      }
    } catch { /* skipped */ }
  }
  return {objects, get, bytesOf};
}

function decode(bytes, dict, get) {
  let data = bytes;
  const filters = [get(dict.Filter)].flat().filter(Boolean).map(f => get(f).name);
  const parms = [get(dict.DecodeParms)].flat().map(get);
  for (const [k, f] of filters.entries()) {
    if (f === 'FlateDecode') {
      try { data = inflateSync(data); } catch { data = inflateSync(data, {finishFlush: 2}); }
      data = unpredict(data, parms[k] || {}, get);
    } else return {data, rest: filters.slice(k), parms: parms[k] || {}};
  }
  return {data, rest: [], parms: {}};
}

function unpredict(data, p, get) {
  const pred = get(p.Predictor) || 1;
  if (pred < 10) return data;
  const colors = get(p.Colors) || 1, bpc = get(p.BitsPerComponent) || 8, cols = get(p.Columns) || 1;
  const bpp = Math.max(1, Math.ceil(colors * bpc / 8)), row = Math.ceil(colors * bpc * cols / 8);
  const out = Buffer.alloc(Math.floor(data.length / (row + 1)) * row);
  let prev = Buffer.alloc(row);
  for (let r = 0, i = 0; i + row < data.length + 1 && r * row < out.length; r++) {
    const type = data[i++], cur = out.subarray(r * row, r * row + row);
    for (let x = 0; x < row; x++) {
      const raw = data[i + x], a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = raw;
      if (type === 1) v = raw + a; else if (type === 2) v = raw + b; else if (type === 3) v = raw + ((a + b) >> 1);
      else if (type === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      cur[x] = v & 255;
    }
    i += row; prev = cur;
  }
  return out;
}

// A one-strip TIFF around fax data, which the OCR engine reads directly.
export function faxTiff(data, w, h, {k = -1, minIsBlack = false, align = false} = {}) {
  const photometric = minIsBlack ? 1 : 0; // see the note in imageFile
  const tags = [[256, 4, w], [257, 4, h], [258, 3, 1], [259, 3, k < 0 ? 4 : 3], [262, 3, photometric], [273, 4, 0], [277, 3, 1], [278, 4, h], [279, 4, data.length]];
  if (k >= 0) tags.push([292, 4, (k > 0 ? 1 : 0) | (align ? 4 : 0)]);
  tags.sort((a, b) => a[0] - b[0]);
  const ifd = 8, n = tags.length, at = ifd + 2 + n * 12 + 4;
  const b = Buffer.alloc(at + data.length);
  b.write('II', 0); b.writeUInt16LE(42, 2); b.writeUInt32LE(ifd, 4); b.writeUInt16LE(n, ifd);
  tags.forEach(([t, type, v], i) => {
    const o = ifd + 2 + i * 12;
    b.writeUInt16LE(t, o); b.writeUInt16LE(type, o + 2); b.writeUInt32LE(1, o + 4);
    if (t === 273) v = at;
    if (type === 3) b.writeUInt16LE(v, o + 8); else b.writeUInt32LE(v, o + 8);
  });
  Buffer.from(data).copy(b, at);
  return b;
}

function colorSpace(cs, get) {
  cs = get(cs);
  const name = cs?.name || get(cs?.[0])?.name;
  if (['DeviceGray', 'CalGray', 'G'].includes(name)) return {n: 1};
  if (['DeviceRGB', 'CalRGB', 'RGB'].includes(name)) return {n: 3};
  if (['DeviceCMYK', 'CMYK'].includes(name)) return {n: 4};
  if (name === 'ICCBased') return {n: get(get(cs[1])?.N) || 1};
  if (name === 'Indexed' || name === 'I') {
    const base = colorSpace(cs[1], get), hival = get(cs[2]);
    let table = get(cs[3]);
    table = table?.string !== undefined ? Buffer.from(table.string, 'latin1') : table?.bytes || Buffer.alloc(0);
    return {n: 1, indexed: {base: base.n, hival, table}};
  }
  return {n: 0, name};
}

// Turns one image XObject into {file, kind}, or {why} when it cannot.
export function imageFile(pdf, ref) {
  const {get, bytesOf, objects} = pdf;
  const o = ref?.ref !== undefined ? objects.get(ref.ref) : null;
  const d = o?.value;
  if (!d) return {why: 'image not found'};
  const w = get(d.Width), h = get(d.Height);
  if (!(w > 0 && h > 0) || w * h > limit) return {why: 'image size not readable'};
  if (get(d.ImageMask)) return {why: 'mask image'};
  const {data, rest, parms} = decode(bytesOf(o), d, get);
  const decodeArr = (get(d.Decode) || []).map(get);
  const flip = decodeArr[0] === 1 && decodeArr[1] === 0;
  if (rest[0] === 'CCITTFaxDecode') {
    // Fax data codes black runs as 1. In a PDF, BlackIs1 false (the default)
    // with a gray image shows those runs as black only when Decode is [1 0];
    // the TIFF says the same thing with its photometric tag.
    const p = parms || {};
    const minIsBlack = Boolean(get(p.BlackIs1)) !== flip;
    const cols = get(p.Columns) || 1728, rows = get(p.Rows) || h;
    return {kind: 'fax', width: cols, height: rows, file: faxTiff(data, cols, rows, {k: get(p.K) ?? 0, minIsBlack, align: Boolean(get(p.EncodedByteAlign))})};
  }
  if (rest[0] === 'DCTDecode') return {kind: 'jpeg', width: w, height: h, file: Buffer.from(data)};
  if (rest.length) return {why: rest[0] + ' images are not supported yet'};
  const bpc = get(d.BitsPerComponent) || 8;
  if (![1, 2, 4, 8].includes(bpc)) return {why: bpc + '-bit images are not supported'};
  const cs = colorSpace(d.ColorSpace, get);
  if (!cs.n) return {why: (cs.name || 'unknown') + ' colour space not supported'};
  const comps = cs.indexed ? 1 : cs.n, row = Math.ceil(w * comps * bpc / 8);
  if (data.length < row * h) return {why: 'image data is shorter than its size'};
  const sample = (r, x, c) => {
    const bit = (x * comps + c) * bpc, byte = data[r * row + (bit >> 3)];
    if (bpc === 8) return byte;
    return (byte >> (8 - bpc - (bit & 7))) & ((1 << bpc) - 1);
  };
  const max = (1 << Math.min(bpc, 8)) - 1;
  if (bpc === 1 && !cs.indexed && cs.n === 1) {
    // PBM uses 1 for black; a PDF gray image uses 0 for black unless flipped.
    const head = Buffer.from(`P4\n${w} ${h}\n`, 'latin1'), out = Buffer.alloc(row * h);
    for (let r = 0; r < h; r++) for (let x = 0; x < row; x++) out[r * row + x] = flip ? data[r * row + x] : ~data[r * row + x] & 255;
    if (w % 8) { const mask = (0xff << (8 - w % 8)) & 255; for (let r = 0; r < h; r++) out[r * row + row - 1] &= mask; }
    return {kind: 'bitonal', width: w, height: h, file: Buffer.concat([head, out])};
  }
  // Everything else becomes 8-bit gray.
  const out = Buffer.alloc(w * h);
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) {
    let g;
    if (cs.indexed) {
      const i = Math.min(sample(r, x, 0), cs.indexed.hival), t = cs.indexed.table, n = cs.indexed.base;
      g = n === 3 ? (t[i * 3] * 0.299 + t[i * 3 + 1] * 0.587 + t[i * 3 + 2] * 0.114) : n === 4 ? 255 - Math.min(255, t[i * 4] * 0.3 + t[i * 4 + 1] * 0.59 + t[i * 4 + 2] * 0.11 + t[i * 4 + 3]) : t[i];
    } else if (cs.n === 1) g = sample(r, x, 0) * 255 / max;
    else if (cs.n === 3) g = (sample(r, x, 0) * 0.299 + sample(r, x, 1) * 0.587 + sample(r, x, 2) * 0.114) * 255 / max;
    else g = 255 - Math.min(255, (sample(r, x, 0) * 0.3 + sample(r, x, 1) * 0.59 + sample(r, x, 2) * 0.11 + sample(r, x, 3)) * 255 / max);
    out[r * w + x] = flip && !cs.indexed ? 255 - g : g;
  }
  return {kind: 'gray', width: w, height: h, file: Buffer.concat([Buffer.from(`P5\n${w} ${h}\n255\n`, 'latin1'), out])};
}

// The pages in reading order, each with its largest image ready for OCR.
export function pageImages(bytes) {
  const pdf = readPdf(bytes), {get, objects} = pdf;
  let root = null;
  for (const m of Buffer.from(bytes).latin1Slice().matchAll(/\/Root\s+(\d+)\s+\d+\s+R/g)) root = {ref: Number(m[1])};
  let catalog = get(root);
  if (catalog?.Type?.name !== 'Catalog') catalog = [...objects.values()].map(o => o.value).findLast(v => v?.Type?.name === 'Catalog');
  if (!catalog) throw new Error('This PDF has no page list.');
  const pages = [];
  const walk = (node, inherited, depth) => {
    node = get(node);
    if (!node || depth > 40 || pages.length > 500) return;
    const res = get(node.Resources) ?? inherited;
    if (node.Type?.name === 'Pages' || node.Kids) { for (const kid of get(node.Kids) || []) walk(kid, res, depth + 1); return; }
    pages.push(res);
  };
  walk(catalog.Pages, null, 0);
  return pages.map((res, i) => {
    const found = [];
    const look = (resources, depth) => {
      const xo = get(get(resources)?.XObject) || {};
      for (const ref of Object.values(xo)) {
        const v = get(ref);
        if (v?.Subtype?.name === 'Image') found.push(ref);
        else if (v?.Subtype?.name === 'Form' && depth < 3) look(v.Resources, depth + 1);
      }
    };
    look(res, 0);
    const hasText = Boolean(get(get(res)?.Font));
    if (!found.length) return {page: i + 1, why: hasText ? 'a text page with no scanned image' : 'no image on this page', hasText};
    const sized = found.map(ref => ({ref, area: (get(get(ref).Width) || 0) * (get(get(ref).Height) || 0)})).sort((a, b) => b.area - a.area);
    try { return {page: i + 1, hasText, ...imageFile(pdf, sized[0].ref)}; } catch (e) { return {page: i + 1, why: 'image could not be decoded (' + e.message + ')'}; }
  });
}
