import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {siteDir} from './helpers/site-paths.mjs';

// Guards the BEM conventions for posts:
// - post__* elements and post--* modifiers only appear inside a .post block
// - CSS styles the BEM classes, never the microformat classes, so the microformats
//   can change without breaking the layout

const cssFile = path.join(import.meta.dirname, '..', 'css', 'index.css');
const readPage = (...parts) => fs.readFileSync(path.join(siteDir, ...parts), 'utf8');

// The first post page in the build, found by its post block.
function firstPostPagePath() {
  const postsDir = path.join(siteDir, 'posts');
  const slug = fs
    .readdirSync(postsDir, {withFileTypes: true})
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .find((name) => {
      const file = path.join(postsDir, name, 'index.html');
      return (
        fs.existsSync(file) && /<article class="post /.test(fs.readFileSync(file, 'utf8'))
      );
    });
  assert.ok(slug, 'Expected the build to contain at least one post page');
  return path.join('posts', slug, 'index.html');
}

const pages = {
  'home page': () => readPage('index.html'),
  'post list': () => readPage('posts', 'index.html'),
  'post page': () => readPage(firstPostPagePath()),
};

for (const [name, load] of Object.entries(pages)) {
  test(`${name}: post elements and modifiers are inside a post block`, () => {
    const html = load();
    const outsideArticles = html.replace(
      /<article class="post [^>]*>[\s\S]*?<\/article>/g,
      '',
    );
    const stray = outsideArticles.match(/class="[^"]*\bpost__[^"]*"/g) ?? [];
    assert.deepEqual(stray, [], 'post__ classes found outside an article.post block');

    const modifiers = [...html.matchAll(/class="([^"]*\bpost--[^"]*)"/g)].map(
      (m) => m[1],
    );
    for (const value of modifiers) {
      assert.ok(
        value.split(/\s+/).includes('post'),
        `"${value}" has a post-- modifier without the post block class`,
      );
    }
  });
}

// An entry's name and permalink are each declared once. A second p-name would be
// the "Continue reading" text, and a second u-url a duplicate permalink.
for (const [name, file] of [
  ['home page', ['index.html']],
  ['post list', ['posts', 'index.html']],
]) {
  test(`${name}: each entry has at most one p-name and one u-url`, () => {
    const articles = readPage(...file).match(
      /<article class="post post--summary[\s\S]*?<\/article>/g,
    );
    assert.ok(articles?.length, 'Expected list entries on the page');
    for (const article of articles) {
      const entry = article.match(/<a [^>]*href="([^"]*)"/)?.[1] ?? 'unknown entry';
      assert.ok(
        (article.match(/\bp-name\b/g) ?? []).length <= 1,
        `${entry} has more than one p-name`,
      );
      assert.ok(
        (article.match(/\bu-url\b/g) ?? []).length <= 1,
        `${entry} has more than one u-url`,
      );
    }
  });
}

// An untitled note gets an h1 like "Note: 3 Dec 2026, 10:12" for readers. That text
// is not the post's name, so it must not be marked as one.
test('post pages mark only real titles as p-name and headline', () => {
  const postsDir = path.join(siteDir, 'posts');
  for (const entry of fs.readdirSync(postsDir, {withFileTypes: true})) {
    const file = path.join(postsDir, entry.name, 'index.html');
    if (!entry.isDirectory() || !fs.existsSync(file)) continue;
    const h1 = fs
      .readFileSync(file, 'utf8')
      .match(/<h1 class="post__title[^"]*"[^>]*>Note: /)?.[0];
    if (h1) {
      assert.ok(
        !/p-name|itemprop="headline"/.test(h1),
        `${entry.name} marks an invented note name`,
      );
    }
  }
});

test('CSS selectors use BEM classes, not microformat classes', () => {
  const css = fs.readFileSync(cssFile, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const microformatClass =
    /(?<![\w-])\.(h-(?:entry|feed|card)|p-[a-z-]+|e-[a-z-]+|dt-[a-z-]+|u-(?:url|uid|photo))(?![\w-])/g;
  const found = [...new Set([...css.matchAll(microformatClass)].map((m) => m[0]))];
  assert.deepEqual(
    found,
    [],
    'Style the BEM class and leave microformat classes to parsers',
  );
});
