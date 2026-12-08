import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { uncoveredInlineScripts } from "../lib/csp-inline.mjs";
import { CSP_HASH_PLACEHOLDER } from "../lib/csp-policy.mjs";
import { CONTACT, DESCRIPTION, OCEAN_COLOR, SITE_URL, WASH_COLOR } from "../app/site.js";

/*
 * The content pages: the three service pages, About and the FAQ.
 *
 * What each one has to be is written out here in full, word for word, rather
 * than read back from app/content.js: a change to a title, a heading or an
 * answer has to be made twice, once on purpose.
 */

const SERVICE_BLURBS = {
  web: "Planning, designing and building websites.",
  seo: "Search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it.",
  ads: "Planning, setting up and managing ad campaigns.",
};

const PAGES = [
  {
    path: "/web-design-development",
    file: "web-design-development.html",
    title: "Web Design and Development Brisbane | EMIR",
    description:
      "Web design and development from EMIR, a web, SEO and advertising consultant based in Brisbane, QLD: planning, designing and building websites.",
    h1: "Web design and development",
    line: SERVICE_BLURBS.web,
    types: ["Service", "BreadcrumbList"],
    service: "Web design and development",
    h2: [
      "What the work involves",
      "How I work",
      "Web design and development in Brisbane",
      "Related pages",
      "Get in touch about web, SEO or advertising work.",
    ],
    points: ["Planning", "Design", "Build", "Checks before launch"],
    related: ["/seo", "/advertising", "/about", "/faq"],
  },
  {
    path: "/seo",
    file: "seo.html",
    title: "SEO Consultant Brisbane | EMIR",
    description:
      "Search engine optimisation from EMIR, a web, SEO and advertising consultant based in Brisbane, QLD: working on a site’s content and technical setup.",
    h1: "SEO",
    line: SERVICE_BLURBS.seo,
    types: ["Service", "BreadcrumbList"],
    service: "SEO",
    h2: [
      "What the work involves",
      "How I work",
      "An SEO consultant in Brisbane",
      "Related pages",
      "Get in touch about web, SEO or advertising work.",
    ],
    points: ["Review", "Page planning", "Content", "Technical setup"],
    related: ["/web-design-development", "/advertising", "/about", "/faq"],
  },
  {
    path: "/advertising",
    file: "advertising.html",
    title: "Advertising Consultant Brisbane | EMIR",
    description:
      "Advertising from EMIR, a web, SEO and advertising consultant based in Brisbane, QLD: planning, setting up and managing ad campaigns.",
    h1: "Advertising",
    line: SERVICE_BLURBS.ads,
    types: ["Service", "BreadcrumbList"],
    service: "Advertising",
    h2: [
      "What the work involves",
      "How I work",
      "An advertising consultant in Brisbane",
      "Related pages",
      "Get in touch about web, SEO or advertising work.",
    ],
    points: ["Planning", "Setting up", "Managing", "Adjusting"],
    related: ["/web-design-development", "/seo", "/about", "/faq"],
  },
  {
    path: "/about",
    file: "about.html",
    title: "About EMIR | Web, SEO and Advertising Consultant in Brisbane",
    description:
      "EMIR is a web, SEO and advertising consultant based in Brisbane, QLD. Services: web design and development, search engine optimisation and advertising.",
    h1: "About",
    line: "EMIR is a web, SEO and advertising consultant based in Brisbane, QLD.",
    types: ["AboutPage"],
    h2: [
      "Services",
      "How I work",
      "Questions",
      "Get in touch about web, SEO or advertising work.",
    ],
    related: ["/web-design-development", "/seo", "/advertising", "/faq"],
  },
  {
    path: "/faq",
    file: "faq.html",
    title: "FAQ | EMIR, Web, SEO and Advertising Consultant Brisbane",
    description:
      "Answers about EMIR’s web design and development, SEO and advertising work, how the work runs, and how to get in touch.",
    h1: "Frequently asked questions",
    line: "Answers about the services, how the work runs and how to get in touch.",
    types: ["FAQPage"],
    related: ["/web-design-development", "/seo", "/advertising"],
  },
];

// The questions on the FAQ and their answers, as a reader gets them.
const QUESTIONS = [
  [
    "What services do you offer?",
    "EMIR offers three services: web design and development, SEO and advertising.",
  ],
  ["Where are you based?", "EMIR is based in Brisbane, QLD."],
  [
    "How do you work?",
    "The work runs in three steps. Discover: learning what the site or campaign is for and who it needs to reach. Design and build: planning the work, then designing, building or setting it up. Launch and refine: putting it live, then reviewing it and making adjustments.",
  ],
  [
    "Do you work on websites, search and ads together?",
    "Yes. EMIR offers all three services: web design and development, SEO and advertising.",
  ],
  [
    "What does web design and development involve?",
    "Planning, designing and building websites. That covers working out which pages the site needs, designing their layout and look, building the site and checking it on desktop and mobile screens before it goes live.",
  ],
  [
    "What is SEO?",
    "SEO is search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it.",
  ],
  [
    "What does advertising involve?",
    "Planning, setting up and managing ad campaigns. That covers working out what a campaign is for and who it needs to reach, setting it up, and looking after it while it runs.",
  ],
  ["How can I get in touch?", "By email, at mehdi@emir.com.au."],
];

// The business, as every block of structured data that names it gives it.
const BUSINESS = {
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
};

const STEPS = [
  ["Discover", "Learning what the site or campaign is for and who it needs to reach."],
  ["Design and build", "Planning the work, then designing, building or setting it up."],
  ["Launch and refine", "Putting it live, then reviewing it and making adjustments."],
];

const FOOTER =
  '<nav class="footerNav" aria-label="Footer">' +
  '<a class="footerLink" href="/web-design-development">Web design and development</a>' +
  '<a class="footerLink" href="/seo">SEO</a>' +
  '<a class="footerLink" href="/advertising">Advertising</a>' +
  '<a class="footerLink" href="/about">About</a>' +
  '<a class="footerLink" href="/faq">FAQ</a>' +
  "</nav><span>emir.com.au</span><span>Based in Brisbane, QLD</span>";

async function prerendered(file) {
  return readFile(new URL(`../.next/server/app/${file}`, import.meta.url), "utf8");
}

const home = await prerendered("index.html");
for (const page of PAGES) page.html = await prerendered(page.file);
const sitemap = await prerendered("sitemap.xml.body");
const robots = await prerendered("robots.txt.body");

function decode(text) {
  return text
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// A piece of markup as a reader gets it: no comments, no tags.
function words(html) {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

// A page's text as a reader gets it: no scripts, no styles, no tags.
function visibleText(html) {
  return decode(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  );
}

// Every block of structured data in a page, parsed.
function structuredData(html) {
  return [
    ...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => JSON.parse(match[1]));
}

function metaOf(html) {
  return {
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    titles: html.match(/<title>/g)?.length,
    description: decode(html.match(/<meta name="description" content="([^"]*)"\/>/)?.[1] ?? ""),
    descriptions: html.match(/<meta name="description"/g)?.length,
    canonical: [...html.matchAll(/<link rel="canonical" href="([^"]*)"\/>/g)].map((m) => m[1]),
    h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => words(m[1])),
  };
}

// Everything a search engine or a reader is told: the words on the page, the
// title, the description and the social tags, and the structured data.
function everythingSaid(html) {
  const tags = [...html.matchAll(/<meta (?:name|property)="[^"]*" content="([^"]*)"\/>/g)].map(
    (match) => decode(match[1]),
  );
  return [
    visibleText(html),
    metaOf(html).title,
    ...tags,
    ...structuredData(html).map((block) => JSON.stringify(block)),
  ].join("\n");
}

test("each content page is prerendered with its own title, description, h1 and canonical", () => {
  for (const page of PAGES) {
    const meta = metaOf(page.html);
    assert.deepEqual(
      meta,
      {
        title: page.title,
        titles: 1,
        description: page.description,
        descriptions: 1,
        canonical: [`${SITE_URL}${page.path}`],
        h1: [page.h1],
      },
      `${page.path} head and h1`,
    );
    assert.ok(page.title.length <= 60, `${page.path}: the title is ${page.title.length} characters`);
    assert.ok(
      page.description.length <= 160,
      `${page.path}: the description is ${page.description.length} characters`,
    );
    // The h1 is the hero's title, with the page's one line under it.
    assert.ok(
      page.html.includes(
        `<h1 class="heroTitle" id="hero-title">${page.h1}</h1><p class="heroLine">${page.line}</p>`,
      ),
      `${page.path}: the hero should hold the h1 and its line`,
    );
    // The social tags say the same as the page's own.
    for (const tag of [
      `<meta property="og:title" content="${page.title}"/>`,
      `<meta property="og:description" content="${page.description}"/>`,
      `<meta property="og:url" content="${SITE_URL}${page.path}"/>`,
      '<meta property="og:site_name" content="EMIR"/>',
      `<meta name="twitter:title" content="${page.title}"/>`,
      `<meta name="twitter:description" content="${page.description}"/>`,
    ]) {
      assert.ok(page.html.includes(tag), `${page.path} is missing ${tag}`);
    }
    // Indexable: nothing tells a search engine to stay away.
    assert.doesNotMatch(page.html, /noindex|nofollow/, `${page.path} should be indexable`);
  }

  // No two public pages share a title, a description or an h1, the homepage included.
  const all = [metaOf(home), ...PAGES.map((page) => metaOf(page.html))];
  for (const key of ["title", "description"]) {
    assert.equal(new Set(all.map((meta) => meta[key])).size, all.length, `every ${key} is unique`);
  }
  assert.equal(new Set(all.flatMap((meta) => meta.h1)).size, all.length, "every h1 is unique");
  // The homepage keeps its own.
  assert.equal(all[0].title, "EMIR");
  assert.equal(all[0].description, DESCRIPTION);
  assert.deepEqual(all[0].canonical, [SITE_URL]);
});

test("the sitemap lists the homepage and every content page, and robots still allows them", () => {
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
    [SITE_URL, ...PAGES.map((page) => `${SITE_URL}${page.path}`)],
  );
  // No dates: the site has no date source, and the sitemap invents none.
  assert.doesNotMatch(sitemap, /lastmod/i);
  assert.match(robots, /Allow: \/\n/);
  assert.deepEqual(
    [...robots.matchAll(/Disallow: (\S+)/g)].map((match) => match[1]),
    ["/admin", "/signin", "/api/"],
  );
  assert.match(robots, /Sitemap: https:\/\/www\.emir\.com\.au\/sitemap\.xml/);
});

test("structured data: a Service and a breadcrumb per service, an AboutPage, and the FAQ as it reads", () => {
  for (const page of PAGES) {
    const blocks = structuredData(page.html);
    assert.deepEqual(
      blocks.map((block) => block["@type"]),
      page.types,
      `${page.path} structured data types`,
    );
    for (const block of blocks) assert.equal(block["@context"], "https://schema.org");

    if (page.service) {
      const key = Object.keys(SERVICE_BLURBS)[PAGES.indexOf(page)];
      // Every property is listed here, so nothing else is in it.
      assert.deepEqual(blocks, [
        {
          "@context": "https://schema.org",
          "@type": "Service",
          name: page.service,
          serviceType: page.service,
          description: SERVICE_BLURBS[key],
          url: `${SITE_URL}${page.path}`,
          provider: BUSINESS,
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            {
              "@type": "ListItem",
              position: 2,
              name: page.service,
              item: `${SITE_URL}${page.path}`,
            },
          ],
        },
      ]);
    }
  }

  assert.deepEqual(structuredData(PAGES[3].html), [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "About EMIR",
      url: `${SITE_URL}/about`,
      mainEntity: BUSINESS,
    },
  ]);

  // The FAQ: the questions and answers on the page, word for word, and no others.
  const faq = PAGES[4].html;
  const shown = [
    ...faq.matchAll(
      /<div class="faqItem split"><h2 class="faqQuestion">([\s\S]*?)<\/h2><p class="faqAnswer splitBody">([\s\S]*?)<\/p><\/div>/g,
    ),
  ].map((match) => [words(match[1]), words(match[2])]);
  assert.deepEqual(shown, QUESTIONS);
  assert.equal(faq.match(/class="faqItem/g)?.length, QUESTIONS.length);
  assert.deepEqual(structuredData(faq), [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: QUESTIONS.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ]);

  // The homepage's block is the business alone, as it was.
  assert.deepEqual(structuredData(home), [{ "@context": "https://schema.org", ...BUSINESS }]);
});

test("the content pages state only what the homepage already does", () => {
  for (const page of PAGES) {
    const said = everythingSaid(page.html);
    const text = visibleText(page.html);

    // The words the brief bans outright,
    for (const banned of [
      /client/i,
      /testimonial/i,
      /award/i,
      /guarantee/i,
      /years/i,
      /results/i,
      /\$/,
      /%/,
      /phone/i,
    ]) {
      assert.doesNotMatch(said, banned, `${page.path} should not say ${banned}`);
    }
    // and the homepage's own guard against a claim: no result, superlative,
    // price, review, credential, timeline or promise.
    assert.doesNotMatch(
      said,
      /\byears?\b|\bresults?\b|\bbest\b|\bleading\b|\bexperts?\b|\bexperienced?\b|\bcertifi|\bpartner|\bqualifi|\baccredit|\brank(?:s|ed|ing|ings)?\b|\bproven\b|\btrusted\b|\btop\b|#1|\bnumber one\b|\bfirst page\b|\bcase stud|\bcustomer reviews?\b|\bstars?\b|\brated\b|\bprices?\b|\bpricing\b|\bquotes?\b|\bfree\b|\bcheap|\baffordable\b|\bdiscount|\bweeks?\b|\bmonths?\b|\bdays?\b|\bhours?\b|\b24\/7\b|\bpromise|\bdisclaimer|\b1800\b|\b1300\b/i,
      `${page.path} should make no claim`,
    );
    // No name of a platform, tool or other business.
    assert.doesNotMatch(
      said,
      /\b(?:google|facebook|meta ads|instagram|tiktok|linkedin|youtube|bing|wordpress|shopify|wix|squarespace|webflow|a plus|caraway)\b/i,
      `${page.path} should name no platform or other business`,
    );

    // The only numerals a reader sees are the three step numbers, where the
    // page shows the steps: no price, year, count, postcode or phone number.
    assert.deepEqual(
      text.match(/\d+/g) ?? [],
      page.path === "/faq" ? [] : ["1", "2", "3"],
      `${page.path} numerals`,
    );
    assert.doesNotMatch(page.html, /©|&copy;|copyright/i);

    // One contact method: the email address in app/site.js. No phone, text
    // line or form, and no street address in the words or the data.
    const contactLinks = [
      ...page.html.matchAll(/<a\b[^>]*href="((?:mailto|tel|sms|https?):[^"]*)"/gi),
    ].map((match) => match[1]);
    assert.deepEqual(
      contactLinks,
      page.path === "/faq" ? [CONTACT.href, CONTACT.href] : [CONTACT.href],
      `${page.path} links out only to the email address`,
    );
    assert.doesNotMatch(page.html, /<form|<input|<textarea|<button/i, `${page.path} has no form`);
    assert.doesNotMatch(
      page.html,
      /streetAddress|postalCode|postOfficeBoxNumber|telephone|faxNumber|LocalBusiness|openingHours|priceRange|aggregateRating|"review"|"offers"|areaServed/i,
    );
    assert.doesNotMatch(
      text,
      /\b(?:Street|St|Road|Rd|Avenue|Ave|Terrace|Tce|Parade|Pde|Highway|Hwy|Boulevard|Blvd|Crescent|Cres|P\.?O\.? Box)\b/,
    );
    // Where he is based is the city and the state, as the homepage gives them.
    assert.ok(text.includes("Brisbane, QLD"), `${page.path} says where he is based`);
    assert.doesNotMatch(text, /Queensland|Australia|suburb|Gold Coast|Sunshine Coast|Ipswich|Logan/i);

    // No picture, canvas or embedded media, and nothing from another host.
    assert.doesNotMatch(page.html, /<img\b|<picture\b|<video\b|<canvas\b|<iframe\b/);
    assert.doesNotMatch(
      page.html,
      /fonts\.googleapis|fonts\.gstatic|use\.typekit|boat\.dev/i,
      `${page.path} names a font host`,
    );
    // No placeholder stands in for anything.
    assert.doesNotMatch(page.html, /data-placeholder=|Placeholder:|contactPlaceholder/);
    assert.doesNotMatch(said, /placeholder|lorem ipsum|\bTODO\b|\bTBC\b|coming soon/i);
  }
});

test("service pages and About repeat the homepage's services and steps word for word", () => {
  const homeSteps = [...home.matchAll(/<h3 class="stepName">([^<]+)<\/h3><p class="stepBlurb">([^<]+)<\/p>/g)].map(
    (match) => [match[1], match[2]],
  );
  assert.deepEqual(homeSteps, STEPS);
  const homeServices = [
    ...home.matchAll(/<h3 class="serviceName">([^<]+)<\/h3><p class="serviceBlurb">([^<]+)<\/p>/g),
  ].map((match) => [match[1], match[2]]);
  assert.deepEqual(homeServices, [
    ["Web design and development", SERVICE_BLURBS.web],
    ["SEO", SERVICE_BLURBS.seo],
    ["Advertising", SERVICE_BLURBS.ads],
  ]);

  for (const page of PAGES.slice(0, 4)) {
    // "How I work" is the homepage's, unchanged.
    assert.deepEqual(
      [...page.html.matchAll(/<h3 class="stepName">([^<]+)<\/h3><p class="stepBlurb">([^<]+)<\/p>/g)].map(
        (match) => [match[1], match[2]],
      ),
      STEPS,
      `${page.path} steps`,
    );
    assert.match(page.html, /<ol class="processStrip" role="list">/);
    // The page's sections, in order, each under one h2.
    assert.deepEqual(
      [...page.html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((match) => words(match[1])),
      page.h2,
      `${page.path} section headings`,
    );
  }

  for (const page of PAGES.slice(0, 3)) {
    // A service page opens on the homepage's line for that service,
    assert.ok(homeServices.some(([name, blurb]) => name === page.h1 && blurb === page.line));
    assert.ok(page.html.includes('<p class="heroEyebrow">Services</p>'));
    // lists four parts of the work, each a name and one line,
    const involves = page.html.slice(
      page.html.indexOf('id="involves-title"'),
      page.html.indexOf('id="how-i-work"'),
    );
    assert.deepEqual(
      [...involves.matchAll(/<h3 class="pointName">([^<]+)<\/h3><p class="pointBlurb">([^<]+)<\/p>/g)].map(
        (match) => match[1],
      ),
      page.points,
      `${page.path} parts of the work`,
    );
    // and says once, in the homepage's words, who and where.
    assert.equal(
      visibleText(page.html).match(
        /EMIR is a web, SEO and advertising consultant based in Brisbane, QLD\./g,
      )?.length,
      1,
    );
  }

  // About shows the three service cards as the homepage does, icons and all.
  const about = PAGES[3].html;
  assert.deepEqual(
    [...about.matchAll(/<h3 class="serviceName">([^<]+)<\/h3><p class="serviceBlurb">([^<]+)<\/p>/g)].map(
      (match) => [match[1], match[2]],
    ),
    homeServices,
  );
  assert.equal(about.match(/<svg class="serviceGlyph"[^>]*aria-hidden="true"/g)?.length, 3);
});

test("every page is built from the shared header, hero, contact band and footer", () => {
  for (const page of PAGES) {
    const order = [
      '<header class="siteHeader',
      'class="hero"',
      'id="contact"',
      'class="siteFooter"',
    ].map((marker) => page.html.indexOf(marker));
    assert.ok(order.every((index) => index > 0), `${page.path}: every part is rendered`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), `${page.path}: parts keep their order`);

    // The wordmark, then the header's links: the homepage's services, About,
    // the FAQ, this page's own contact band, and the sign-in button.
    const header = page.html.slice(order[0], order[1]);
    assert.match(header, /<a class="wordmark" href="\/">EMIR<\/a>/);
    assert.deepEqual(
      [...header.matchAll(/<a class="[^"]*navLink[^"]*"( aria-current="page")? href="([^"]+)">([^<]+)<\/a>/g)].map(
        (match) => [match[2], match[3], Boolean(match[1])],
      ),
      [
        ["/#services", "Services", false],
        ["/about", "About", page.path === "/about"],
        ["/faq", "FAQ", page.path === "/faq"],
        ["#contact", "Contact", false],
        ["/signin", "Sign in", false],
      ],
      `${page.path} header links`,
    );
    assert.match(page.html, /<div class="page pageHome pageContent">/);

    // The hero is type and one call to action, down to the contact band.
    const hero = page.html.slice(order[1], page.html.indexOf("</section>", order[1]));
    assert.deepEqual(
      [...hero.matchAll(/<(h1|p|a|img|svg|canvas|button|div|span)[ >]/g)].map((match) => match[1]),
      page.service ? ["p", "h1", "p", "a", "svg"] : ["h1", "p", "a", "svg"],
      `${page.path} hero`,
    );
    assert.match(hero, /<a class="cta" href="#contact">Get in touch/);
    assert.equal(page.html.match(/ id="contact"/g)?.length, 1);

    // The contact band is the homepage's: the same line, the same email link.
    const contact = page.html.slice(order[2], order[3]);
    assert.match(
      contact,
      /<h2 class="sectionTitle contactTitle" id="contact-title">Get in touch about web, SEO or advertising work\.<\/h2>/,
    );
    assert.match(
      contact,
      /<a class="cta" href="mailto:mehdi@emir\.com\.au">mehdi@emir\.com\.au<svg class="chevron"/,
    );

    // The footer is the homepage's, with this page's own link marked.
    const marked = FOOTER.replace(
      `<a class="footerLink" href="${page.path}">`,
      `<a class="footerLink" aria-current="page" href="${page.path}">`,
    );
    assert.notEqual(marked, FOOTER);
    assert.ok(
      page.html.includes(`<footer class="siteFooter">${marked}</footer>`),
      `${page.path} footer`,
    );

    // Every id is used once, and every in-page link lands on one.
    const ids = [...page.html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${page.path}: ids are unique`);
    for (const [, target] of page.html.matchAll(/<a\b[^>]*href="#([^"]+)"/g)) {
      assert.ok(ids.includes(target), `${page.path}: #${target} should exist`);
    }
    for (const [, labelledby] of page.html.matchAll(/aria-labelledby="([^"]+)"/g)) {
      assert.ok(ids.includes(labelledby), `${page.path}: aria-labelledby="${labelledby}" should exist`);
    }
  }
  assert.ok(home.includes(`<footer class="siteFooter">${FOOTER}</footer>`));
});

test("the pages link to each other, and no internal link is broken", () => {
  const routes = new Set(["/", "/signin", ...PAGES.map((page) => page.path)]);
  const hrefs = (html) =>
    [...html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)].map((match) => match[1]);

  for (const [name, html] of [["/", home], ...PAGES.map((page) => [page.path, page.html])]) {
    for (const href of hrefs(html)) {
      const [path, hash] = href.split("#");
      assert.ok(routes.has(path), `${name} links to ${href}, which is not a page`);
      // The one cross-page anchor is the homepage's services section.
      if (hash !== undefined) {
        assert.equal(href, "/#services");
        assert.match(home, / id="services"/);
      }
    }
  }

  // The homepage links every content page: the service pages from their cards,
  // and all five from the footer.
  const homeMain = home.slice(home.indexOf("<main"), home.indexOf("</main>"));
  assert.deepEqual(hrefs(homeMain), ["/web-design-development", "/seo", "/advertising"]);
  for (const page of PAGES) {
    assert.ok(hrefs(home).includes(page.path), `the homepage should link ${page.path}`);
  }

  // Each content page links the others from its own content, not only from
  // the header and the footer.
  for (const page of PAGES) {
    const main = page.html.slice(page.html.indexOf("<main"), page.html.indexOf("</main>"));
    assert.deepEqual(hrefs(main), page.related, `${page.path} links from its content`);
    // and every other page from somewhere, the homepage included
    for (const other of ["/", ...PAGES.map((candidate) => candidate.path)]) {
      if (other !== page.path) {
        assert.ok(hrefs(page.html).includes(other), `${page.path} should link ${other}`);
      }
    }
    // A link's words say where it goes: none is a bare "more" or "here".
    for (const [, label] of main.matchAll(/<a\b[^>]*>([^<]+)</g)) {
      assert.doesNotMatch(label, /^(?:read more|more|here|click here|learn more)$/i);
    }
  }
});

/* ---------- As served ---------- */

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));

async function findOpenPort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.close(resolve);
  });
  return port;
}

async function startServer() {
  const port = await findOpenPort();
  const url = `http://127.0.0.1:${port}`;
  let output = "";
  const server = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)],
    { cwd: projectRoot, stdio: ["ignore", "pipe", "pipe"] },
  );
  server.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode != null) throw new Error(`next start exited early:\n${output}`);
    try {
      const response = await fetch(url);
      if (response.ok) return { server, url };
    } catch {}
    await delay(250);
  }
  server.kill();
  throw new Error(`Timed out waiting for next start:\n${output}`);
}

// "#263fa9" as the browser reports a computed colour: "rgb(38, 63, 169)".
function computed(hex) {
  return `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
}

const stylesSource = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
function token(name) {
  const hex = stylesSource.match(new RegExp(`\\n  ${name}: (#[0-9a-f]{6});`))?.[1];
  assert.ok(hex, `${name} should be a colour in the stylesheet`);
  return computed(hex);
}

const OCEAN = computed(OCEAN_COLOR);
const WASH = computed(WASH_COLOR);
const BLUE_1 = token("--blue-1");
const CLEAR = "rgba(0, 0, 0, 0)";

test("each content page is served with a 200 and a policy that covers its scripts", async (t) => {
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  for (const page of PAGES) {
    const response = await fetch(`${url}${page.path}`, { redirect: "manual" });
    assert.equal(response.status, 200, `${page.path} status`);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html/);
    const html = await response.text();
    assert.ok(html.includes(`<title>${page.title}</title>`), `${page.path} is served as prerendered`);

    // The policy is the built one: real hashes, no placeholder, and every
    // inline script on the page is covered by it.
    const policy = response.headers.get("content-security-policy") ?? "";
    assert.match(policy, /script-src 'self' 'sha256-/);
    assert.ok(!policy.includes(CSP_HASH_PLACEHOLDER), `${page.path}: the policy has real hashes`);
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-(?:inline|eval)'/);
    assert.deepEqual(uncoveredInlineScripts(html, policy), [], `${page.path}: every script is hashed`);
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  }

  // The sitemap is served, and an address that is not a page is still a 404.
  const served = await fetch(`${url}/sitemap.xml`);
  assert.equal(served.status, 200);
  assert.equal(await served.text(), sitemap);
  assert.equal((await fetch(`${url}/seo-brisbane`)).status, 404);
});

test("each content page is laid out on the design system, passes axe and never scrolls sideways", async (t) => {
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());

  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  // Anything the policy refuses, or any script error, fails the page. (The
  // analytics script exists only on the host, so a local server answers it
  // with a 404; that is not the policy's doing and is not counted.)
  const refused = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
  });
  page.on("pageerror", (error) => refused.push(String(error)));

  const viewports = [
    { label: "desktop", width: 1280, height: 720 },
    { label: "tablet", width: 820, height: 1000 },
    // Just wide enough for the bar's links, then too narrow for them.
    { label: "small tablet", width: 520, height: 900 },
    { label: "mobile", width: 390, height: 844 },
    { label: "narrow", width: 320, height: 568 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const margin = viewport.width >= 1024 ? 48 : viewport.width >= 768 ? 32 : 16;
    const linksShown = viewport.width >= 520;

    for (const entry of PAGES) {
      await page.mouse.move(1, 1);
      const response = await page.goto(`${url}${entry.path}`, { waitUntil: "load" });
      assert.equal(response?.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      const label = `${entry.path} ${viewport.label}`;

      const state = await page.evaluate(() => {
        const background = (selector) =>
          getComputedStyle(document.querySelector(selector)).backgroundColor;
        const left = (selector) =>
          Math.round(document.querySelector(selector).getBoundingClientRect().left);
        const shown = (element) => getComputedStyle(element).display !== "none";
        const header = document.querySelector(".siteHeader").getBoundingClientRect();
        const nav = [...document.querySelectorAll(".siteNav a")].filter(shown);
        const title = document.querySelector("h1");
        const cta = document.querySelector(".hero .cta");
        const inViewport = (element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.right <= window.innerWidth + 1 &&
            rect.bottom <= window.innerHeight + 1
          );
        };

        // Everything that is not a sharp, flat rectangle.
        const soft = [];
        for (const element of document.querySelectorAll("body, body *")) {
          if (element.closest("svg, script, style")) continue;
          const style = getComputedStyle(element);
          if (
            parseFloat(style.borderTopLeftRadius) > 0 ||
            style.boxShadow !== "none" ||
            style.textShadow !== "none" ||
            style.filter !== "none" ||
            /gradient\(|url\(/.test(style.backgroundImage) ||
            parseFloat(style.opacity) < 1 ||
            style.animationName !== "none"
          ) {
            soft.push(`${element.tagName.toLowerCase()}.${element.className}`);
          }
        }

        // Every colour painted behind or in the content.
        const fills = new Set();
        for (const element of document.querySelectorAll("body, body *")) {
          if (element.closest("svg, script, style")) continue;
          fills.add(getComputedStyle(element).backgroundColor);
        }

        // Anything that runs past either edge of the page.
        const spills = [];
        for (const element of document.querySelectorAll("main *, .siteHeader *, .siteFooter *")) {
          const rect = element.getBoundingClientRect();
          if (rect.width > 0 && (rect.left < -0.5 || rect.right > window.innerWidth + 0.5)) {
            spills.push(`${element.tagName.toLowerCase()}.${element.className}`);
          }
        }

        return {
          noHorizontalScroll:
            document.documentElement.scrollWidth <= window.innerWidth + 1 &&
            document.body.scrollWidth <= window.innerWidth + 1,
          spills,
          soft,
          fills: [...fills].sort(),
          pictures: document.querySelectorAll("img, picture, video, canvas, iframe").length,
          headings: [...document.querySelectorAll("h1")].map((node) => node.textContent.trim()),
          // the title and the call to action are on the first screen, in the
          // wash on the ocean, and the title is not cut off
          titleVisible: inViewport(title),
          titleColor: getComputedStyle(title).color,
          titleFits: title.scrollWidth <= title.clientWidth + 1,
          ctaVisible: inViewport(cta),
          bands: {
            page: background(".page"),
            header: background(".siteHeader"),
            hero: background(".hero"),
            contact: background(".contact"),
            footer: background(".siteFooter"),
            process: document.querySelector(".process") ? background(".process") : null,
          },
          header: Math.round(header.height),
          navShown: nav.map((link) => link.textContent.trim()),
          // every link that shows is inside the bar's column and clear of the next
          navUsable: nav.every((link, index) => {
            const rect = link.getBoundingClientRect();
            const next = nav[index + 1]?.getBoundingClientRect();
            return (
              rect.height >= 44 &&
              rect.top >= header.top &&
              rect.bottom <= header.bottom + 0.5 &&
              rect.right <= window.innerWidth - 15.5 &&
              (!next || rect.right <= next.left + 0.5)
            );
          }),
          navClearOfWordmark:
            document.querySelector(".wordmark").getBoundingClientRect().right + 16 <=
            nav[0].getBoundingClientRect().left,
          // every section starts on the wordmark's left edge
          column: [
            ".wordmark",
            ".hero h1",
            ".hero .cta",
            "main > section:nth-of-type(2) h2",
            "#contact-title",
            ".footerNav",
            ".siteFooter > span",
          ].map(left),
          // a link that is a box of its own is tall enough to tap
          shortLinks: [...document.querySelectorAll("main a, .siteFooter a")]
            .filter((link) => getComputedStyle(link).display !== "inline")
            .filter((link) => link.getBoundingClientRect().height < 44)
            .map((link) => link.textContent.trim()),
          anchorsResolve: [...document.querySelectorAll('a[href^="#"]')].every((link) =>
            document.getElementById(link.getAttribute("href").slice(1)),
          ),
          structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
            (node) => JSON.parse(node.textContent)["@type"],
          ),
        };
      });

      assert.deepEqual(
        state,
        {
          noHorizontalScroll: true,
          spills: [],
          soft: [],
          // the wash, the ocean, the well (and the icon frames, where shown) and nothing else
          fills: [
            CLEAR,
            ...(entry.path === "/faq" ? [] : [BLUE_1]),
            WASH,
            OCEAN,
          ].sort(),
          pictures: 0,
          headings: [entry.h1],
          titleVisible: true,
          titleColor: WASH,
          titleFits: true,
          ctaVisible: true,
          bands: {
            page: WASH,
            header: OCEAN,
            hero: OCEAN,
            contact: OCEAN,
            footer: OCEAN,
            process: entry.path === "/faq" ? null : BLUE_1,
          },
          header: 96,
          navShown: linksShown ? ["Services", "About", "FAQ", "Contact", "Sign in"] : ["Sign in"],
          navUsable: true,
          navClearOfWordmark: true,
          column: Array(7).fill(margin),
          shortLinks: [],
          anchorsResolve: true,
          structuredData: entry.types,
        },
        `${label} layout`,
      );
    }
  }

  // Axe, once per page at each end of the range.
  for (const viewport of [viewports[0], viewports[3]]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const entry of PAGES) {
      await page.goto(`${url}${entry.path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      assert.deepEqual(
        results.violations.map((violation) => ({ id: violation.id, nodes: violation.nodes.length })),
        [],
        `${entry.path} ${viewport.label} should have no axe violations`,
      );
    }
  }

  // The links work: the hero's call to action reaches the contact band, a
  // header link reaches another page, and the homepage's card reaches this one.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${url}/seo`, { waitUntil: "load" });
  await page.click(".hero .cta");
  await page.waitForFunction(() => {
    const link = document.querySelector('.contactPanel a[href^="mailto:"]')?.getBoundingClientRect();
    return Boolean(
      link && window.location.hash === "#contact" && link.top >= 0 && link.bottom <= window.innerHeight,
    );
  });
  await page.click('.siteNav a[href="/faq"]');
  await page.waitForURL(`${url}/faq`);
  assert.equal(await page.textContent("h1"), "Frequently asked questions");
  await page.click('.siteNav a[href="/#services"]');
  await page.waitForURL(`${url}/#services`);
  await page.click('.service a[href="/seo"]');
  await page.waitForURL(`${url}/seo`);
  assert.equal(await page.textContent("h1"), "SEO");
  assert.equal(await page.title(), "SEO Consultant Brisbane | EMIR");

  assert.deepEqual(refused, [], "nothing should be refused by the policy or throw");
});
