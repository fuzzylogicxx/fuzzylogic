import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {siteDir} from './helpers/site-paths.mjs';

const read = (file) => fs.readFileSync(path.join(siteDir, 'feed', file), 'utf8');

test('the feed loads its preview script, and the site publishes that script', () => {
  assert.match(read('feed.xml'), /<script src="pretty-atom-feed\.js"/);
  assert.ok(read('pretty-atom-feed.js'));
});

// Browsers are removing XSLT, and show an error on a feed that still uses it.
test('the feed does not use an XSLT stylesheet', () => {
  assert.doesNotMatch(read('feed.xml'), /<\?xml-stylesheet/);
});
