// JSON.parse checks syntax but silently discards earlier duplicate properties.
// After parsing, walk just the object boundaries and quoted tokens in the
// original text. An object key is a string followed by a colon. Escaped and
// literal spellings of a key must compare equal. No recursive descent needed.
export function parseUniqueJson(raw) {
  const value = JSON.parse(raw);
  const objects = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '{') objects.push(new Set());
    if (raw[i] === '}') objects.pop();
    if (raw[i] !== '"') continue;
    const start = i++;
    while (raw[i] !== '"') {
      if (raw[i] === '\\') i++;
      i++;
    }
    let next = i + 1;
    while (' \r\n\t'.includes(raw[next])) next++;
    if (raw[next] !== ':') continue;
    const key = JSON.parse(raw.slice(start, i + 1));
    const keys = objects.at(-1);
    if (keys.has(key)) throw new SyntaxError('duplicate JSON property');
    keys.add(key);
  }
  return value;
}
