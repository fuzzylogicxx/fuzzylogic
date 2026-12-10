import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// A CSS unicode escape starts with one backslash. With a question mark or a doubled
// backslash instead, the code prints on the page as literal text.
const cssDir = path.join(import.meta.dirname, '..', 'css');

test('CSS strings have no mangled unicode escapes', () => {
  for (const file of fs.readdirSync(cssDir).filter((name) => name.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(cssDir, file), 'utf8');
    const found = css.match(/(\?|\\\\)[0-9A-F]{4}/g) ?? [];
    assert.deepEqual(found, [], `${file} has a broken unicode escape`);
  }
});
