import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_COLOR,
  BRAND_COLOR_DEEP,
  BRAND_NAVY,
  BRAND_NAVY_DEEP,
  CONTACT,
  DESCRIPTION,
  HEADLINE,
  INK_COLOR,
  LOCATION,
  LOCATION_LINE,
  SITE_NAME,
  SITE_URL,
  THEME_COLOR,
} from "../app/site.js";

const siteSource = await readFile(new URL("../app/site.js", import.meta.url), "utf8");
const pageSource = await readFile(new URL("../app/page.jsx", import.meta.url), "utf8");
const layoutSource = await readFile(
  new URL("../app/layout.jsx", import.meta.url),
  "utf8",
);
const opengraphSource = await readFile(
  new URL("../app/opengraph-image.jsx", import.meta.url),
  "utf8",
);
const signInPageSource = await readFile(
  new URL("../app/signin/page.jsx", import.meta.url),
  "utf8",
);
const signInFormSource = await readFile(
  new URL("../app/signin/signin-form.jsx", import.meta.url),
  "utf8",
);
const sessionRedirectSource = await readFile(
  new URL("../app/signin/session-redirect.jsx", import.meta.url),
  "utf8",
);
const proxySource = await readFile(new URL("../proxy.js", import.meta.url), "utf8");
const stylesSource = await readFile(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const faviconSource = await readFile(
  new URL("../public/favicon.svg", import.meta.url),
  "utf8",
);
const prerenderedHome = await readFile(
  new URL("../.next/server/app/index.html", import.meta.url),
  "utf8",
);
const prerenderedNotFound = await readFile(
  new URL("../.next/server/app/_not-found.html", import.meta.url),
  "utf8",
);
const prerenderedSignIn = await readFile(
  new URL("../.next/server/app/signin.html", import.meta.url),
  "utf8",
);
const prerenderedManifest = JSON.parse(
  await readFile(
    new URL("../.next/server/app/manifest.webmanifest.body", import.meta.url),
    "utf8",
  ),
);

test("the site carries no date source or date markup", () => {
  assert.doesNotMatch(siteSource, /DATE_LABEL|DATE_ISO/);
  // no date plumbing, clocks, or live-date machinery anywhere on the page
  assert.doesNotMatch(pageSource, /getDate|lib\/date|<time|dateTime/);
  assert.doesNotMatch(
    pageSource,
    /new Date\(|formatToday|DateDisplay|force-dynamic|setInterval|setTimeout/,
  );
  assert.doesNotMatch(opengraphSource, /getDate|lib\/date|date\.label/);
});

test("prerendered homepage renders no date", () => {
  assert.match(prerenderedHome, /<title>EMIR<\/title>/);
  assert.doesNotMatch(prerenderedHome, /<time/);
  assert.doesNotMatch(prerenderedHome, /datetime=/i);
  assert.doesNotMatch(prerenderedHome, /26\.07\.26|Sunday, July|July 26, 2026/);
  assert.match(prerenderedHome, />EMIR</);
  assert.equal(HEADLINE, "Websites, search and ads that bring customers");
  assert.ok(prerenderedHome.includes(`class="heroTitle" data-text="${HEADLINE}"`));
  assert.ok(prerenderedHome.includes(`aria-label="${HEADLINE}"`));
  assert.match(prerenderedHome, /href="\/signin"/);
  assert.match(prerenderedHome, />Sign in</);
  assert.match(pageSource, /HomeCta/);
  assert.doesNotMatch(prerenderedHome, /themeToggle/);
  assert.doesNotMatch(prerenderedHome, /MMXXVI/);
  // social card is generated dynamically and carries no date either
  assert.match(prerenderedHome, /https:\/\/www\.emir\.com\.au\/opengraph-image/);
  assert.match(prerenderedHome, /rel="canonical" href="https:\/\/www\.emir\.com\.au"/);
  assert.match(prerenderedHome, /viewport-fit=cover/);
  assert.doesNotMatch(prerenderedHome, /Today is/);
});

test("homepage sections run in order: hero, three services, how I work, contact, footer", () => {
  const order = [
    '<header class="siteHeader',
    'class="hero"',
    'id="services"',
    'id="how-i-work"',
    'id="contact"',
    'class="siteFooter"',
  ].map((marker) => prerenderedHome.indexOf(marker));
  assert.ok(order.every((index) => index > 0), "every section is rendered");
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "sections keep their order");

  // the headline is the only h1, exactly as written, followed by the plain
  // consultant line and, under that, where he is based
  assert.equal(prerenderedHome.match(/<h1[ >]/g)?.length, 1);
  assert.match(
    prerenderedHome,
    /<h1 class="heroTitle"[^>]*>Websites, search and ads that bring customers<\/h1>/,
  );
  assert.match(prerenderedHome, />Web, SEO and advertising consultant\.</);
  assert.ok(
    prerenderedHome.includes(
      '<p class="heroLine">Web, SEO and advertising consultant.</p><p class="heroLocation">Based in Brisbane, QLD</p>',
    ),
  );

  // the hero is type and one call to action: the headline, the two lines, the link
  const hero = prerenderedHome.slice(order[1], order[2]);
  assert.deepEqual(
    [...hero.matchAll(/<(h1|p|a|img|svg|canvas|button|div|span)[ >]/g)].map((match) => match[1]),
    ["h1", "p", "p", "a", "svg"],
  );
  assert.match(hero, /<a class="cta" href="#contact">Get in touch/);

  // three service cards, each with its own drawn icon
  const services = prerenderedHome.slice(order[2], order[3]);
  assert.deepEqual(
    [...services.matchAll(/<h3 class="serviceName">([^<]+)<\/h3>/g)].map((match) => match[1]),
    ["Web design and development", "SEO", "Advertising"],
  );
  assert.equal(services.match(/<svg class="serviceGlyph"[^>]*aria-hidden="true"/g)?.length, 3);

  // a three-step process, as an ordered list
  const process = prerenderedHome.slice(order[3], order[4]);
  assert.match(process, /<h2 class="sectionTitle" id="process-title">How I work<\/h2>/);
  assert.match(process, /<ol class="processStrip" role="list">/);
  assert.deepEqual(
    [...process.matchAll(/<h3 class="stepName">([^<]+)<\/h3>/g)].map((match) => match[1]),
    ["Discover", "Design and build", "Launch and refine"],
  );

  // the header links, in order, land on sections that exist
  const header = prerenderedHome.slice(order[0], order[1]);
  assert.deepEqual(
    [...header.matchAll(/<a class="[^"]*navLink[^"]*" href="([^"]+)">([^<]+)<\/a>/g)].map(
      (match) => [match[1], match[2]],
    ),
    [
      ["#services", "Services"],
      ["#how-i-work", "How I work"],
      ["#contact", "Contact"],
      ["/signin", "Sign in"],
    ],
  );
  for (const id of ["services", "how-i-work", "contact"]) {
    assert.equal(prerenderedHome.match(new RegExp(` id="${id}"`, "g"))?.length, 1);
  }
  // the footer is the domain and where he is based, and nothing else
  assert.match(
    prerenderedHome,
    /<footer class="siteFooter"><span>emir\.com\.au<\/span><span>Based in Brisbane, QLD<\/span><\/footer>/,
  );
});

// A page's text as a reader gets it: no scripts, no styles, no tags.
function visibleText(html) {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

// Every block of structured data in a page, parsed.
function structuredData(html) {
  return [
    ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => JSON.parse(match[1]));
}

test("the contact panel links the public email address, and the placeholder is gone", () => {
  // The address Emir gave for enquiries: a mailto: link, with the address as its text.
  assert.deepEqual(CONTACT, {
    href: "mailto:mehdi@emir.com.au",
    label: "mehdi@emir.com.au",
  });
  assert.ok(
    siteSource.includes(
      'export const CONTACT = {\n  href: "mailto:mehdi@emir.com.au",\n  label: "mehdi@emir.com.au",\n};',
    ),
  );
  assert.doesNotMatch(siteSource, /TODO\(contact\)|no public contact method/i);

  // It is the contact panel's call to action, and the only mail link on the page.
  const contact = prerenderedHome.slice(
    prerenderedHome.indexOf('id="contact"'),
    prerenderedHome.indexOf('class="siteFooter"'),
  );
  assert.match(
    contact,
    /<a class="cta" href="mailto:mehdi@emir\.com\.au">mehdi@emir\.com\.au<svg class="chevron"/,
  );
  assert.deepEqual(
    [...prerenderedHome.matchAll(/<a\b[^>]*href="((?:mailto|tel|sms):[^"]*)"/gi)].map(
      (match) => match[1],
    ),
    ["mailto:mehdi@emir.com.au"],
  );
  assert.equal(visibleText(prerenderedHome).match(/mehdi@emir\.com\.au/g)?.length, 1);

  // The slot that stood in for it is not on the live page, in markup or in words.
  assert.doesNotMatch(prerenderedHome, /data-placeholder=/);
  assert.doesNotMatch(prerenderedHome, /Placeholder:|contact method to be added/i);
  assert.doesNotMatch(prerenderedHome, /contactPlaceholder/);
});

test("the homepage and its structured data say Brisbane, QLD and the email, and no street address", () => {
  assert.deepEqual(LOCATION, { locality: "Brisbane", region: "QLD", country: "AU" });
  assert.equal(LOCATION_LINE, "Based in Brisbane, QLD");

  // On the page: under the consultant line and in the footer, in the same
  // words, and nowhere else.
  const text = visibleText(prerenderedHome);
  assert.equal(text.match(/Based in Brisbane, QLD/g)?.length, 2);
  assert.equal(text.match(/Brisbane/g)?.length, 2);
  assert.equal(text.match(/QLD/g)?.length, 2);
  assert.ok(text.includes("mehdi@emir.com.au"));
  assert.ok(prerenderedHome.includes('href="mailto:mehdi@emir.com.au"'));

  // In the structured data: one block, under the name and the URL the site
  // already uses, with the email, the city, the state and the country. Every
  // property is listed here, so nothing else is in it.
  const blocks = structuredData(prerenderedHome);
  assert.deepEqual(blocks, [
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "EMIR",
      url: "https://www.emir.com.au",
      email: "mehdi@emir.com.au",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Brisbane",
        addressRegion: "QLD",
        addressCountry: "AU",
      },
    },
  ]);
  assert.equal(blocks[0].name, SITE_NAME);
  assert.equal(blocks[0].url, SITE_URL);
  assert.equal(`mailto:${blocks[0].email}`, CONTACT.href);
  // It is data, not a script the browser runs, so the policy needs no hash for it.
  assert.equal(
    prerenderedHome.match(/<script type="application\/ld\+json">\{"@context"/g)?.length,
    1,
  );
  // Only the homepage carries it.
  for (const html of [prerenderedSignIn, prerenderedNotFound]) {
    assert.doesNotMatch(html, /ld\+json|schema\.org|Brisbane|mehdi@/);
  }

  // No street address, anywhere: not as a property of the structured data...
  assert.doesNotMatch(
    prerenderedHome,
    /streetAddress|postalCode|postOfficeBoxNumber|telephone|faxNumber|LocalBusiness|openingHours|priceRange/i,
  );
  // ...and not in the words. The only numerals on the page are the three step
  // numbers, so there is no street number, postcode, phone number, price or year,
  assert.deepEqual(text.match(/\d+/g), ["1", "2", "3"]);
  // and no street is named.
  assert.doesNotMatch(
    text,
    /\b(?:Street|St|Road|Rd|Avenue|Ave|Terrace|Tce|Parade|Pde|Highway|Hwy|Boulevard|Blvd|Crescent|Cres|P\.?O\.? Box)\b/,
  );
});

test("homepage invents no contact details, business identity, claims or copyright date", () => {
  if (CONTACT.href === null) {
    // the fallback, were the contact method ever unset: a labelled placeholder,
    // never a made-up one
    assert.match(prerenderedHome, /data-placeholder="contact"/);
    assert.match(prerenderedHome, />Placeholder: contact method to be added\.</);
    assert.doesNotMatch(prerenderedHome, /href="mailto:/i);
  } else {
    // the one contact method is the one in app/site.js
    assert.ok(prerenderedHome.includes(`href="${CONTACT.href}"`));
    assert.doesNotMatch(prerenderedHome, /data-placeholder=/);
  }
  // the page keeps that fallback, so an unset method can never render a bare link
  assert.match(pageSource, /CONTACT\.href \? \(/);
  assert.match(pageSource, /data-placeholder="contact"/);
  // no phone number, text line or form, whichever of the two is showing
  assert.doesNotMatch(prerenderedHome, /href="(?:tel|sms):/i);
  assert.doesNotMatch(prerenderedHome, /<form/i);
  // The structured data may give the city and state as a PostalAddress. A
  // street, a phone number or a LocalBusiness would be invented.
  assert.doesNotMatch(
    prerenderedHome,
    /LocalBusiness|streetAddress|telephone|Marshall Road|A Plus|Caraway/i,
  );
  assert.doesNotMatch(prerenderedHome, /©|&copy;|copyright/i);
  assert.doesNotMatch(visibleText(prerenderedHome), /\b(?:19|20)\d\d\b/, "no year in the words");
  // the copy describes the work; it never counts, dates, prices or quotes anything
  const copy = [
    ...prerenderedHome.matchAll(
      /<(?:h3|p) class="(?:serviceName|serviceBlurb|stepName|stepBlurb)">([^<]+)</g,
    ),
  ].map((match) => match[1]);
  assert.equal(copy.length, 12, "three services and three steps, each a name and a line");
  for (const line of copy) {
    assert.doesNotMatch(
      line,
      /\d|%|\$|award|clients?\b|guarantee|testimonial|years?\b|results?\b|best|leading|expert/i,
    );
  }
});

test("description and social tags describe the same site, in the same words", () => {
  // One description everywhere: whose site it is and the three services on it.
  assert.equal(
    DESCRIPTION,
    "EMIR — web, SEO and advertising consultant. Web design and development, search engine optimisation and advertising.",
  );
  assert.ok(
    prerenderedHome.includes(`<meta name="description" content="${DESCRIPTION}"/>`),
  );
  assert.equal(prerenderedManifest.description, DESCRIPTION);
  for (const tag of [
    '<meta property="og:title" content="EMIR"/>',
    `<meta property="og:description" content="${DESCRIPTION}"/>`,
    '<meta property="og:url" content="https://www.emir.com.au"/>',
    '<meta name="twitter:card" content="summary_large_image"/>',
    '<meta name="twitter:title" content="EMIR"/>',
    `<meta name="twitter:description" content="${DESCRIPTION}"/>`,
  ]) {
    assert.ok(prerenderedHome.includes(tag), `missing ${tag}`);
  }
  // it makes no claim: no numbers, results, clients or superlatives
  assert.doesNotMatch(
    DESCRIPTION,
    /\d|%|\$|award|clients?\b|guarantee|testimonial|years?\b|results?\b|best|leading|expert/i,
  );
  // the social card sets the headline, and says so
  assert.match(opengraphSource, /\bHEADLINE\b/);
  assert.match(opengraphSource, /LINES\.join\(" "\) !== HEADLINE/);
});

// Every text file under a directory, as [path, contents] pairs.
async function textFilesUnder(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !/\.(?:jsx?|mjs|css|svg|json|html|webmanifest|txt)$/.test(entry.name)) {
      continue;
    }
    const url = new URL(`${entry.parentPath}/${entry.name}`, "file://");
    files.push([url.pathname, await readFile(url, "utf8")]);
  }
  return files;
}

test("there is no eagle, no signal and no trace of the old statement", async () => {
  // The components and the artwork are gone, not hidden.
  for (const gone of ["../app/eagle.jsx", "../app/signal-field.jsx", "../public/eagle-icon.svg"]) {
    await assert.rejects(access(new URL(gone, import.meta.url)), `${gone} should not exist`);
  }
  const publicFiles = await readdir(new URL("../public", import.meta.url));
  assert.deepEqual(publicFiles.sort(), [
    "apple-icon.png",
    "favicon.svg",
    "icon-512-maskable.png",
    "icon-512.png",
  ]);

  // Nothing in the source or the static files names or draws one.
  const sources = [
    ...(await textFilesUnder(new URL("../app", import.meta.url).pathname)),
    ...(await textFilesUnder(new URL("../public", import.meta.url).pathname)),
  ];
  assert.ok(sources.length > 20, `expected to read the app's sources, read ${sources.length}`);
  for (const [path, contents] of sources) {
    assert.doesNotMatch(contents, /eagle/i, `${path} mentions the eagle`);
    assert.doesNotMatch(contents, /rise above|the noise/i, `${path} quotes the old statement`);
    assert.doesNotMatch(
      contents,
      /signal-field|SignalField|signalCanvas|signalStage|ray-count|rayCount|RAY_COUNT|<canvas/,
      `${path} still has the signal`,
    );
    assert.doesNotMatch(contents, /wordmarkMark|WORDMARK_PIXELS/, `${path} still has the pixel mark`);
  }

  // Nor in any page as it is served.
  for (const [name, html] of [
    ["homepage", prerenderedHome],
    ["sign-in", prerenderedSignIn],
    ["404", prerenderedNotFound],
  ]) {
    assert.doesNotMatch(html, /eagle/i, `${name} mentions the eagle`);
    assert.doesNotMatch(html, /rise above|the noise/i, `${name} quotes the old statement`);
    assert.doesNotMatch(html, /<canvas|data-ray-count|signalField/, `${name} still has the signal`);
    assert.doesNotMatch(html, /<img\b/, `${name} should carry no picture`);
  }

  // The header is the wordmark alone: the site's name, as type, linking home.
  for (const html of [prerenderedHome, prerenderedSignIn, prerenderedNotFound]) {
    assert.match(html, /<a class="wordmark" href="\/">EMIR<\/a>/);
  }

  // The favicon is the wordmark on the navy tile: one tile, one path, no more.
  assert.match(faviconSource, /<title id="t">EMIR<\/title>/);
  assert.deepEqual(
    [...faviconSource.matchAll(/<(rect|path|circle|ellipse|polygon|g|image|use)\b/g)].map(
      (match) => match[1],
    ),
    ["rect", "path"],
  );
  assert.ok(faviconSource.length < 3000, "the favicon is four letters, not a drawing");
});

test("glass is heavy by default, with solid fallbacks and no motion of its own", () => {
  assert.match(stylesSource, /-webkit-backdrop-filter: var\(--glass-filter\);\s+backdrop-filter: var\(--glass-filter\);/);
  // a real blur with boosted saturation, not a faint frost
  const filter = stylesSource.match(/\n  --glass-filter: ([^;]+);/)?.[1] ?? "";
  assert.ok(Number(filter.match(/blur\((\d+)px\)/)?.[1]) >= 24, `heavy blur, got "${filter}"`);
  assert.ok(Number(filter.match(/saturate\((\d+)%\)/)?.[1]) >= 150, `saturation, got "${filter}"`);
  // a luminous rim and a sheen on every pane
  assert.match(stylesSource, /\n  --glass-rim: linear-gradient\(/);
  assert.match(stylesSource, /\n  --glass-sheen:\s+radial-gradient\(/);
  assert.match(stylesSource, /background: var\(--glass-rim\);/);

  assert.match(
    stylesSource,
    /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/,
  );
  const unsupported = stylesSource.match(
    /@supports not \(\(backdrop-filter: blur\(1px\)\)[^{]*\{([\s\S]*?)\n\}\n/,
  )?.[1];
  const fallbackAlpha = Number(unsupported?.match(/--glass-fill: rgb\([\d ]+ \/ ([\d.]+)\);/)?.[1]);
  assert.ok(fallbackAlpha >= 0.9, "without backdrop-filter the panes are close to solid");

  const reduced = stylesSource.match(
    /@media \(prefers-reduced-transparency: reduce\) \{([\s\S]*?)\n\}\n/,
  )?.[1];
  assert.ok(reduced, "reduced-transparency block is present");
  assert.match(reduced, /--glass-filter: none;/);
  assert.match(reduced, /--glass-sheen: none;/);
  assert.match(reduced, /--glass-fill: #[0-9a-f]{6};/);

  // nothing is animated: no keyframes, so nothing loops and nothing enters on load
  assert.equal(stylesSource.match(/@keyframes/g), null);
  assert.doesNotMatch(stylesSource, /\banimation(?:-name)?:|infinite/);
  // the light sweep on a card only runs for a pointer, and never with reduced motion
  assert.match(
    stylesSource,
    /@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{\s+\.service::after \{\s+transition:/,
  );
  assert.equal(stylesSource.match(/\.service:hover::after/g)?.length, 1);
});

test("canonical and analytics stay on the public homepage", () => {
  assert.match(pageSource, /canonical: "\/"/);
  assert.match(pageSource, /from "@vercel\/analytics\/react"/);
  assert.match(layoutSource, /viewportFit: "cover"/);
  assert.doesNotMatch(layoutSource, /canonical/);
  assert.doesNotMatch(layoutSource, /Analytics/);
});

test("prerendered 404 page exposes the not-found title and content", () => {
  assert.match(prerenderedNotFound, /<title>EMIR — Not found<\/title>/);
  assert.match(prerenderedNotFound, /<h1 class="notFoundCode">404<\/h1>/);
  assert.match(prerenderedNotFound, />This page has flown away\.</);
  assert.match(prerenderedNotFound, /<a class="homeLink cta" href="\/">Back to the homepage</);
  assert.match(prerenderedNotFound, /noindex/);
});

test("sign-in page exposes password and passkey authentication", () => {
  assert.match(signInPageSource, /title: `\$\{SITE_NAME\} — Sign in`/);
  assert.match(signInPageSource, /aria-label="Sign in"/);
  assert.match(signInPageSource, /className="signinTitle"/);
  assert.match(signInPageSource, /force-static/);
  assert.doesNotMatch(signInPageSource, /cookies\(/);
  assert.match(signInPageSource, /SessionRedirect/);
  assert.match(sessionRedirectSource, /\/api\/session/);
  assert.match(sessionRedirectSource, /ADMIN_PATH/);
  assert.match(proxySource, /verifySessionToken/);
  assert.match(proxySource, /pathname = "\/signin"/);
  assert.doesNotMatch(signInFormSource, /name="email"/);
  assert.match(signInFormSource, /name="username"/);
  assert.match(signInFormSource, /autoComplete="username"/);
  assert.match(signInFormSource, /name="password"/);
  assert.match(signInFormSource, /maxLength=\{MAX_PASSWORD_LENGTH\}/);
  assert.match(signInFormSource, /Sign in with passkey/);
  assert.match(signInPageSource, /\n\s+Home\n/);
});

// "#1e25a4" -> [30, 37, 164]
function channels(hex) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

// WCAG contrast ratio between two "#rrggbb" colours.
function contrast(first, second) {
  const luminance = (hex) => {
    const [red, green, blue] = channels(hex).map((value) => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("the palette is one navy and one orange, the same everywhere it is written", () => {
  // The four colours shared with the 1800cashforcars site, exactly.
  assert.equal(BRAND_NAVY, "#1e25a4");
  assert.equal(BRAND_NAVY_DEEP, "#171d84");
  assert.equal(BRAND_COLOR, "#e16633");
  assert.equal(BRAND_COLOR_DEEP, "#c14a22");

  // The stylesheet holds them as channels, and they are the same colours.
  for (const [property, hex] of [
    ["--navy", BRAND_NAVY],
    ["--navy-deep", BRAND_NAVY_DEEP],
    ["--orange", BRAND_COLOR],
    ["--orange-deep", BRAND_COLOR_DEEP],
  ]) {
    assert.ok(
      stylesSource.includes(`\n  ${property}: ${channels(hex).join(" ")};`),
      `${property} in the stylesheet should be ${hex}`,
    );
  }

  // The focus ring is the orange. A surface that carries type is its darker
  // step, under white type: white on the orange itself misses AA.
  assert.match(stylesSource, /\n  --focus: rgb\(var\(--orange\)\);/);
  assert.match(stylesSource, /\n  --lit: rgb\(var\(--orange-deep\)\);/);
  assert.match(stylesSource, /\n  --ink-on-lit: #ffffff;/);
  assert.ok(contrast("#ffffff", BRAND_COLOR) < 4.5, "white on the orange misses AA");
  assert.ok(contrast("#ffffff", BRAND_COLOR_DEEP) >= 4.5, "white on the darker orange meets AA");
  // The ring has to stand out from the field it is seated in.
  assert.ok(contrast(BRAND_COLOR, THEME_COLOR) >= 3, "the focus ring shows on the field");
  assert.ok(stylesSource.includes(`\n  --ink: ${INK_COLOR};`));
  assert.ok(contrast(INK_COLOR, THEME_COLOR) >= 7, "white type on the field passes AAA");
  assert.ok(
    faviconSource.includes(`fill="${BRAND_NAVY}"`),
    "the favicon tile should be the navy",
  );

  // No hue from outside the pair: every tint reads one of the palette's
  // properties, or is white or black.
  assert.doesNotMatch(stylesSource, /--(cobalt|electric|violet|teal|ember|rose|night)\b/);
  const hues = new Set(
    [...stylesSource.matchAll(/rgb\(var\(--([a-z-]+)\)/g)].map((match) => match[1]),
  );
  assert.deepEqual([...hues].sort(), ["navy", "navy-deep", "orange", "orange-deep"]);
  const literals = [...stylesSource.matchAll(/rgb\((\d+ \d+ \d+)(?= \/|\))/g)]
    .map((match) => match[1])
    .filter((value) => !["255 255 255", "0 0 0"].includes(value));
  // The no-backdrop-filter fallback restates --navy; nothing else is written
  // as a bare colour.
  assert.deepEqual([...new Set(literals)], [channels(BRAND_NAVY).join(" ")]);
  // Hex colours: the pair, white and black, the two tints of white used for
  // quieter type, the error colour, and the greys of the print sheet.
  const hexes = new Set(
    [...stylesSource.matchAll(/#[0-9a-f]{3,8}\b/gi)]
      .map((match) => match[0].toLowerCase())
      // "#000" (the opaque part of a mask) is "#000000"
      .map((hex) => (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex)),
  );
  assert.deepEqual(
    [...hexes].sort(),
    [
      BRAND_NAVY,
      BRAND_NAVY_DEEP,
      BRAND_COLOR,
      BRAND_COLOR_DEEP,
      "#ffffff",
      "#000000",
      "#d9daf0", // --ink-muted
      "#bcbee4", // --ink-placeholder
      "#ffb8be", // --danger
      "#222222", // print
      "#999999", // print
    ].sort(),
  );

  // The social card takes every colour from site.js.
  for (const name of ["THEME_COLOR", "BRAND_COLOR", "INK_COLOR"]) {
    assert.match(opengraphSource, new RegExp(`\\b${name}\\b`));
  }
  assert.doesNotMatch(opengraphSource, /#[0-9a-f]{3,8}\b|rgba?\(\d/i);
});

test("the field is plain: one dark blue, with nothing painted on it", () => {
  // The field is the darker navy, and the page and the body are that and only that.
  assert.equal(THEME_COLOR, BRAND_NAVY_DEEP);
  assert.match(siteSource, /export const THEME_COLOR = BRAND_NAVY_DEEP;/);
  assert.match(stylesSource, /\n  --field: rgb\(var\(--navy-deep\)\);/);
  assert.match(stylesSource, /\nbody \{\n  margin: 0;\n  background: var\(--field\);/);
  assert.match(
    stylesSource,
    /\n\.page,\n\.notesPage \{\n  position: relative;\n  isolation: isolate;\n  background: var\(--field\);\n\}/,
  );
  // No section or page draws a layer of its own behind its content: the orbs
  // and washes were pseudo-elements of these.
  assert.doesNotMatch(
    stylesSource,
    /\.(?:page|pageHome|pageSolo|notesPage|home|hero|band|services|process|contact|siteFooter)\b[^{,;]*::(?:before|after)/,
  );
  assert.doesNotMatch(stylesSource, /--orb|--bleed|--stage-mask|mask-image/);
  // A radial gradient is light on a pane (its sheen) or on an icon's lens,
  // never on the field.
  const radials = stylesSource.match(/radial-gradient\(/g)?.length;
  assert.equal(radials, 3, "two in --glass-sheen and one in .serviceIcon");
  assert.match(stylesSource, /\.serviceIcon \{[^}]*radial-gradient\(/);
});

test("manifest, theme-color and the stylesheet share one dark blue background color", () => {
  // the 1800 navy's darker step, exactly: a dark blue, not black
  assert.equal(THEME_COLOR, "#171d84");
  const [red, green, blue] = channels(THEME_COLOR);
  assert.ok(red < 0x20 && green < 0x20, `${THEME_COLOR} should be dark`);
  assert.ok(blue >= 0x80 && blue > 4 * red && blue > 4 * green, `${THEME_COLOR} should be blue`);
  assert.equal(prerenderedManifest.background_color, THEME_COLOR);
  assert.equal(prerenderedManifest.theme_color, THEME_COLOR);
  assert.ok(
    prerenderedHome.includes(`<meta name="theme-color" content="${THEME_COLOR}"/>`),
  );
  assert.ok(stylesSource.includes(`--navy-deep: ${channels(THEME_COLOR).join(" ")};`));
  assert.match(stylesSource, /\n  --field: rgb\(var\(--navy-deep\)\);/);
  assert.match(stylesSource, /color-scheme: dark;/);
  // the page runs under the iOS status bar, whose text has to be white
  assert.match(layoutSource, /statusBarStyle: "black-translucent"/);
  assert.ok(
    prerenderedHome.includes(
      '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>',
    ),
  );
  // the social card is drawn on the same color, and says so
  assert.match(opengraphSource, /backgroundColor: THEME_COLOR/);
  assert.match(opengraphSource, /export const alt = `[^`]*\$\{HEADLINE\}[^`]*plain dark blue background`/);
  assert.ok(
    prerenderedManifest.icons.some(
      (icon) => icon.src === "/icon-512-maskable.png" && icon.purpose === "maskable",
    ),
  );
});
