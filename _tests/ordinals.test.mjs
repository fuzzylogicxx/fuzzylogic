import assert from 'node:assert/strict';
import test from 'node:test';
import markdownIt from 'markdown-it';
import {ordinals} from '../_lib/ordinals.mjs';
import {smallCaps} from '../_lib/small-caps.mjs';

const md = markdownIt({html: true}).use(smallCaps).use(ordinals);
const ordinal = (text) => `<span class="u-ordinal">${text}</span>`;
const wrapped = (markdown) =>
  [...md.render(markdown).matchAll(/<span class="u-ordinal">(.*?)<\/span>/g)].map(
    ([, text]) => text,
  );

test('ordinals are wrapped', () => {
  assert.equal(md.render('The 1st.'), `<p>The ${ordinal('1st')}.</p>\n`);
  assert.deepEqual(wrapped('2nd, 3rd, 21st-century and 100th'), [
    '2nd',
    '3rd',
    '21st',
    '100th',
  ]);
});

test('headings, italics and blockquotes are wrapped too', () => {
  assert.deepEqual(wrapped('## 1st\n\n_2nd_\n\n> 3rd'), ['1st', '2nd', '3rd']);
});

test('code, web addresses and other words are left alone', () => {
  for (const markdown of [
    '`1st`',
    '```\n1st\n```',
    '<code>1st</code>',
    'https://a.com/1st',
    'first, 1s, x1st, 4thought',
  ]) {
    assert.deepEqual(wrapped(markdown), [], markdown);
  }
});

test('works alongside small caps', () => {
  assert.equal(
    md.render('1st RSS'),
    `<p>${ordinal('1st')} <abbr class="u-smallcaps">RSS</abbr></p>\n`,
  );
});
