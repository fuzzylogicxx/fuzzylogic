// Wrap ordinals (1st, 2nd) in <span class="u-ordinal">. The class is a hook for styling
// them: its rule in css/index.css is commented out, so for now they look like other text.

import {wrapText} from './add-typographic-elements.mjs';

const ORDINAL = /(?<![\p{L}\p{N}_])\d+(?:st|nd|rd|th)(?![\p{L}\p{N}_])/gu;

// Leave ordinals alone only where text must stay as typed
const SKIP = 'code|kbd|pre|samp|script|style|svg|var';

export function ordinals(md) {
  wrapText(md, 'ordinals', {
    pattern: ORDINAL,
    tag: 'span',
    className: 'u-ordinal',
    skip: SKIP,
  });
}
