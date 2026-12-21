import assert from 'node:assert/strict';
import test from 'node:test';
import markdownIt from 'markdown-it';
import {configureMarkdownItPlugins} from '../_lib/markdown-plugins.mjs';

const images = new Map([
  ['/img/wide.jpg', {shape: 'landscape', croppedUrl: '/img/cropped/wide.jpg'}],
]);
const md = configureMarkdownItPlugins(markdownIt(), images);

test('a class on a lone image keeps its figure and caption', () => {
  const html = md.render('![Alt](/img/wide.jpg "A caption"){.img-uncropped}');
  assert.match(html, /^<figure>/);
  assert.match(html, /<figcaption>A caption<\/figcaption>/);
});

test('a class in curly brackets goes on the paragraph', () => {
  assert.equal(md.render('Hello\n{.intro}'), '<p class="intro">Hello</p>\n');
});

test('images get a shape class from imageShapes', () => {
  assert.match(md.render('![Alt](/img/wide.jpg)'), /class="img-landscape img-cropped"/);
});
