// Wrap acronyms in <abbr class="u-smallcaps">, so that runs of capitals don't shout in
// the middle of a sentence.

import {wrapText} from './add-typographic-elements.mjs';

// Three or more capitals, possibly with digits (HTML5) or dotted parts (GOV.UK). A plural
// "s" stays outside the match (APIs), as small caps would otherwise turn it into a capital.
const ACRONYM =
  /(?<![\p{L}\p{N}_])(?=(?:\d*[A-Z]){3})[A-Z0-9]+(?:\.[A-Z]{2,})*(?=s?(?![\p{L}\p{N}_]))/gu;

// Leave acronyms alone inside these. Code must stay as typed, the italic font has no small
// caps (and blockquotes are italic too), headings use a different font, and a hand-written
// <abbr> already says what it wants.
const SKIP =
  'abbr|address|blockquote|cite|code|dfn|em|h[1-6]|i|kbd|pre|samp|script|style|svg|var';

export function smallCaps(md) {
  wrapText(md, 'small_caps', {
    pattern: ACRONYM,
    tag: 'abbr',
    className: 'u-smallcaps',
    skip: SKIP,
  });
}
