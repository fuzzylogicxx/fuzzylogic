// Show the feed as a readable page when someone opens it in a browser.
// Feed readers ignore this script and read the XML.
//
// I used an XSLT stylesheet for this until browsers started removing XSLT.
// This follows the approach in the Eleventy base blog:
// https://github.com/11ty/eleventy-base-blog/blob/main/content/feed/pretty-atom-feed.js

const HTML = 'http://www.w3.org/1999/xhtml';
const ATOM = 'http://www.w3.org/2005/Atom';

// https://commons.wikimedia.org/wiki/File:Feed-icon.svg
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" aria-hidden="true">
  <linearGradient x1="0.085" y1="0.085" x2="0.915" y2="0.915" id="feed-gradient">
    <stop offset="0" stop-color="#E3702D"/><stop offset="0.1071" stop-color="#EA7D31"/>
    <stop offset="0.3503" stop-color="#F69537"/><stop offset="0.5" stop-color="#FB9E3A"/>
    <stop offset="0.7016" stop-color="#EA7C31"/><stop offset="0.8866" stop-color="#DE642B"/>
    <stop offset="1" stop-color="#D95B29"/>
  </linearGradient>
  <rect width="256" height="256" rx="55" fill="#CC5D15"/>
  <rect width="246" height="246" rx="50" x="5" y="5" fill="#F49C52"/>
  <rect width="236" height="236" rx="47" x="10" y="10" fill="url(#feed-gradient)"/>
  <circle cx="68" cy="189" r="24" fill="#FFF"/>
  <path d="M160 213h-34a82 82 0 0 0-82-82v-34a116 116 0 0 1 116 116z" fill="#FFF"/>
  <path d="M184 213A140 140 0 0 0 44 73V38a175 175 0 0 1 175 175z" fill="#FFF"/>
</svg>`;

const CSS = `
body { max-inline-size: 45rem; margin: 2rem auto; padding-inline: 1rem; font-family: system-ui, sans-serif; line-height: 1.5; color: #24292e; background: #fff; }
a { color: #0366d6; }
h1, h2, h3 { line-height: 1.25; }
h1 svg { inline-size: 1.2em; block-size: 1.2em; margin-inline-end: 0.25em; vertical-align: text-bottom; }
h3 { margin-block-end: 0; }
.notice { padding: 0.25em 0.5em; background: #fff5b1; }
.date { color: #586069; }
`;

// Make an HTML element. An XML document would otherwise make plain XML elements.
function h(name, attributes = {}, ...children) {
  const element = document.createElementNS(HTML, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  element.append(...children);
  return element;
}

function children(parent, name) {
  return [...parent.children].filter(
    (el) => el.namespaceURI === ATOM && el.localName === name,
  );
}

function text(parent, name) {
  return children(parent, name)[0]?.textContent ?? '';
}

function entryItem(entry) {
  const href = children(entry, 'link')[0]?.getAttribute('href') ?? '';
  const updated = text(entry, 'updated');
  const date = new Date(updated).toLocaleDateString('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });

  return h(
    'article',
    {},
    h('h3', {}, h('a', {href}, text(entry, 'title') || date)),
    h('small', {class: 'date'}, 'Published: ', h('time', {datetime: updated}, date)),
  );
}

// The browser runs this script before it has read the entries, so wait for them.
document.addEventListener('DOMContentLoaded', () => {
  const feed = document.documentElement;
  const title = text(feed, 'title');
  const siteUrl = children(feed, 'link')
    .find((link) => !link.hasAttribute('rel'))
    ?.getAttribute('href');
  const icon = new DOMParser().parseFromString(ICON, 'image/svg+xml').documentElement;

  const page = h(
    'html',
    {lang: feed.getAttribute('xml:lang') || 'en'},
    h(
      'head',
      {},
      h('title', {}, title),
      h('meta', {name: 'viewport', content: 'width=device-width, initial-scale=1'}),
      h('style', {}, CSS),
    ),
    h(
      'body',
      {},
      h(
        'header',
        {},
        h(
          'p',
          {class: 'notice'},
          h('strong', {}, 'This is a web feed,'),
          ' also known as an RSS or Atom feed. ',
          h('strong', {}, 'Subscribe'),
          ' by copying the URL from the address bar into your newsreader.',
        ),
        h(
          'p',
          {},
          'Visit ',
          h('a', {href: 'https://aboutfeeds.com'}, 'About Feeds'),
          ' to get started with newsreaders and subscribing. It’s free.',
        ),
      ),
      h(
        'main',
        {},
        h('h1', {}, document.importNode(icon, true), 'Web Feed Preview'),
        h('h2', {}, title),
        h('p', {}, text(feed, 'subtitle')),
        h(
          'p',
          {},
          'This preview only shows titles, but the actual feed contains the full content.',
        ),
        siteUrl ? h('p', {}, h('a', {href: siteUrl}, 'Visit Website →')) : '',
        h('h2', {}, 'Recent Items'),
        ...children(feed, 'entry').map(entryItem),
      ),
    ),
  );

  document.replaceChild(page, feed);
});
