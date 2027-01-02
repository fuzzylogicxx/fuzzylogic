---
title: Link underlines that honour the typeface designer’s intent
draft: false
description: Recently I learned about the CSS from-font value for font settings,
  which tells the browser to pull a metric directly from the font file itself
  rather than using something arbitrary
noteWithTitle: false
date: 2027-01-02T17:34
tags:
  - entry
  - css
  - typography
  - links
  - underline
---
I’ve known for some time about [the modern options for styling link underlines](https://fuzzylogic.me/posts/2022-11-25-new-css-for-styling-underlines-on-the-web-youtube/). But I had never yet found a combination of those that’s sufficiently compelling for me to use rather than the browser’s tried and tested default underline styling. That is until last week when, while working on some typographic refinements for this site, I learned about CSS \`from-font\`, which you can use as the value for \`text-decoration-thickness\`, and it inspired me to try something new.

<!-- excerpt -->

## TIL about \`from-font\`

I discovered \`from-font\` in Stu Robson’s Nov ’26 CSS-Tricks article [Taming Typography](https://css-tricks.com/taming-typography-modern-css-reset/), in which he includes the following CSS for links:

```
a {
  text-decoration-thickness: from-font; 
  text-underline-offset: 0.15em; 
  text-decoration-skip-ink: auto; 
}
```

\`from-font\` tells the browser to pull a metric directly from the font file itself instead of guessing, or using some hardcoded default number. When used for underline thickness it allows you to honour the typeface designer’s intended underline appearance – which, if I’m honest, I hadn’t even realised was a thing!

I was keen to try it and when I did, I found that my link underlines looked less clunky and more refined.

## Browser quirks when applying it

However, I noticed that browsers don’t all paint this value the same way. Chrome drew my body links as a \`0.5px\` hairline, while Safari/WebKit drew them at \`1px\`. It looks as though they round the value differently – the last sentence in [the text-decoration-thickness spec](https://drafts.csswg.org/css-text-decor-4/#text-decoration-thickness-property) alludes to this. In practice, that sub-pixel Chrome interpretation made link underlines just too skinny and potentially missable for me.

So, I looked into how to still get those thinner underlines the typeface designer intended, without letting any browsers go slightly rogue by using a value that’s not sufficiently visible. Here’s the CSS I landed on.

```
a {
  text-decoration-thickness: max(1px, .05em);
  text-underline-offset: .15em;
}
```

Both Source Sans 3 and Antonia ask for an underline \`0.05em\` thick, so I use that value directly and wrap it in \`max()\` to set a lower limit of 1px. At body size that’s just a tad thicker than the designers intended, but hits the sweet spot of still being much less clunky than browser defaults for underlines while staying easy to notice.

I also borrowed Stu’s \`text-underline-offset\`, which moves the line a little further from the text. That made a bigger difference than I expected: the thinner underline works much better with it.

I’m pretty happy with how links are now looking – it’s a nice little improvement.





