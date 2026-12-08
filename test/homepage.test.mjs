import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTACT,
  DESCRIPTION,
  HEADLINE,
  LOCATION,
  LOCATION_LINE,
  OCEAN_COLOR,
  SITE_NAME,
  SITE_URL,
  THEME_COLOR,
  WASH_COLOR,
} from "../app/site.js";

const siteSource = await readFile(new URL("../app/site.js", import.meta.url), "utf8");
const pageSource = await readFile(new URL("../app/page.jsx", import.meta.url), "utf8");
const contactBandSource = await readFile(
  new URL("../app/contact-band.jsx", import.meta.url),
  "utf8",
);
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
  // each service card ends on one link, to that service's own page
  assert.deepEqual(
    [...services.matchAll(/<a class="serviceLink" href="([^"]+)">([^<]+)<\/a>/g)].map((match) => [
      match[1],
      match[2],
    ]),
    [
      ["/web-design-development", "More about web design and development"],
      ["/seo", "More about SEO"],
      ["/advertising", "More about advertising"],
    ],
  );
  assert.equal(services.match(/<a\b/g)?.length, 3);
  // the footer is the links to the other pages, then the domain and where he
  // is based, and nothing else
  assert.ok(
    prerenderedHome.includes(
      '<footer class="siteFooter"><nav class="footerNav" aria-label="Footer">' +
        '<a class="footerLink" href="/web-design-development">Web design and development</a>' +
        '<a class="footerLink" href="/seo">SEO</a>' +
        '<a class="footerLink" href="/advertising">Advertising</a>' +
        '<a class="footerLink" href="/about">About</a>' +
        '<a class="footerLink" href="/faq">FAQ</a>' +
        "</nav><span>emir.com.au</span><span>Based in Brisbane, QLD</span></footer>",
    ),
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
  // the contact band, which every public page shares, keeps that fallback, so
  // an unset method can never render a bare link
  assert.match(pageSource, /<ContactBand \/>/);
  assert.match(contactBandSource, /CONTACT\.href \? \(/);
  assert.match(contactBandSource, /data-placeholder="contact"/);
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

test("there is no glass: squares, hairlines, and no motion of its own", () => {
  // Nothing is blurred, shaded or lit: no backdrop filter, no gradient, no
  // drop shadow, no glow. The previous design's panes are gone, not restyled.
  assert.doesNotMatch(
    stylesSource,
    /backdrop-filter|blur\(|saturate\(|gradient\(|text-shadow|drop-shadow|mask(?:-image|-composite)?:/,
  );
  assert.doesNotMatch(stylesSource, /--glass|--lit|--sheen|--rim|--scrim|--field\b/);
  assert.doesNotMatch(stylesSource, /prefers-reduced-transparency/);
  // The only shadows are flat insets: the autofill fill and the drop target's ring.
  const shadows = [...stylesSource.matchAll(/box-shadow: ([^;]+);/g)].map((match) => match[1]);
  assert.equal(shadows.length, 2);
  for (const shadow of shadows) assert.match(shadow, /\binset\b/, `"${shadow}" should be a flat inset`);

  // Squares: where a radius is written at all, it is zero, and the icons'
  // rounded boxes are squared off.
  const radii = [...stylesSource.matchAll(/border-radius: ([^;]+);/g)].map((match) => match[1]);
  assert.ok(radii.length >= 6, "buttons, inputs and the dialog state their corners");
  assert.deepEqual([...new Set(radii)], ["0"]);
  assert.match(stylesSource, /\.serviceGlyph rect \{\n  rx: 0;\n\}/);
  // A frame is a one-pixel hairline.
  assert.match(stylesSource, /\.serviceIcon \{[^}]*border: 1px solid var\(--blue-3\);/);
  assert.match(stylesSource, /\.signinPanel \{[^}]*border: 1px solid var\(--blue-3\);/);
  assert.match(stylesSource, /\.step \{[^}]*border-top: 1px solid var\(--blue-3\);/);

  // Nothing is animated: no keyframes, so nothing loops and nothing enters on load.
  assert.equal(stylesSource.match(/@keyframes/g), null);
  assert.doesNotMatch(stylesSource, /\banimation(?:-[a-z]+)?:|infinite|scroll-timeline|view-timeline/);
  // What does move is a colour under the pointer and a smooth scroll to a
  // section, and both are written only for visitors who have not asked for less.
  const motion = stylesSource.match(
    /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}\n/,
  );
  assert.ok(motion, "the motion block is present");
  const atRest = stylesSource.replace(motion[0], "");
  assert.doesNotMatch(atRest, /\btransition(?:-[a-z]+)?:/, "a transition outside the motion block");
  assert.doesNotMatch(atRest, /scroll-behavior/, "smooth scrolling outside the motion block");
  assert.doesNotMatch(atRest, /prefers-reduced-motion/, "one motion block, not several");
  const transitions = [...motion[1].matchAll(/transition: ([^;]+);/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(transitions)].sort(), [
    "background-color 0.12s var(--ease)",
    "border-color 0.12s var(--ease)",
  ]);
  assert.match(stylesSource, /\n  --ease: cubic-bezier\(0\.37, 0, 0\.63, 1\);/);
  assert.doesNotMatch(stylesSource, /\btransform:(?! translateY\(-50%\))/, "nothing is moved or scaled");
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

// "#263fa9" -> [38, 63, 169]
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

// The design's colours, as the stylesheet has to hold them.
const TOKENS = {
  "--wash": "#fefefe",
  "--ink": "#060606",
  "--ink2": "#4d4d4d",
  "--ocean": "#263fa9",
  "--blue-1": "#f1f3f9",
  "--blue-2": "#e0e3f2",
  "--blue-3": "#c2c9e6",
  "--blue-4": "#929fd3",
  "--blue-8": "#1e3180",
  "--blue-9": "#162358",
  "--n-3": "#e0e0e0",
  "--n-6": "#767676",
  "--error": "#b42318",
};

test("the palette is the wash, the ocean and its steps, the same everywhere it is written", () => {
  // Every token, exactly, and site.js holds the same two it shares.
  for (const [name, hex] of Object.entries(TOKENS)) {
    assert.ok(stylesSource.includes(`\n  ${name}: ${hex};`), `${name} in the stylesheet should be ${hex}`);
  }
  assert.equal(OCEAN_COLOR, TOKENS["--ocean"]);
  assert.equal(WASH_COLOR, TOKENS["--wash"]);

  // No colour from outside the set is written anywhere in the stylesheet. (The
  // print sheet reuses three of them.)
  const hexes = new Set(
    [...stylesSource.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((match) => match[0].toLowerCase()),
  );
  assert.deepEqual([...hexes].sort(), Object.values(TOKENS).sort());
  // One bare colour: the ink, thinned, behind the passkey dialog.
  assert.deepEqual(
    [...stylesSource.matchAll(/rgba?\(([^)]*)\)/g)].map((match) => match[1]),
    ["6 6 6 / 0.6"],
  );
  assert.doesNotMatch(stylesSource, /\bhsla?\(|\boklch\(|color-mix\(/);

  // The previous design is gone: no orange, no navy field, under any name.
  assert.doesNotMatch(stylesSource, /e16633|c14a22|1e25a4|171d84/i);
  assert.doesNotMatch(stylesSource, /--(?:orange|navy|danger|ink-muted|ink-on-lit)\b/);
  assert.doesNotMatch(stylesSource, /225 102 51|193 74 34|30 37 164|23 29 132/);
  assert.doesNotMatch(siteSource, /BRAND_|INK_COLOR/, "the old palette's constants are gone");
  assert.doesNotMatch(siteSource, /e16633|c14a22|1e25a4|171d84/i);
  assert.deepEqual(
    [...siteSource.matchAll(/#[0-9a-f]{6}\b/gi)].map((match) => match[0]),
    [OCEAN_COLOR, WASH_COLOR],
  );

  // Light only: no second palette for a dark scheme.
  assert.match(stylesSource, /\n  color-scheme: light;/);
  assert.doesNotMatch(stylesSource, /prefers-color-scheme|color-scheme: dark|light-dark\(/);

  // Type. White lives only on the ocean or a darker blue; on the wash and in
  // the soft well it is the ink or the second ink. Every pairing the
  // stylesheet makes meets WCAG AA for body text.
  const pairs = [
    ["--wash", "--ocean", "type on the ocean bands, and a primary button"],
    ["--blue-2", "--ocean", "quiet type on the ocean bands"],
    ["--wash", "--blue-8", "a primary button under the pointer"],
    ["--wash", "--blue-9", "a primary button, pressed"],
    ["--ink", "--wash", "headings"],
    ["--ink", "--blue-1", "headings in the well"],
    ["--ink2", "--wash", "body"],
    ["--ink2", "--blue-1", "body in the well"],
    ["--ocean", "--wash", "a wash button, an outline button, a link"],
    ["--ocean", "--blue-1", "the step numbers in the well"],
    ["--ocean", "--blue-2", "a wash or outline button under the pointer"],
    ["--ocean", "--blue-3", "a wash or outline button, pressed"],
    ["--error", "--wash", "a form error"],
  ];
  for (const [ink, ground, what] of pairs) {
    const ratio = contrast(TOKENS[ink], TOKENS[ground]);
    assert.ok(ratio >= 4.5, `${what}: ${ink} on ${ground} is ${ratio.toFixed(2)}:1`);
  }
  // --blue-4 is too faint for type on the ocean, so it never carries any.
  assert.ok(contrast(TOKENS["--blue-4"], TOKENS["--ocean"]) < 4.5);
  assert.doesNotMatch(stylesSource, /(?:^|[\s;{])color: var\(--blue-4\)/);
  // The edge of an input has to show against the page.
  assert.ok(contrast(TOKENS["--n-6"], TOKENS["--wash"]) >= 3);
  assert.match(stylesSource, /\.signinField input \{[^}]*border: 1px solid var\(--n-6\);/);

  // The favicon is the mark as it was drawn, white on its own blue tile: the
  // restyle gives the logo no new colour.
  assert.deepEqual(
    [...faviconSource.matchAll(/fill="([^"]+)"/g)].map((match) => match[1]),
    ["#1e25a4", "#ffffff"],
  );

  // The social card takes its colours from site.js.
  for (const name of ["THEME_COLOR", "WASH_COLOR"]) {
    assert.match(opengraphSource, new RegExp(`\\b${name}\\b`));
  }
  assert.doesNotMatch(opengraphSource, /#[0-9a-f]{3,8}\b|rgba?\(\d/i);
  assert.doesNotMatch(opengraphSource, /BRAND_|INK_COLOR/);
});

test("the page is the wash, between ocean bands that swap a control's colours once", () => {
  assert.match(stylesSource, /\nbody \{\n  margin: 0;\n  background: var\(--wash\);/);
  assert.match(stylesSource, /\n\.page \{[^}]*\n  background: var\(--wash\);\n\}/);
  assert.match(stylesSource, /\n\.notesPage \{[^}]*\n  background: var\(--wash\);/);

  // The ocean bands, and only these: the header, the hero, the closing
  // contact band, the footer, and the bar of the private page.
  const bands = stylesSource.match(
    /\n\.siteHeader,\n\.pageHome \.hero,\n\.contact,\n\.siteFooter,\n\.notesHeader \{\n([^}]*)\}/,
  )?.[1];
  assert.ok(bands, "the ocean bands are one rule");
  assert.match(bands, /\n  background: var\(--ocean\);\n  color: var\(--wash\);\n$/);
  // Besides the bands, the ocean fills two things: what the browser shows past
  // either end of the page, and the tag on an attached PDF.
  assert.equal(stylesSource.match(/background(?:-color)?: var\(--ocean\);/g)?.length, 3);
  assert.match(stylesSource, /\.notesAttachmentKind \{[^}]*background: var\(--ocean\);/);
  // Inside a band a button is the wash button, and the ring is the wash: an
  // ocean ring would not show on the ocean.
  for (const line of [
    "--focus: var(--wash);",
    "--btn-fill: var(--wash);",
    "--btn-ink: var(--ocean);",
    "--btn-hover: var(--blue-2);",
  ]) {
    assert.ok(bands.includes(`  ${line}\n`), `an ocean band sets ${line}`);
  }
  // On the wash a button is the primary, and the ring is the ocean.
  const onWash = stylesSource.match(/\n:root,\n\.passkeyDialog \{\n([^}]*)\}/)?.[1];
  assert.ok(onWash, "the wash defaults are one rule");
  for (const line of [
    "--focus: var(--ocean);",
    "--btn-fill: var(--ocean);",
    "--btn-ink: var(--wash);",
    "--btn-hover: var(--blue-8);",
    "--btn-active: var(--blue-9);",
  ]) {
    assert.ok(onWash.includes(`  ${line}\n`), `the wash sets ${line}`);
  }
  // The ring: two pixels, sharp, clear of the control.
  assert.match(
    stylesSource,
    /\n:focus-visible \{\n  outline: 2px solid var\(--focus\);\n  outline-offset: 2px;\n\}/,
  );
  assert.ok(contrast(TOKENS["--ocean"], TOKENS["--wash"]) >= 3, "the ring shows on the wash");
  // Two things take focus without a ring of their own: the dialog, which hands
  // focus to what is inside it, and the editor, whose sheet shows it instead.
  assert.equal(stylesSource.match(/outline: (?:none|0);/g)?.length, 2);
  assert.match(stylesSource, /\.passkeyDialog \{[^}]*outline: none;/);
  assert.match(stylesSource, /\.notesEditor \{[^}]*outline: none;/);
  assert.match(
    stylesSource,
    /\.notesWorkspace:focus-within \{\n  border-color: var\(--ocean\);\n\}/,
  );

  // The well under "How I work" is the soft blue.
  assert.match(stylesSource, /\n\.process \{\n  background: var\(--blue-1\);\n\}/);

  // Nothing is drawn behind the content: no picture, and no layer but the
  // footer's rule.
  assert.doesNotMatch(stylesSource, /url\(/);
  assert.deepEqual(
    [...stylesSource.matchAll(/\n([^\n{}]*)::(?:before|after)[^{]*\{/g)].map((match) => match[1].trim()),
    [".siteFooter", ".signinDivider"],
  );
});

test("the type is three families served from this site, never from a font CDN", async () => {
  // The layout loads local files, and hands each family to the stylesheet.
  assert.match(layoutSource, /from "next\/font\/local"/);
  assert.doesNotMatch(layoutSource, /next\/font\/google/);
  const files = [...layoutSource.matchAll(/path: "\.\.\/(assets\/fonts\/[^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(files, [
    "assets/fonts/funnel-display-latin-400-normal.woff2",
    "assets/fonts/funnel-display-latin-500-normal.woff2",
    "assets/fonts/inter-latin-400-normal.woff2",
    "assets/fonts/inter-latin-500-normal.woff2",
    "assets/fonts/inter-latin-700-normal.woff2",
    "assets/fonts/ibm-plex-mono-latin-400-normal.woff2",
    "assets/fonts/ibm-plex-mono-latin-500-normal.woff2",
  ]);
  for (const file of files) {
    const bytes = await readFile(new URL(`../${file}`, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString("latin1"), "wOF2", `${file} should be a WOFF2 font`);
  }
  // Each family ships with its licence.
  const shipped = await readdir(new URL("../assets/fonts", import.meta.url));
  for (const licence of ["LICENSE-funnel-display.txt", "LICENSE-inter.txt", "LICENSE-ibm-plex-mono.txt"]) {
    assert.ok(shipped.includes(licence), `${licence} should sit beside the fonts`);
  }
  for (const variable of ["--font-display", "--font-text", "--font-code"]) {
    assert.ok(layoutSource.includes(`variable: "${variable}"`), `the layout sets ${variable}`);
    assert.ok(stylesSource.includes(`var(${variable})`), `the stylesheet reads ${variable}`);
  }
  assert.match(stylesSource, /\nh1,\nh2,\nh3 \{\n  font-family: var\(--font-stack-display\);\n\}/);
  assert.match(stylesSource, /\n  font-family: var\(--font-stack-text\);/);
  assert.match(stylesSource, /\.siteFooter \{[^}]*font-family: var\(--font-stack-code\);/);
  // The line under the consultant line is body type, at normal tracking.
  assert.match(
    stylesSource,
    /\.heroLocation \{\n  margin: 4px 0 0;\n  color: var\(--blue-2\);\n\}/,
  );
  // No faux bold or slanted type, and the display face is never italic.
  assert.match(stylesSource, /\n  font-synthesis: none;/);
  assert.doesNotMatch(stylesSource, /font-style: italic|text-transform: uppercase/);

  // No page, and no source file, reaches for a font host. The policy would
  // refuse it anyway: font-src is 'self'.
  const sources = await textFilesUnder(new URL("../app", import.meta.url).pathname);
  for (const [path, contents] of [
    ...sources,
    ["homepage", prerenderedHome],
    ["sign-in", prerenderedSignIn],
    ["404", prerenderedNotFound],
  ]) {
    assert.doesNotMatch(contents, /fonts\.googleapis|fonts\.gstatic|use\.typekit|boat\.dev/i, `${path} names a font host`);
  }
  // The display and text faces are preloaded on the pages people land on, and
  // every font a page asks for comes from this site's own build.
  for (const [name, html, least] of [
    ["homepage", prerenderedHome, 2],
    ["sign-in", prerenderedSignIn, 2],
    ["404", prerenderedNotFound, 0],
  ]) {
    const fonts = [...html.matchAll(/<link\b[^>]*\bas="font"[^>]*>/g)].map(
      (match) => match[0].match(/href="([^"]+)"/)?.[1],
    );
    assert.ok(fonts.length >= least, `${name} should preload its display and text faces`);
    for (const href of fonts) {
      assert.match(href, /^\/_next\/static\/media\/[^/]+\.woff2$/, `${name} loads a font from elsewhere`);
    }
  }

  // The social card sets the headline in the display face, from a file here.
  assert.match(opengraphSource, /assets\/fonts\/funnel-display-latin-500-normal\.woff"/);
  assert.match(opengraphSource, /fontFamily: "Funnel Display"/);
});

test("manifest, theme-color and the stylesheet share one ocean blue", () => {
  // The spec's ocean, exactly: a deep blue, not black and not the old navy.
  assert.equal(THEME_COLOR, "#263fa9");
  assert.equal(THEME_COLOR, OCEAN_COLOR);
  assert.match(siteSource, /export const THEME_COLOR = OCEAN_COLOR;/);
  const [red, green, blue] = channels(THEME_COLOR);
  assert.ok(blue >= 0x80 && blue > 2 * red && blue > 2 * green, `${THEME_COLOR} should be blue`);
  assert.equal(prerenderedManifest.background_color, THEME_COLOR);
  assert.equal(prerenderedManifest.theme_color, THEME_COLOR);
  for (const html of [prerenderedHome, prerenderedSignIn, prerenderedNotFound]) {
    assert.ok(html.includes(`<meta name="theme-color" content="${THEME_COLOR}"/>`));
  }
  assert.ok(stylesSource.includes(`\n  --ocean: ${THEME_COLOR};`));
  // The header is the ocean and runs under the iOS status bar, whose text has
  // to be white.
  assert.match(layoutSource, /statusBarStyle: "black-translucent"/);
  assert.ok(
    prerenderedHome.includes(
      '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>',
    ),
  );
  assert.ok(contrast("#ffffff", THEME_COLOR) >= 7, "white status bar text on the ocean");
  // Past either end of the page the browser shows the same blue.
  assert.match(stylesSource, /\n  background: var\(--ocean\);\n  color: var\(--ink\);/);
  // The social card is drawn on the same colour, with the same words.
  assert.match(opengraphSource, /backgroundColor: THEME_COLOR/);
  assert.match(opengraphSource, /color: WASH_COLOR/);
  assert.match(opengraphSource, /export const alt = `[^`]*\$\{HEADLINE\}[^`]*plain dark blue background`/);
  assert.match(opengraphSource, /const LINES = \["Websites, search", "and ads that", "bring customers"\];/);
  assert.ok(
    prerenderedManifest.icons.some(
      (icon) => icon.src === "/icon-512-maskable.png" && icon.purpose === "maskable",
    ),
  );
});
