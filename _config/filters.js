import { DateTime } from "luxon";
import markdownIt from "markdown-it";
import { configureMarkdownItPlugins } from '../_lib/markdown-plugins.mjs';

export default function(eleventyConfig) {
	// LH DIY’d.
  // TODO: decide if time-precision is necessary; ditch if not.
  eleventyConfig.addFilter("readableTime", (dateObj, format, zone) => {
		// Formatting tokens for Luxon: https://moment.github.io/luxon/#/formatting?id=table-of-tokens
    return DateTime.fromJSDate(dateObj, { zone: zone || "utc" }).toFormat(format || "h:mm a");
	});

  // Convert raw markdown to HTML.
  // Useful when working with the `page.data.excerpt` that 11ty makes available,
  // because it comes as raw markdown however when I use it as the content snippet
  // per blog post in a list of posts, I want those excerpts rendered
  // as proper HTML – with bolding, italics, links etc – a string doesn’t cut it.
  // So I pass the excerpts through this.
  // Note: configureMarkdownItPlugins (also used by 11ty’s own markdown parser in eleventy.config.js)
  // applies the same plugins in the same order, so that I get the exact same HTML results
  // when I generate HTML from markdown using this filter.
  // Ref: https://github.com/11ty/eleventy/issues/1380#issuecomment-698457560
  eleventyConfig.addFilter("md", (content = "") => {
    return configureMarkdownItPlugins(markdownIt()).render(content);
  });

  // apply HTML `loading` and `decoding` attributes to images
  // so that they override my 11ty Image plugin “sensible defaults”
  // on above the fold images which *should* be loaded eagerly.
  eleventyConfig.addFilter("loadFirstImageInPostSynchronously", (postContent, isLCPImage = false) => {
    let isMatch = false;

    if (typeof postContent === 'string') {
      // Don’t count the tags that smallCaps and ordinals add, as they could push the
      // image past the limit
      const relevantPart = postContent
        .replace(/<\/?abbr\b[^>]*>/g, '')
        .replace(/<span class="u-ordinal">(.*?)<\/span>/g, '$1')
        .slice(0, 450);
      if (relevantPart.includes('<img ') && relevantPart.includes('<img eleventy:ignore') === false) {
        isMatch = true;
      }
    }

    if (isMatch) {
      let replacement = '<img loading="eager" decoding="auto"';
      if (isLCPImage) {
        // on some pages (like the individual post page/template) there’s no banner,
        // so the post’s first image can be considered “the LCP image”.
        // so go further and set fetchpriority=high
        // https://addyosmani.com/blog/fetch-priority/
        replacement = '<img fetchpriority="high" loading="eager" decoding="auto"';
      }

      // apply replacement to first img instance only
      // Handily, that’s how replace() works by default
      // return postContent.replace('<img ', '<img loading="eager" decoding="auto" ');
      return postContent.replace('<img ', replacement);
    }

    return postContent;
	});
  // end LH DIY’d

  eleventyConfig.addFilter("readableDate", (dateObj, format, zone) => {
		// Formatting tokens for Luxon: https://moment.github.io/luxon/#/formatting?id=table-of-tokens
		return DateTime.fromJSDate(dateObj, { zone: zone || "utc" }).toFormat(format || "dd LLLL yyyy");
	});



	eleventyConfig.addFilter("htmlDateString", (dateObj) => {
		// dateObj input: https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
		return DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat('yyyy-LL-dd');
	});

	// A valid global date and time string for <time datetime>, in UTC with a Z
	// designator, e.g. 2026-11-18T10:30:00Z. A post dated with no time gets midnight.
	// Microformats (dt-published) and Google both want the time and timezone.
	eleventyConfig.addFilter("htmlDateTimeString", (dateObj) => {
		return DateTime.fromJSDate(dateObj, { zone: "utc" }).toISO({ suppressMilliseconds: true });
	});

	// Get the first `n` elements of a collection.
	eleventyConfig.addFilter("head", (array, n) => {
		if(!Array.isArray(array) || array.length === 0) {
			return [];
		}
		if( n < 0 ) {
			return array.slice(n);
		}

		return array.slice(0, n);
	});

	// Return the smallest number argument
	eleventyConfig.addFilter("min", (...numbers) => {
		return Math.min.apply(null, numbers);
	});

	// Return the keys used in an object
	eleventyConfig.addFilter("getKeys", target => {
		return Object.keys(target);
	});

	eleventyConfig.addFilter("filterTagList", function filterTagList(tags) {
		return (tags || []).filter(tag => ["all", "entry", "link", "note", "posts"].indexOf(tag) === -1);
	});

  eleventyConfig.addFilter("sortAlphabetically", strings =>
		(strings || []).sort((b, a) => b.localeCompare(a))
  );

  // Choose the source image (and its alt text) for a page’s Open Graph image.
  // Use the image set in Decap’s “Open Graph image” field if there is one,
  // otherwise fall back to the first Media Library image in the post’s markdown.
  // Returns { src, alt } or undefined. `alt` comes from the matching markdown image, if any.
  eleventyConfig.addFilter("openGraphImageSource", (rawInput, overrideSrc) => {
    const markdownImages = [...String(rawInput || "").matchAll(/!\[([^\]]*)\]\((\/img\/uploads\/[^\s)]+)/g)]
      .map(([, alt, src]) => ({ src, alt }));

    if (overrideSrc) {
      const match = markdownImages.find(image => image.src === overrideSrc);
      return { src: overrideSrc, alt: match ? match.alt : "" };
    }

    return markdownImages[0];
  });
};
