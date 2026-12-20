import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {siteDir} from './helpers/site-paths.mjs';

// A cascade layer's priority is fixed by its first mention, so the order statement
// has to come before any other CSS on the page. Nested 11ty layouts, such as post.njk,
// add CSS (like the Prism theme) to the bundle before base.njk does, so the statement
// must not be part of the bundle.
const order =
  'thirdparty-weak,base,layouts,links,components,utilities,thirdparty-protected';

function htmlFiles(dir) {
  return fs
    .readdirSync(dir, {recursive: true})
    .filter((file) => file.endsWith('.html'))
    .map((file) => path.join(dir, file));
}

test('every page declares the layer order before any other CSS', () => {
  let checked = 0;
  for (const file of htmlFiles(siteDir)) {
    const css = fs.readFileSync(file, 'utf8').match(/<style>([\s\S]*?)<\/style>/)?.[1];
    if (!css?.includes('@layer')) continue;
    const first = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim()
      .match(/^@layer\s+([^;{]+);/)?.[1];
    assert.equal(
      first?.replace(/\s/g, ''),
      order,
      `${path.relative(siteDir, file)} does not start with the layer order`,
    );
    checked++;
  }
  assert.ok(checked, 'Expected at least one page with layered CSS');
});
