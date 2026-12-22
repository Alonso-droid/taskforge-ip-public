// Shared plain-text draft grammar. The studio preview (web/studio.js) and the
// Word export (src/office.js) both read drafts through these functions, so
// what you see in the preview is what Word receives.
//
//   # Heading        ## Subheading
//   - item  * item   1. item  1) item
//   > quoted text (claim language, a passage from a reference)
//   **bold**  *italic*
// Blank lines only separate paragraphs. Everything else is a paragraph.

export function docBlocks(text) {
  const blocks = [];
  let list = 0;
  for (const raw of String(text).split('\n').slice(0, 3000)) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if (!line.trim()) { blocks.push({type: 'blank'}); continue; }
    if ((m = /^(#{1,2}) (.*)$/.exec(line))) blocks.push({type: m[1].length === 1 ? 'h1' : 'h2', text: m[2]});
    else if ((m = /^\s*[-*•] (.*)$/.exec(line))) blocks.push({type: 'bullet', text: m[1], level: /^\s{2,}/.test(line) ? 1 : 0});
    else if ((m = /^\s*(\d{1,3})[.)] (.*)$/.exec(line))) {
      const prev = blocks.findLast(b => b.type !== 'blank');
      if (prev?.type !== 'number') list++;
      blocks.push({type: 'number', text: m[2], list, start: Number(m[1])});
    }
    else if ((m = /^> ?(.*)$/.exec(line))) blocks.push({type: 'quote', text: m[1]});
    else blocks.push({type: 'p', text: line});
  }
  return blocks;
}

// Splits a line into styled runs: [{text, bold, italic}].
export function inlineRuns(line) {
  const runs = [];
  for (const part of String(line).split(/(\*\*[^*\n]+?\*\*)/).filter(Boolean)) {
    if (/^\*\*[^*\n]+\*\*$/.test(part)) { runs.push({text: part.slice(2, -2), bold: true}); continue; }
    for (const piece of part.split(/(?<![*\w])(\*[^*\s][^*\n]*?\*)(?![*\w])/).filter(Boolean))
      runs.push(/^\*[^*\n]+\*$/.test(piece) ? {text: piece.slice(1, -1), italic: true} : {text: piece});
  }
  return runs;
}

// Long-form date used on memos, e.g. "December 19, 2026".
export const memoDate = (d = new Date()) => d.toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'});

// Spreadsheet column letters: 0 -> A, 25 -> Z.
export const column = j => String.fromCharCode(65 + j);

// Slides are separated by a line holding only ---. The first line is the heading.
export function slideParts(text) {
  return String(text).split(/^---[ \t]*$/m).map(s => {
    const [heading = '', ...body] = s.trim().split('\n');
    return {heading, body: body.map(line => {
      const m = /^(\s*)[-*•] (.*)$/.exec(line);
      return m ? {text: m[2], level: m[1].length >= 2 ? 1 : 0} : {text: line.trim(), level: 0, plain: !line.trim()};
    })};
  });
}
