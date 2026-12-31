// One layout for every letter, used by the preview, the printed PDF, the
// drafting studio and the Word file, so a letter looks the same wherever it
// is opened. The letter text stays plain (it is what the user edits); this
// reads its parts by what they are: letterhead, date, delivery line,
// privilege legend, address block, Re: block, salutation, body, closing,
// enclosures and copies.
import {inlineRuns} from './document.js';

const legendLine = /^\*\*[^*]*\b(?:PRIVILEGED|CONFIDENTIAL)\b[^*]*\*\*$/i;
const reLine = /^\*\*Re:\s*(.*?)\*\*\s*$/;
const greeting = /^(?:Dear|To)\b.*[:,]$/;
const valediction = /^(?:Very truly yours|Sincerely(?: yours)?|Yours (?:faithfully|sincerely|truly)|Best regards|Kind regards|Regards|Respectfully(?: submitted)?),$/i;
const dateLike = /^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|\d{4}-\d\d-\d\d|\[[^\]]*date[^\]]*\])$/i;
const tailLine = /^(Enclosures?|Attachments?|cc|bcc|Encl\.):\s*(.*)$/i;
const sendWords = /^(?:By |Via |Uploaded )/;

// Splits a Re: line into the lines of the Re: block. Templates separate the
// parts with "; ", and the subject from the identifiers with ", " before a
// number or "filed".
export function reParts(text) {
  return String(text).split(/;\s+/).map(s => s.trim()).filter(Boolean)
    .flatMap((part, i) => i ? [part] : part.split(/,\s+(?=(?:US|U\.S\.|European|PCT|International|Class(?:es)?\b|“))|\s+in\s+(?=(?:US|U\.S\.|European|PCT)\s)|(?<=”),\s+/));
}

// Groups body lines into blocks: headings, paragraphs, lists and term
// lists (a bullet list whose items start with a bold term and a colon, such
// as key dates, becomes a two-column table).
export function bodyBlocks(lines) {
  const out = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { out.push({type: 'gap'}); continue; }
    let m;
    if ((m = /^#{1,2} (.*)$/.exec(line))) out.push({type: 'heading', text: m[1]});
    else if ((m = /^\s*[-*•] (.*)$/.exec(line))) {
      const prev = out.at(-1);
      const item = {text: m[1]}, term = /^\*\*(.+?)\*\*:\s*(.*)$/.exec(m[1]) || /^\*\*(.+?):\*\*\s*(.*)$/.exec(m[1]);
      if (term) Object.assign(item, {term: term[1], rest: term[2]});
      if (prev?.type === 'list') prev.items.push(item); else out.push({type: 'list', items: [item]});
    } else if ((m = /^\s*(\d{1,3})[.)] (.*)$/.exec(line))) {
      const prev = out.at(-1);
      if (prev?.type === 'numbered') prev.items.push({text: m[2]}); else out.push({type: 'numbered', start: Number(m[1]), items: [{text: m[2]}]});
    } else if ((m = /^> ?(.*)$/.exec(line))) out.push({type: 'quote', text: m[1]});
    else out.push({type: 'p', text: line});
  }
  // A list with a term on most items reads best as a table.
  for (const b of out) if (b.type === 'list' && b.items.filter(i => i.term).length >= Math.max(2, Math.ceil(b.items.length / 2))) b.type = 'terms';
  return out.filter((b, i, all) => b.type !== 'gap' || (all[i - 1] && all[i - 1].type !== 'gap'));
}

export function letterLayout(text) {
  const lines = String(text).split('\n').slice(0, 3000).map(l => l.replace(/\s+$/, ''));
  const at = re => lines.findIndex(l => re.test(l));
  const legend = at(legendLine), re = at(reLine), hello = at(greeting);
  const start = hello >= 0 ? hello : re >= 0 ? re + 1 : legend >= 0 ? legend + 1 : 0;
  const out = {head: null, date: '', send: '', legend: legend >= 0 ? lines[legend].slice(2, -2) : '', to: [], re: [], salutation: '', body: [], closing: null, tail: [], after: []};
  // Everything before the legend (or the Re: line), in blank-separated groups:
  // the letterhead, then the date and delivery line, then (in letters with no
  // legend) the recipient's address.
  const groups = [];
  for (const l of lines.slice(0, legend >= 0 ? legend : (re >= 0 ? re : 0))) {
    if (!l) { if (groups.at(-1)?.length) groups.push([]); continue; }
    if (!groups.length) groups.push([]);
    groups.at(-1).push(l);
  }
  const parts = groups.filter(g => g.length);
  const dated = parts.findIndex(g => g.some(l => dateLike.test(l) || sendWords.test(l)));
  const headGroup = dated > 0 ? parts[0] : dated < 0 && parts.length > 1 ? parts[0] : null;
  if (headGroup) {
    const firm = /^\*\*(.+)\*\*$/.exec(headGroup[0]);
    out.head = {firm: firm ? firm[1] : headGroup[0], lines: headGroup.slice(1)};
  }
  if (dated >= 0) {
    const g = [...parts[dated]];
    if (g.length && sendWords.test(g.at(-1))) out.send = g.pop();
    out.date = g.join(' ');
  }
  const rest = parts.slice(Math.max(dated, headGroup ? 0 : -1) + 1);
  if (legend < 0) out.to = rest.flat();
  if (legend >= 0) out.to = lines.slice(legend + 1, re >= 0 ? re : start).filter(Boolean).filter(l => !greeting.test(l));
  if (re >= 0) {
    out.re = reParts(reLine.exec(lines[re])[1]);
    // Lines straight after the Re: line, before a blank, belong to it.
    for (let i = re + 1; i < lines.length && lines[i] && !greeting.test(lines[i]); i++) out.re.push(...reParts(lines[i].replace(/^\*\*|\*\*$/g, '')));
  }
  if (hello >= 0) out.salutation = lines[hello];
  const bodyStart = hello >= 0 ? hello + 1 : start;
  const close = lines.findIndex((l, i) => i >= bodyStart && valediction.test(l));
  let bodyEnd = close >= 0 ? close : lines.length;
  const tailAt = lines.findIndex((l, i) => i >= (close >= 0 ? close : bodyStart) && tailLine.test(l));
  if (close < 0 && tailAt >= 0) bodyEnd = tailAt;
  out.body = bodyBlocks(lines.slice(bodyStart, bodyEnd));
  if (close >= 0) {
    const sig = lines.slice(close + 1, tailAt >= 0 ? tailAt : lines.length);
    out.closing = {valediction: lines[close], rule: sig.some(l => /^_{5,}$/.test(l)), lines: sig.filter(l => l && !/^_{5,}$/.test(l))};
  }
  // Enclosures and copies run until a blank line; anything after them (an
  // acceptance block, say) is laid out as ordinary body text.
  if (tailAt >= 0) {
    let i = tailAt;
    for (; i < lines.length && lines[i]; i++) { const m = tailLine.exec(lines[i]); if (m) out.tail.push({label: m[1], text: m[2]}); else out.tail.at(-1).text += '\n' + lines[i]; }
    out.after = bodyBlocks(lines.slice(i));
  }
  return out;
}

// ---------- HTML (preview, print and the drafting studio) ----------

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
export function inlineHtml(text) {
  return inlineRuns(text).map(r => {
    let s = esc(r.text).replace(/\[([^\]\n]+)\]/g, '<mark>[$1]</mark>');
    if (r.bold) s = '<b>' + s + '</b>';
    if (r.italic) s = '<i>' + s + '</i>';
    return s;
  }).join('');
}

const capital = s => String(s).replace(/^[a-z]/, c => c.toUpperCase());

export function letterHtml(text, {notes = []} = {}) {
  const L = letterLayout(text), t = inlineHtml;
  const block = b => b.type === 'heading' ? `<h3>${t(b.text)}</h3>`
    : b.type === 'p' ? `<p>${t(b.text)}</p>`
    : b.type === 'quote' ? `<blockquote>${t(b.text)}</blockquote>`
    : b.type === 'list' ? `<ul>${b.items.map(i => `<li>${t(i.text)}</li>`).join('')}</ul>`
    : b.type === 'numbered' ? `<ol start="${b.start}">${b.items.map(i => `<li>${t(i.text)}</li>`).join('')}</ol>`
    : b.type === 'terms' ? `<table class="terms">${b.items.map(i => i.term ? `<tr><th>${t(i.term)}</th><td>${t(capital(i.rest))}</td></tr>` : `<tr><td colspan="2" class="note">${t(i.text)}</td></tr>`).join('')}</table>`
    : '';
  // The last paragraph goes with the closing, so a page never starts with "Very truly yours,".
  const lastText = Math.max(0, L.body.findLastIndex(b => b.type !== 'gap'));
  const head = L.head ? `<header class="lh"><div class="firm">${t(L.head.firm)}</div><div class="addr">${L.head.lines.map(t).join('<br>')}</div></header>` : '';
  return `${notes.length ? `<div class="pnote" role="note"><b>Note for you, not printed or sent.</b> ${notes.map(esc).join(' ')}</div>` : ''}<article class="letter">${head}
   ${L.date || L.send ? `<div class="meta">${L.date ? `<div>${t(L.date)}</div>` : ''}${L.send ? `<div class="sc">${t(L.send)}</div>` : ''}</div>` : ''}
   ${L.legend ? `<div class="legend">${t(L.legend)}</div>` : ''}
   ${L.to.length ? `<div class="to">${L.to.map(t).join('<br>')}</div>` : ''}
   ${L.re.length ? `<table class="re"><tr><td>Re:</td><td>${L.re.map(t).join('<br>')}</td></tr></table>` : ''}
   ${L.salutation ? `<p>${t(L.salutation)}</p>` : ''}
   ${(L.closing ? L.body.slice(0, lastText) : L.body).map(block).join('')}
   ${L.closing ? `<div class="keep">${L.body.slice(lastText).map(block).join('')}<div class="closing"><p>${t(L.closing.valediction)}</p>${L.closing.rule ? '<div class="sigspace"></div>' : ''}<p>${L.closing.lines.map(t).join('<br>')}</p></div></div>` : ''}
   ${L.tail.map(x => `<p class="tail">${t(x.label)}: ${t(x.text).replace(/\n/g, '<br>')}</p>`).join('')}
   ${L.after.length ? `<section class="after">${L.after.map(block).join('')}</section>` : ''}
  </article>`;
}
