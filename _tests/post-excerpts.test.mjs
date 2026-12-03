import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import matter from 'gray-matter';

// Post lists show the text before <!-- excerpt --> with a "Continue reading" link
// (see postslist.njk). A long entry needs one, or the whole post prints in the
// list, and so does any long post with subheadings, or its structure gets squeezed
// into a list item. Drafts are skipped because they are unfinished.
const MARKER = '<!-- excerpt -->';
const LONG_POST_WORDS = 300;
const MAX_EXCERPT_WORDS = 200;
const postsDir = path.join(import.meta.dirname, '..', 'content', 'posts');

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;

// Offset of the first subheading (## to ######, or an h2 to h6 element) outside
// fenced code, or -1 if there is none.
function firstSubheadingOffset(body) {
  let offset = 0;
  let fence = null;
  for (const line of body.split('\n')) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
    } else if (!fence && /^(#{2,6}\s+\S|<h[2-6][\s>])/.test(line)) {
      return offset;
    }
    offset += line.length + 1;
  }
  return -1;
}

const posts = fs
  .readdirSync(postsDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const {data, content} = matter(fs.readFileSync(path.join(postsDir, file), 'utf8'));
    const markerOffset = content.indexOf(MARKER);
    return {
      file,
      isEntry: Array.isArray(data.tags) && data.tags[0] === 'entry',
      draft: data.draft === true,
      words: wordCount(content),
      headingOffset: firstSubheadingOffset(content),
      markerOffset,
      excerptWords: markerOffset < 0 ? 0 : wordCount(content.slice(0, markerOffset)),
    };
  })
  .filter((post) => !post.draft);

const failing = (predicate) => posts.filter(predicate).map((post) => post.file);

test('a long entry, or a long post with subheadings, has an excerpt', () => {
  assert.deepEqual(
    failing(
      (post) =>
        post.words > LONG_POST_WORDS &&
        (post.isEntry || post.headingOffset >= 0) &&
        post.markerOffset < 0,
    ),
    [],
  );
});

test('an excerpt ends before the first subheading', () => {
  assert.deepEqual(
    failing(
      (post) =>
        post.markerOffset >= 0 &&
        post.headingOffset >= 0 &&
        post.markerOffset > post.headingOffset,
    ),
    [],
  );
});

test('an excerpt is short', () => {
  assert.deepEqual(
    failing((post) => post.excerptWords > MAX_EXCERPT_WORDS),
    [],
  );
});
