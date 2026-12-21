// Wrap acronyms in <abbr class="u-smallcaps">, so that runs of capitals don't shout in
// the middle of a sentence.

// Three or more capitals, possibly with digits (HTML5) or dotted parts (GOV.UK). A plural
// "s" stays outside the match (APIs), as small caps would otherwise turn it into a capital.
const ACRONYM =
  /(?<![\p{L}\p{N}_])(?=(?:\d*[A-Z]){3})[A-Z0-9]+(?:\.[A-Z]{2,})*(?=s?(?![\p{L}\p{N}_]))/gu;

// Web addresses typed as plain text, which must stay as they are
const URL = /(https?:\/\/\S+)/;

// Leave acronyms alone inside these. Code must stay as typed, the italic font has no small
// caps (and blockquotes are italic too), headings use a different font, and a hand-written
// <abbr> already says what it wants.
const SKIP =
  'abbr|address|blockquote|cite|code|dfn|em|h[1-6]|i|kbd|pre|samp|script|style|svg|var';
const SKIP_TAG = new RegExp(`<(/?)(?:${SKIP})(?![\\w-])[^>]*?(/?)>`, 'gi');
const SKIP_NAME = new RegExp(`^(?:${SKIP})$`);

// How many skipped elements a piece of raw HTML opens, less how many it closes
function htmlDepth(html) {
  let depth = 0;
  for (const [, closing, selfClosing] of html
    .replace(/<!--[\s\S]*?-->/g, '')
    .matchAll(SKIP_TAG)) {
    if (closing) depth -= 1;
    else if (!selfClosing) depth += 1;
  }
  return depth;
}

// Split a text token into text and <abbr> tokens
function wrapAcronyms(token, Token) {
  const tokens = [];
  const addText = (content) => {
    if (!content) return;
    const text = new Token('text', '', 0);
    text.content = content;
    tokens.push(text);
  };

  let pending = '';
  token.content.split(URL).forEach((part, index) => {
    // split() puts the captured web addresses at the odd positions
    if (index % 2) {
      pending += part;
      return;
    }
    let end = 0;
    for (const match of part.matchAll(ACRONYM)) {
      addText(pending + part.slice(end, match.index));
      pending = '';
      const open = new Token('abbr_open', 'abbr', 1);
      open.attrSet('class', 'u-smallcaps');
      tokens.push(open);
      addText(match[0]);
      tokens.push(new Token('abbr_close', 'abbr', -1));
      end = match.index + match[0].length;
    }
    pending += part.slice(end);
  });
  addText(pending);
  return tokens;
}

export function smallCaps(md) {
  md.core.ruler.push('small_caps', (state) => {
    // Counts both markdown and raw HTML elements, across the whole document, as raw
    // HTML can open in one block and close in a later one
    let skipping = 0;

    for (const block of state.tokens) {
      if (block.type === 'html_block') skipping += htmlDepth(block.content);
      else if (SKIP_NAME.test(block.tag)) skipping += block.nesting;

      if (block.type !== 'inline') continue;

      block.children = block.children.flatMap((token) => {
        if (token.type === 'html_inline') skipping += htmlDepth(token.content);
        else if (SKIP_NAME.test(token.tag)) skipping += token.nesting;

        return token.type === 'text' && !skipping
          ? wrapAcronyms(token, state.Token)
          : [token];
      });
    }
  });
}
