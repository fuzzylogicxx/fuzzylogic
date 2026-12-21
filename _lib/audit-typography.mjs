// Find places in a post's markdown where the typography could be better. Each finding
// has a position, and a replacement where the fix is safe to make without judgement.

import markdownIt from 'markdown-it';

// Protected characters are swapped for one of these, which keeps every position the same
const OPAQUE = '\u0001'; // stands in for a word, such as inline code or a web address
const HIDDEN = '\u0002'; // markup that reads as if it were not there, such as a tag

const PROTECTED = [
  [/^---\n[\s\S]*?\n---(?=\n|$)/g, HIDDEN], // front matter
  [/<!--[\s\S]*?-->/g, HIDDEN],
  [/\{%-?\s*(raw|highlight)\b[\s\S]*?\{%-?\s*end\1\s*-?%\}/g, HIDDEN],
  [/<(pre|code|script|style|svg|kbd|samp)\b[\s\S]*?<\/\1>/gi, OPAQUE],
  [/(`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])*?(?<!`)\1(?!`)/g, OPAQUE], // inline code
  [/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|\{[^{}\n]*\}/g, HIDDEN], // Nunjucks and {.class}
  [/^ {0,3}\[[^\]\n]+\]:.*$/gm, HIDDEN], // link definitions
  // A link's address, along with the quotes around any title, which is prose
  [/\]\([^()\s]*(?:\([^()\s]*\)[^()\s]*)*(?:\s+["'](?=[^\n]*["']\)))?/g, HIDDEN],
  [/["']\)/g, HIDDEN],
  [/<https?:[^>\s]*>|https?:\/\/[^\s)<>\]]+/g, OPAQUE],
  [/<\/?[a-zA-Z][^<>]*>/g, HIDDEN],
  [/[\w-]+=(["“”][^"“”\n]*["“”]|['‘’][^'‘’\n]*['‘’])/g, OPAQUE], // name="value" typed as text
  [/^[ \t|:*_-]+$/gm, HIDDEN], // rules, setext underlines and table dividers
  [/[*_[\]]/g, HIDDEN],
];

const blank = (text, mark) => text.replace(/[^\n]/g, mark);

export function mask(source) {
  // Let markdown-it find the code blocks, fenced or indented
  const lines = source.split('\n');
  for (const token of markdownIt({html: true}).parse(source, {})) {
    if (token.type !== 'fence' && token.type !== 'code_block') continue;
    for (let i = token.map[0]; i < token.map[1]; i++) {
      lines[i] = blank(lines[i], HIDDEN);
    }
  }
  return PROTECTED.reduce(
    (text, [pattern, mark]) => text.replace(pattern, (match) => blank(match, mark)),
    lines.join('\n'),
  );
}

// Words that start with an apostrophe, which looks like an opening quote mark
const ELISION = /^(?:\d\ds?(?![\p{L}\p{N}])|(?:til|till|em|n|cause|bout|tis|twas)\b)/iu;
const OPENS_AFTER = /^[\s([{\u2014\u2013\u2018\u201c/-]?$/u;

// Curl straight quotes. Direction comes from the character before, ignoring markup.
function quotes(text, add) {
  let before = '';
  let open = {"'": 0, '"': 0};
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '\n' && text[i + 1] === '\n') open = {"'": 0, '"': 0};
    if (char === HIDDEN) continue;
    if (char !== "'" && char !== '"') {
      before = char;
      continue;
    }
    const after = text.slice(i + 1).replaceAll(HIDDEN, '');
    const single = char === "'";
    const opening = OPENS_AFTER.test(before) && /^[^\s]/.test(after);
    let replacement;
    if (opening && !(single && ELISION.test(after))) {
      replacement = single ? '‘' : '“';
      open[char] += 1;
    } else if (/\d/.test(before) && !open[char] && !/^\p{L}/u.test(after)) {
      // A measurement, such as 12" or 5'
      add('measurement', i, 1, single ? '′' : '″', {check: true});
      before = char;
      continue;
    } else {
      replacement = single ? '’' : '”';
      // An apostrophe inside a word closes nothing
      if (open[char] && !/^\p{L}/u.test(after)) open[char] -= 1;
    }
    add(single ? 'apostrophe or single quote' : 'double quote', i, 1, replacement);
    before = replacement;
  }
}

// Each rule is a pattern and, where the fix is safe, its replacement
const RULES = [
  ['ellipsis', /(?<!\.)\.\.\.(?!\.)/g, {replacement: '…'}],
  ['double hyphen', /(?<=\S[ \t])--{1,2}(?=\s)/g, {replacement: '–'}],
  [
    'double hyphen, no spaces',
    /(?<=[\p{L}\p{N}.,!?’”])--(?=[\p{L}‘“])/gu,
    {replacement: ' – '},
  ],
  ['hyphens used as a list', /^[ \t]*--{1,2}(?=[ \t])/gm, {check: true}],
  ['spaced hyphen', /(?<=[^\s|-] )-(?= [^\s|-])/g, {replacement: '–'}],
  ['number range', /(?<![\p{L}\p{N}./-])\d+-\d+(?![\p{L}\p{N}./-])/gu, {check: true}],
  [
    'multiplication sign',
    /(?<![\p{L}\p{N}])\d+ ?x ?\d+(?![\p{L}\p{N}])/gu,
    {check: true},
  ],
  ['fraction', /(?<![\p{N}/.])[1-9]\/(?:[2-9]|10)(?![\p{N}/])/gu, {check: true}],
  ['chemical formula', /\b(?:H2O|CO2|O2|N2|CH4|C\d+H\d+[A-Z\d]*)\b/g, {check: true}],
];

export function audit(source) {
  const text = mask(source);
  const findings = [];
  const add = (rule, index, length, replacement, {check = false} = {}) =>
    findings.push({rule, index, length, replacement, check});

  quotes(text, add);
  for (const [rule, pattern, {replacement, check}] of RULES) {
    for (const match of text.matchAll(pattern)) {
      add(rule, match.index, match[0].length, replacement ?? null, {check});
    }
  }
  return findings.sort((a, b) => a.index - b.index);
}

export const applyFixes = (source, findings) =>
  findings
    .filter(({check}) => !check)
    .reduceRight(
      (text, {index, length, replacement}) =>
        text.slice(0, index) + replacement + text.slice(index + length),
      source,
    );

// Where each paragraph, heading or list item starts and ends
function blocks(source) {
  const found = [];
  let start = 0;
  let offset = 0;
  for (const line of source.split('\n')) {
    const content = line.replace(/^[ \t]*(?:>[ \t]*)*/, '');
    if (!content || /^(?:[-+*]|\d+\.|#{1,6}|\|)[ \t]/.test(content)) {
      found.push([start, offset]);
      start = offset;
    }
    offset += line.length + 1;
  }
  found.push([start, offset]);
  return found;
}

// A closing single quote, as opposed to an apostrophe within or starting a word
const CLOSER = /’(?![\p{L}\p{N}])/gu;
const count = (text, pattern) => text.match(pattern)?.length ?? 0;

// Single quotes go outside and double quotes inside. This expects curly quotes, so
// apply the other fixes first. A pair is only swapped when there is no doubt about it.
export function auditQuotes(source) {
  const text = mask(source);
  const findings = [];
  const add = (rule, index, replacement) =>
    findings.push({rule, index, length: 1, replacement, check: replacement === null});

  for (const [start, end] of blocks(source)) {
    const block = text.slice(start, end);
    const marks = [...block.matchAll(/[“”]/g)];
    if (!marks.length) continue;
    // A quotation running over several paragraphs, for one, has unmatched marks
    if (marks.length % 2 || marks.some(([mark], i) => mark !== '“”'[i % 2])) {
      add('unmatched double quote', start + marks[0].index, null);
      continue;
    }
    for (let i = 0; i < marks.length; i += 2) {
      const open = marks[i].index;
      const close = marks[i + 1].index;
      const before = block.slice(0, open);
      const opened = count(before, /‘/g);
      // Already inside single quotes, so double is right
      if (opened > count(before, CLOSER)) continue;

      const inside = block.slice(open + 1, close);
      const nested = [...inside.matchAll(new RegExp(`‘|${CLOSER.source}`, 'gu'))];
      const hasNested = inside.includes('‘');
      if (hasNested && nested.map(([mark]) => mark).join('') !== '‘’') {
        add('nested quotes', start + open, null);
        continue;
      }
      add('double quotes to single', start + open, '‘');
      add('double quotes to single', start + close, '’');
      if (!hasNested) continue;
      add('single quotes to double', start + open + 1 + nested[0].index, '“');
      add('single quotes to double', start + open + 1 + nested[1].index, '”');
    }
  }
  return findings.sort((a, b) => a.index - b.index);
}

// The line a finding is on, and the text around it before and after the fix
export function describe(source, {index, length, replacement}) {
  const start = Math.max(source.lastIndexOf('\n', index - 1) + 1, index - 30);
  const newline = source.indexOf('\n', index);
  const end = Math.min(newline === -1 ? source.length : newline, index + length + 30);
  const before = source.slice(start, end);
  const after =
    replacement === null
      ? null
      : source.slice(start, index) + replacement + source.slice(index + length, end);
  return {line: source.slice(0, index).split('\n').length, before, after};
}
