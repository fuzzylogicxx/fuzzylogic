import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import test from 'node:test';
import markdownIt from 'markdown-it';
import {smallCaps} from '../_lib/small-caps.mjs';

const md = markdownIt({html: true}).use(smallCaps);
const abbr = (text) => `<abbr class="u-smallcaps">${text}</abbr>`;
const wrapped = (markdown) =>
  [...md.render(markdown).matchAll(/<abbr class="u-smallcaps">(.*?)<\/abbr>/g)].map(
    ([, text]) => text,
  );

test('acronyms of three or more capitals are wrapped', () => {
  assert.equal(md.render('Use CSS, not UK.'), `<p>Use ${abbr('CSS')}, not UK.</p>\n`);
  assert.deepEqual(wrapped('HTML5, GOV.UK, WAI-ARIA and ITCSS.'), [
    'HTML5',
    'GOV.UK',
    'WAI',
    'ARIA',
    'ITCSS',
  ]);
});

test('a plural "s" stays outside', () => {
  assert.equal(md.render('APIs'), `<p>${abbr('API')}s</p>\n`);
});

test('mixed-case words and short acronyms are left alone', () => {
  assert.deepEqual(wrapped('DRYer, iOS, JavaScript, W3C, UK, CSSÉ'), []);
});

test('links and bold text are wrapped, but web addresses are not', () => {
  assert.deepEqual(wrapped('[MDN](/x) and **RSS**'), ['MDN', 'RSS']);
  assert.deepEqual(wrapped('<https://a.com/CSS> or https://a.com/SVG'), []);
});

test('headings, code, italics and blockquotes are skipped', () => {
  for (const markdown of [
    '## CSS',
    '`CSS`',
    '```\nCSS\n```',
    '_CSS_',
    '> CSS',
    '<abbr title="x">CSS</abbr>',
    '<cite>CSS</cite>',
  ]) {
    assert.deepEqual(wrapped(markdown), [], markdown);
  }
});

test('raw HTML that spans several blocks is skipped until it closes', () => {
  assert.deepEqual(wrapped('<blockquote>\n\nCSS\n\n</blockquote>\n\nSVG'), ['SVG']);
  assert.deepEqual(wrapped('<pre>\n\nCSS\n\n</pre>\n\nSVG'), ['SVG']);
});

test('posts leave acronyms to the build rather than a bare <abbr>', async () => {
  const dir = new URL('../content/posts/', import.meta.url);
  for (const file of await readdir(dir)) {
    if (!file.endsWith('.md')) continue;
    const post = await readFile(new URL(file, dir), 'utf8');
    // Code samples may well show a bare <abbr>
    const prose = post.replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
    assert.doesNotMatch(prose, /<abbr>/, file);
  }
});
