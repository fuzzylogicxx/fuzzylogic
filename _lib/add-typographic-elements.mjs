// Shared by the markdown-it rules that wrap words in an element at build time, such as
// acronyms and ordinals.

// Web addresses typed as plain text, which must stay as they are
const URL = /(https?:\/\/\S+)/;

// Split a text token around each match, putting each match in an element
function wrapMatches(token, Token, {pattern, tag, className}) {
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
    for (const match of part.matchAll(pattern)) {
      addText(pending + part.slice(end, match.index));
      pending = '';
      const open = new Token(`${tag}_open`, tag, 1);
      open.attrSet('class', className);
      tokens.push(open);
      addText(match[0]);
      tokens.push(new Token(`${tag}_close`, tag, -1));
      end = match.index + match[0].length;
    }
    pending += part.slice(end);
  });
  addText(pending);
  return tokens;
}

// Add a core rule that wraps every match of `pattern` in <tag class="className">, except
// inside the elements named in `skip` (a regular expression alternation, such as 'a|em')
export function wrapText(md, ruleName, {pattern, tag, className, skip}) {
  const skipTag = new RegExp(`<(/?)(?:${skip})(?![\\w-])[^>]*?(/?)>`, 'gi');
  const skipName = new RegExp(`^(?:${skip})$`);

  // How many skipped elements a piece of raw HTML opens, less how many it closes
  const htmlDepth = (html) => {
    let depth = 0;
    for (const [, closing, selfClosing] of html
      .replace(/<!--[\s\S]*?-->/g, '')
      .matchAll(skipTag)) {
      if (closing) depth -= 1;
      else if (!selfClosing) depth += 1;
    }
    return depth;
  };

  md.core.ruler.push(ruleName, (state) => {
    // Counts both markdown and raw HTML elements, across the whole document, as raw
    // HTML can open in one block and close in a later one
    let skipping = 0;

    for (const block of state.tokens) {
      if (block.type === 'html_block') skipping += htmlDepth(block.content);
      else if (skipName.test(block.tag)) skipping += block.nesting;

      if (block.type !== 'inline') continue;

      block.children = block.children.flatMap((token) => {
        if (token.type === 'html_inline') skipping += htmlDepth(token.content);
        else if (skipName.test(token.tag)) skipping += token.nesting;

        return token.type === 'text' && !skipping
          ? wrapMatches(token, state.Token, {pattern, tag, className})
          : [token];
      });
    }
  });
}
