import markdownItAttrs from 'markdown-it-attrs';
import markdownItImplicitFigures from 'markdown-it-implicit-figures';
import {imageShapes} from './image-shapes.mjs';
import {ordinals} from './ordinals.mjs';
import {smallCaps} from './small-caps.mjs';

// The markdown-it plugins that every post's markdown goes through. Eleventy's own
// markdown (eleventy.config.js) and the `md` filter for excerpts (_config/filters.js)
// both call this, so that the two always produce the same HTML.
//
// The order matters:
// 1. 'markdown-it-attrs' turns a trailing `{.class}` into a class on the image and
//    removes that text. 'markdown-it-implicit-figures' only creates a <figure> when an
//    image is alone in its paragraph, so any leftover `{.class}` text would stop it
//    doing so.
// 2. imageShapes adds a class describing each image's shape, and swaps in cropped
//    copies where needed. It reads the classes that attrs has added.
// 3. smallCaps and ordinals wrap words. They work on text alone, so their position
//    matters less.
export function configureMarkdownItPlugins(md, images) {
  return md
    .use(markdownItAttrs)
    .use(markdownItImplicitFigures, {figcaption: 'title'})
    .use(imageShapes, images)
    .use(smallCaps)
    .use(ordinals);
}
