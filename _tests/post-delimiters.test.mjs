import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import matter from 'gray-matter';

// Eleventy splits excerpts on <!-- excerpt -->, so a bare --- in a post body is
// never a delimiter. Under a line of text it turns that line into a heading, and
// elsewhere it draws a stray rule. Use <!-- excerpt --> to mark an excerpt.
const postsDir = path.join(import.meta.dirname, '..', 'content', 'posts');

// The lines of a post body that sit outside fenced code, each with its line number.
function bodyLines(body) {
  const lines = body.split('\n');
  let fence = null;
  const out = [];
  lines.forEach((line, index) => {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      return;
    }
    if (!fence) out.push({number: index + 1, line});
  });
  return out;
}

const posts = fs
  .readdirSync(postsDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => ({
    file,
    lines: bodyLines(matter(fs.readFileSync(path.join(postsDir, file), 'utf8')).content),
  }));

const offending = (pattern) =>
  posts.flatMap(({file, lines}) =>
    lines.filter(({line}) => pattern.test(line)).map(({number}) => `${file}:${number}`),
  );

test('no post body has a --- line (use <!-- excerpt --> to mark an excerpt)', () => {
  assert.deepEqual(offending(/^ {0,3}-{3,}\s*$/), []);
});

test('no post body underlines a heading with === (use # headings)', () => {
  assert.deepEqual(offending(/^ {0,3}={2,}\s*$/), []);
});
