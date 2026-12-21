import assert from 'node:assert/strict';
import test from 'node:test';
import {applyFixes, audit, auditQuotes} from '../_lib/audit-typography.mjs';

const fix = (source) => applyFixes(source, audit(source));
const swap = (source) => applyFixes(source, auditQuotes(source));
const rules = (source) => audit(source).map(({rule}) => rule);

test('quotes and apostrophes are curled', () => {
  assert.equal(fix(`It's 'very "good"', isn't it?`), 'It’s ‘very “good”’, isn’t it?');
  assert.equal(fix(`The '90s, rock 'n' roll`), 'The ’90s, rock ’n’ roll');
  assert.equal(fix(`*'Yes'* and \`x\`'s`), '*‘Yes’* and `x`’s');
});

test('dashes and ellipses', () => {
  assert.equal(fix('a -- b, c - d, e... f--g'), 'a – b, c – d, e… f – g');
});

test('code, markup, addresses and front matter are left alone', () => {
  for (const source of [
    "---\ntitle: It's -- here...\n---",
    "`it's`",
    "```\nit's\n```",
    "    it's indented code",
    "<pre>\nit's\n</pre>",
    '<a href="x" title="it\'s">y</a>',
    "<!-- it's -->",
    "{% set a = 'b' %}",
    '![x](/a.jpg){.u-wide data-a="b"}',
    "[x](https://a.com/it's...)",
    'https://a.com/a--b',
    '## tabindex="-1"',
    'use var(--accent) here',
    '-- a sub-point\n--- another',
    '- item\n- item\n\n---\n\n| a |\n| - |',
  ]) {
    assert.equal(fix(source), source, source);
  }
});

test('a figure title is curled, but not the quotes around it', () => {
  assert.equal(fix(`![a](/b.jpg "It's here")`), `![a](/b.jpg "It’s here")`);
});

test('measurements are only flagged', () => {
  assert.equal(fix('A 12" single'), 'A 12" single');
  assert.deepEqual(rules('A 12" single'), ['measurement']);
  assert.equal(fix('"Route 66"'), '“Route 66”');
});

test('things that need judgement are flagged', () => {
  assert.deepEqual(rules('pages 10-12, 2x4, 1/2 and CO2'), [
    'number range',
    'multiplication sign',
    'fraction',
    'chemical formula',
  ]);
  assert.deepEqual(rules('2026-12-20'), []);
});

test('single quotes go outside and double inside', () => {
  assert.equal(swap('a “b” c “d”'), 'a ‘b’ c ‘d’');
  assert.equal(swap('“He said ‘no’ to me”'), '‘He said “no” to me’');
  assert.equal(swap('“It’s the users’ choice”'), '‘It’s the users’ choice’');
  assert.equal(swap('‘I can’t say “no”’'), '‘I can’t say “no”’');
});

test('doubtful quotes are left alone', () => {
  for (const source of [
    '“A quotation over\n\n two paragraphs”',
    '“the ‘users’ choice’”',
    '`“code”`',
    '<a title=“x”>y</a>',
  ]) {
    assert.equal(swap(source), source, source);
  }
});
