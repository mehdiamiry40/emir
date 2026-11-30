import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_COLOR,
  BRAND_COLOR_DEEP,
  BRAND_NAVY,
  BRAND_NAVY_DEEP,
  CONTACT,
  DESCRIPTION,
  INK_COLOR,
  SIGNAL_COLOR,
  THEME_COLOR,
} from "../app/site.js";

const siteSource = await readFile(new URL("../app/site.js", import.meta.url), "utf8");
const pageSource = await readFile(new URL("../app/page.jsx", import.meta.url), "utf8");
const layoutSource = await readFile(
  new URL("../app/layout.jsx", import.meta.url),
  "utf8",
);
const signalSource = await readFile(
  new URL("../app/signal-field.jsx", import.meta.url),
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
  assert.match(prerenderedHome, /class="heroQuote" data-text="Rise above the noise\."/);
  assert.match(prerenderedHome, /aria-label="Rise above the noise\."/);
  assert.match(signalSource, /RAY_COUNT\s*=\s*128/);
  assert.match(signalSource, /visibilitychange/);
  assert.match(prerenderedHome, /data-ray-count="128"/);
  assert.match(prerenderedHome, /<canvas class="signalCanvas"><\/canvas>/);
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

  // the statement is the only h1, followed by the plain consultant line
  assert.equal(prerenderedHome.match(/<h1[ >]/g)?.length, 1);
  assert.match(prerenderedHome, /<h1 class="heroQuote"[^>]*>Rise above the noise\.<\/h1>/);
  assert.match(prerenderedHome, />Web, SEO and advertising consultant\.</);

  // the eagle and its signal sit inside the hero, as its emblem
  const hero = prerenderedHome.slice(order[1], order[2]);
  assert.match(hero, /data-ray-count="128"/);
  assert.match(hero, /aria-label="Animate eagle"/);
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
  assert.match(
    prerenderedHome,
    /<footer class="siteFooter"><span>emir\.com\.au<\/span><\/footer>/,
  );
});

test("homepage invents no contact details, business identity, claims or copyright date", () => {
  if (CONTACT.href === null) {
    // no contact method exists yet: a labelled placeholder, never a made-up one
    assert.match(prerenderedHome, /data-placeholder="contact"/);
    assert.match(prerenderedHome, />Placeholder: contact method to be added\.</);
    assert.doesNotMatch(prerenderedHome, /href="(?:mailto|tel|sms):/i);
    assert.doesNotMatch(prerenderedHome, /<form/i);
  } else {
    assert.ok(prerenderedHome.includes(`href="${CONTACT.href}"`));
    assert.doesNotMatch(prerenderedHome, /data-placeholder=/);
  }
  assert.match(siteSource, /export const CONTACT = \{ href: null, label: null \};/);
  assert.doesNotMatch(
    prerenderedHome,
    /LocalBusiness|PostalAddress|streetAddress|"telephone"|Marshall Road|A Plus|Caraway/i,
  );
  assert.doesNotMatch(prerenderedHome, /©|&copy;|copyright/i);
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

test("description and social tags describe the same site", () => {
  assert.ok(
    prerenderedHome.includes(`<meta name="description" content="${DESCRIPTION}"/>`),
  );
  assert.equal(prerenderedManifest.description, DESCRIPTION);
  for (const tag of [
    '<meta property="og:title" content="EMIR"/>',
    '<meta property="og:description" content="EMIR — Rise above the noise."/>',
    '<meta property="og:url" content="https://www.emir.com.au"/>',
    '<meta name="twitter:card" content="summary_large_image"/>',
    '<meta name="twitter:title" content="EMIR"/>',
    '<meta name="twitter:description" content="EMIR — Rise above the noise."/>',
  ]) {
    assert.ok(prerenderedHome.includes(tag), `missing ${tag}`);
  }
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

  // the eagle's flap answers a click; nothing loops, and nothing enters on load
  assert.deepEqual(stylesSource.match(/@keyframes\s+[\w-]+/g), ["@keyframes flap"]);
  assert.doesNotMatch(stylesSource, /infinite|fadeUp|signalIn/);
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
    ["--night-channels", THEME_COLOR],
  ]) {
    assert.ok(
      stylesSource.includes(`\n  ${property}: ${channels(hex).join(" ")};`),
      `${property} in the stylesheet should be ${hex}`,
    );
  }

  // The signal and the focus ring are the orange. A surface that carries type
  // is its darker step, under white type: white on the orange itself misses AA.
  assert.equal(SIGNAL_COLOR, BRAND_COLOR);
  assert.match(stylesSource, /\n  --signal: rgb\(var\(--orange\)\);/);
  assert.match(stylesSource, /\n  --focus: rgb\(var\(--orange\)\);/);
  assert.match(stylesSource, /\n  --lit: rgb\(var\(--orange-deep\)\);/);
  assert.match(stylesSource, /\n  --ink-on-lit: #ffffff;/);
  assert.ok(contrast("#ffffff", BRAND_COLOR) < 4.5, "white on the orange misses AA");
  assert.ok(contrast("#ffffff", BRAND_COLOR_DEEP) >= 4.5, "white on the darker orange meets AA");
  assert.ok(stylesSource.includes(`\n  --ink: ${INK_COLOR};`));
  assert.ok(
    signalSource.includes(`FALLBACK_INK = "rgb(${channels(BRAND_COLOR).join(", ")})"`),
    "the signal's fallback colour should be the orange",
  );
  assert.ok(
    faviconSource.includes(`fill="${BRAND_NAVY}"`),
    "the favicon tile should be the navy",
  );

  // No hue from outside the pair is left behind: every orb, glow and tint
  // reads one of the palette's properties, or is white, black or the night.
  assert.doesNotMatch(stylesSource, /--(cobalt|electric|violet|teal|ember|rose)\b/);
  const orbHues = new Set(
    [...stylesSource.matchAll(/rgb\(var\(--([a-z-]+)\)/g)].map((match) => match[1]),
  );
  assert.deepEqual(
    [...orbHues].sort(),
    ["navy", "navy-deep", "night-channels", "orange", "orange-deep"],
  );
  const night = channels(THEME_COLOR).join(" ");
  const literals = [...stylesSource.matchAll(/rgb\((\d+ \d+ \d+)(?= \/|\))/g)]
    .map((match) => match[1])
    .filter((value) => !["255 255 255", "0 0 0", night].includes(value));
  // The fallback block restates --navy-deep, and the shadow under a pane is a
  // near-black; nothing else is written as a bare colour.
  assert.deepEqual(
    [...new Set(literals)].sort(),
    ["2 3 12", channels(BRAND_NAVY_DEEP).join(" ")].sort(),
  );

  // The social card takes every colour from site.js.
  for (const name of ["BRAND_NAVY", "BRAND_NAVY_DEEP", "BRAND_COLOR", "BRAND_COLOR_DEEP"]) {
    assert.match(opengraphSource, new RegExp(`\\b${name}\\b`));
  }
  assert.doesNotMatch(opengraphSource, /#[0-9a-f]{3,8}\b|rgba?\(\d/i);
});

test("manifest, theme-color and the stylesheet share one dark background color", () => {
  assert.match(THEME_COLOR, /^#[0-9a-f]{6}$/);
  // a dark navy: every channel low, blue the strongest, and not flat black
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(THEME_COLOR.slice(at, at + 2), 16));
  assert.ok(red < 0x20 && green < 0x20 && blue < 0x40, `${THEME_COLOR} should be dark`);
  assert.ok(blue > red && blue > green && blue >= 0x18, `${THEME_COLOR} should be navy`);
  assert.equal(prerenderedManifest.background_color, THEME_COLOR);
  assert.equal(prerenderedManifest.theme_color, THEME_COLOR);
  assert.ok(
    prerenderedHome.includes(`<meta name="theme-color" content="${THEME_COLOR}"/>`),
  );
  assert.ok(stylesSource.includes(`--night: ${THEME_COLOR};`));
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
  assert.match(opengraphSource, /export const alt =\s+"[^"]*dark navy background"/);
  assert.ok(
    prerenderedManifest.icons.some(
      (icon) => icon.src === "/icon-512-maskable.png" && icon.purpose === "maskable",
    ),
  );
});
