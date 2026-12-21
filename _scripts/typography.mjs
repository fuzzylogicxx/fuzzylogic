// Report typography that could be better in posts, and fix it when asked. It changes
// nothing without --apply.
//
//   npm run typography                  every post
//   npm run typography -- --recent 20   the 20 newest posts
//   npm run typography -- path/to.md    particular files
//   npm run typography -- --summary     totals only
//   npm run typography -- --quotes      also list quote marks to swap
//   npm run typography -- --apply       fix apostrophes, dashes and ellipses
//   npm run typography -- --apply --quotes
//                                       the above, and put single quotes outside double

import {readdir, readFile, writeFile} from 'node:fs/promises';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {applyFixes, audit, auditQuotes, describe} from '../_lib/audit-typography.mjs';

const {values, positionals} = parseArgs({
  options: {
    recent: {type: 'string'},
    summary: {type: 'boolean'},
    quotes: {type: 'boolean'},
    apply: {type: 'boolean'},
  },
  allowPositionals: true,
});

const root = fileURLToPath(new URL('..', import.meta.url));
const posts = join(root, 'content/posts');

async function postFiles() {
  if (positionals.length) return positionals;
  const names = (await readdir(posts)).filter((name) => name.endsWith('.md'));
  const dated = await Promise.all(
    names.map(async (name) => {
      const file = join(posts, name);
      const date = (await readFile(file, 'utf8')).match(/^date: *['"]?([\d-]+)/m)?.[1];
      return {file, date: date ?? name};
    }),
  );
  dated.sort((a, b) => b.date.localeCompare(a.date));
  return dated.slice(0, Number(values.recent) || dated.length).map(({file}) => file);
}

const totals = new Map();
const files = await postFiles();
let changedFiles = 0;

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const punctuation = audit(source);
  // Quote marks are judged as they will be once curled
  const curled = applyFixes(source, punctuation);
  const quotes = auditQuotes(curled);

  if (values.apply) {
    const fixed = values.quotes ? applyFixes(curled, quotes) : curled;
    if (fixed === source) continue;
    await writeFile(file, fixed);
    changedFiles += 1;
    continue;
  }

  const findings = [...punctuation, ...quotes];
  if (findings.some(({check}) => !check)) changedFiles += 1;
  for (const finding of findings) {
    const key = `${finding.check ? 'check' : 'fix  '}  ${finding.rule}`;
    const total = totals.get(key) ?? {count: 0, files: new Set()};
    total.count += 1;
    total.files.add(file);
    totals.set(key, total);
  }

  // There are too many quote marks to list by default
  const listed = [
    ...punctuation.map((finding) => [source, finding]),
    ...(values.quotes ? quotes.map((finding) => [curled, finding]) : []),
  ];
  if (values.summary || !listed.length) continue;
  console.log(`\n${relative(root, file)}`);
  for (const [text, finding] of listed) {
    const {line, before, after} = describe(text, finding);
    const kind = finding.check ? 'check' : 'fix';
    console.log(`  ${line}  ${kind}: ${finding.rule}`);
    console.log(`      ${before}`);
    if (!finding.check) console.log(`    > ${after}`);
  }
}

if (values.apply) {
  console.log(`Changed ${changedFiles} of ${files.length} files.`);
} else {
  console.log(`\nLooked at ${files.length} files. Fixes are in ${changedFiles} of them.`);
  for (const [key, {count, files}] of [...totals].sort()) {
    console.log(`  ${key}: ${count} in ${files.size} files`);
  }
  console.log('Nothing has been changed.');
}
