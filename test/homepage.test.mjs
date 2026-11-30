import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { CONTACT, DESCRIPTION, THEME_COLOR } from "../app/site.js";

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

test("homepage is one page: statement, three services, contact, footer", () => {
  const order = [
    'class="siteHeader"',
    'class="hero"',
    'id="services"',
    'id="contact"',
    'class="siteFooter"',
  ].map((marker) => prerenderedHome.indexOf(marker));
  assert.ok(order.every((index) => index > 0), "every section is rendered");
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "sections keep their order");

  // the statement is the only h1, followed by the plain consultant line
  assert.equal(prerenderedHome.match(/<h1[ >]/g)?.length, 1);
  assert.match(prerenderedHome, /<h1 class="heroQuote"[^>]*>Rise above the noise\.<\/h1>/);
  assert.match(prerenderedHome, />Web, SEO and advertising consultant\.</);

  assert.deepEqual(
    [...prerenderedHome.matchAll(/<h3 class="serviceName">([^<]+)<\/h3>/g)].map(
      (match) => match[1],
    ),
    ["Web design and development", "SEO", "Advertising"],
  );

  // header and hero links land on sections that exist
  for (const id of ["services", "contact"]) {
    assert.match(prerenderedHome, new RegExp(`href="#${id}"`));
    assert.equal(prerenderedHome.match(new RegExp(` id="${id}"`, "g"))?.length, 1);
  }
  assert.match(
    prerenderedHome,
    /<footer class="siteFooter"><span>emir\.com\.au<\/span><\/footer>/,
  );
});

test("homepage invents no contact details, business identity or copyright date", () => {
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
  assert.doesNotMatch(
    prerenderedHome,
    /LocalBusiness|PostalAddress|streetAddress|"telephone"|Marshall Road/i,
  );
  assert.doesNotMatch(prerenderedHome, /©|&copy;|copyright/i);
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

test("glass panels have a solid fallback and honour reduced transparency", () => {
  assert.match(stylesSource, /-webkit-backdrop-filter: var\(--glass-filter\);\s+backdrop-filter: var\(--glass-filter\);/);
  assert.match(
    stylesSource,
    /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/,
  );
  const reduced = stylesSource.match(
    /@media \(prefers-reduced-transparency: reduce\) \{([\s\S]*?)\n\}\n/,
  )?.[1];
  assert.ok(reduced, "reduced-transparency block is present");
  assert.match(reduced, /--glass-filter: none;/);
  assert.match(reduced, /--glass-fill: #[0-9a-f]{6};/);
  // nothing animates on its own outside a no-preference motion query
  assert.doesNotMatch(stylesSource, /fadeUp|signalIn/);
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

test("manifest, theme-color and the stylesheet share one background color", () => {
  assert.match(THEME_COLOR, /^#[0-9a-f]{6}$/);
  assert.equal(prerenderedManifest.background_color, THEME_COLOR);
  assert.equal(prerenderedManifest.theme_color, THEME_COLOR);
  assert.ok(
    prerenderedHome.includes(`<meta name="theme-color" content="${THEME_COLOR}"/>`),
  );
  assert.ok(stylesSource.includes(`--mist: ${THEME_COLOR};`));
  // the social card is drawn on the same color, and says so
  assert.match(opengraphSource, /backgroundColor: THEME_COLOR/);
  assert.match(opengraphSource, /export const alt = "[^"]*pale mist background"/);
  assert.ok(
    prerenderedManifest.icons.some(
      (icon) => icon.src === "/icon-512-maskable.png" && icon.purpose === "maskable",
    ),
  );
});
