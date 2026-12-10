import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {siteDir} from './helpers/site-paths.mjs';

// An icon-only link needs its name outside the icon: anything inside an
// aria-hidden svg is hidden from screen readers too.
test('every primary navigation link has an accessible name', () => {
  const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
  const nav = html.match(/<nav [^>]*class="primary-navigation">[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav, 'Expected a primary navigation on the home page');
  for (const [link, content] of nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    const name = content
      .replace(/<svg\b[^>]*aria-hidden="true"[\s\S]*?<\/svg>/g, '')
      .replace(/<[^>]*>/g, '')
      .trim();
    assert.ok(name, `Link has no accessible name: ${link}`);
  }
});
