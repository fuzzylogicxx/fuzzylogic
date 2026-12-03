import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import matter from 'gray-matter';

// posts.11tydata.js derives postType from the first front matter tag, so the first
// tag must be the type. Drafts are included so a post can't be published untyped.
const POST_TYPES = ['note', 'link', 'entry'];
const postsDir = path.join(import.meta.dirname, '..', 'content', 'posts');

const posts = fs
  .readdirSync(postsDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const {data} = matter(fs.readFileSync(path.join(postsDir, file), 'utf8'));
    const tags = Array.isArray(data.tags) ? data.tags : [];
    const hasLinkTarget =
      typeof data.linkTarget === 'string' && data.linkTarget.trim() !== '';
    return {file, tags, hasLinkTarget};
  });

const failing = (predicate) => posts.filter(predicate).map((post) => post.file);

test('there are posts to check', () => {
  assert.ok(posts.length > 0, `no posts found in ${postsDir}`);
});

test('every post has a type (note, link or entry) as its first tag', () => {
  assert.deepEqual(
    failing((post) => !POST_TYPES.includes(post.tags[0])),
    [],
  );
});

test('a type tag appears only in first position', () => {
  assert.deepEqual(
    failing((post) => post.tags.slice(1).some((tag) => POST_TYPES.includes(tag))),
    [],
  );
});

test('link posts have a linkTarget, and only link posts do', () => {
  assert.deepEqual(
    failing((post) => post.tags[0] === 'link' && !post.hasLinkTarget),
    [],
  );
  assert.deepEqual(
    failing((post) => post.tags[0] !== 'link' && post.hasLinkTarget),
    [],
  );
});
