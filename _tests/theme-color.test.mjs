import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {siteDir} from './helpers/site-paths.mjs';

// A meta tag cannot read a custom property, so the page colour is written twice.
const tokens = path.join(import.meta.dirname, '..', 'css', 'tokens.css');

test('the theme-color meta tag matches --color-light', (t) => {
  const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
  const meta = html.match(/<meta name="theme-color" content="([^"]*)"/)?.[1];
  if (!meta) return t.skip('The theme-color meta tag is switched off');
  const token = fs.readFileSync(tokens, 'utf8').match(/--color-light:\s*([^;]+);/)?.[1];
  assert.ok(token, 'Expected --color-light in css/tokens.css');
  assert.equal(meta, token);
});
