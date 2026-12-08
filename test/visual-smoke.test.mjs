import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import {
  CONTACT,
  HEADLINE,
  LOCATION_LINE,
  OCEAN_COLOR,
  THEME_COLOR,
  WASH_COLOR,
} from "../app/site.js";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const nextBin = fileURLToPath(
  new URL("../node_modules/next/dist/bin/next", import.meta.url),
);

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
    {
      cwd: projectRoot,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  server.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode != null) {
      throw new Error(`next start exited early:\n${output}`);
    }

    try {
      const response = await fetch(url);
      if (response.ok) {
        return { server, url };
      }
    } catch {}

    await delay(250);
  }

  server.kill();
  throw new Error(`Timed out waiting for next start:\n${output}`);
}

const stylesSource = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

// "#263fa9" as the browser reports a computed colour: "rgb(38, 63, 169)".
function computed(hex) {
  return `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
}

// A colour token, read from the stylesheet, as a computed colour.
function token(name) {
  const hex = stylesSource.match(new RegExp(`\\n  ${name}: (#[0-9a-f]{6});`))?.[1];
  assert.ok(hex, `${name} should be a colour in the stylesheet`);
  return computed(hex);
}

const OCEAN = computed(OCEAN_COLOR);
const WASH = computed(WASH_COLOR);
const INK = token("--ink");
const INK2 = token("--ink2");
const BLUE_1 = token("--blue-1");
const BLUE_2 = token("--blue-2");
const BLUE_3 = token("--blue-3");
const BLUE_4 = token("--blue-4");
const EDGE = token("--n-6");
const CLEAR = "rgba(0, 0, 0, 0)";

// Runs in the page: how many elements draw, name or point at an eagle, a
// signal or any other picture. The site is type, squares and three drawn icons.
function countPictures() {
  const marked = document.querySelectorAll(
    [
      "canvas",
      "img",
      "picture",
      "video",
      '[class*="eagle" i]',
      '[class*="signal" i]',
      '[aria-label*="eagle" i]',
      '[src*="eagle" i]',
      '[href*="eagle" i]',
      "[data-ray-count]",
    ].join(", "),
  ).length;
  // and nothing pulls one in from the stylesheet as a background or a mask
  let painted = 0;
  for (const element of document.querySelectorAll("body, body *")) {
    for (const pseudo of [null, "::before", "::after"]) {
      const style = getComputedStyle(element, pseudo);
      if (/url\(/.test(`${style.backgroundImage} ${style.maskImage} ${style.webkitMaskImage}`)) {
        painted += 1;
      }
    }
  }
  return marked + painted;
}

// Runs in the page: everything that is not a sharp, flat rectangle. A rounded
// corner, a blur, a shadow, a glow or a gradient is a leftover of the glass.
function softEdges() {
  const found = [];
  for (const element of document.querySelectorAll("body, body *")) {
    if (element.closest("svg, script, style")) continue;
    for (const pseudo of [null, "::before", "::after"]) {
      const style = getComputedStyle(element, pseudo);
      if (pseudo && (style.content === "none" || style.content === "normal")) continue;
      const soft = [];
      if (
        [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].some((radius) => parseFloat(radius) > 0)
      ) {
        soft.push("radius");
      }
      const backdrop = style.backdropFilter || style.webkitBackdropFilter || "none";
      if (backdrop !== "none") soft.push("backdrop-filter");
      if (style.filter !== "none") soft.push("filter");
      if (style.boxShadow !== "none") soft.push("box-shadow");
      if (style.textShadow !== "none") soft.push("text-shadow");
      if (/gradient\(/.test(style.backgroundImage)) soft.push("gradient");
      if (parseFloat(style.opacity) < 1) soft.push("opacity");
      if (soft.length) {
        found.push(`${element.tagName.toLowerCase()}.${element.className}${pseudo ?? ""}: ${soft.join(", ")}`);
      }
    }
  }
  return found;
}

// The shared column's margin and a section's padding, by viewport width.
function rhythm(width) {
  if (width >= 1024) return { margin: 48, section: 96 };
  if (width >= 768) return { margin: 32, section: 80 };
  return { margin: 16, section: 64 };
}

test("homepage, sign-in and 404 are visible without horizontal scroll", async (t) => {
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());

  const page = await browser.newPage();
  const viewports = [
    { label: "desktop", width: 1280, height: 720 },
    { label: "tablet", width: 820, height: 1000 },
    { label: "mobile", width: 390, height: 844 },
    { label: "narrow", width: 320, height: 568 },
  ];

  for (const viewport of viewports) {
    const wide = viewport.width >= 768;
    // Below 480px the bar keeps its one button and drops the text links.
    const linksShown = viewport.width >= 480;
    const { margin, section } = rhythm(viewport.width);

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    // The pointer rests in the corner: a button under it would read as hovered.
    await page.mouse.move(1, 1);
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const pictures = await page.evaluate(countPictures);
    const soft = await page.evaluate(softEdges);

    const state = await page.evaluate(() => {
      const login = document.querySelector(".signinCta");
      const contactCta = document.querySelector(".hero .cta");
      const contactLink = document.querySelector(".contactPanel a");
      const basedIn = document.querySelector(".heroLocation");
      const title = document.querySelector(".hero h1");
      const headerElement = document.querySelector(".siteHeader");
      const header = headerElement?.getBoundingClientRect();
      const navLinks = [...document.querySelectorAll(".siteNav a")];
      const shown = (element) => getComputedStyle(element).display !== "none";
      const shownLinks = navLinks.filter(shown);
      const background = (selector) =>
        getComputedStyle(document.querySelector(selector)).backgroundColor;
      const left = (selector) =>
        Math.round(document.querySelector(selector).getBoundingClientRect().left);

      function rectFor(element) {
        const rect = element?.getBoundingClientRect();
        return rect
          ? {
              bottom: rect.bottom,
              height: rect.height,
              left: rect.left,
              right: rect.right,
              top: rect.top,
              width: rect.width,
            }
          : null;
      }

      function inViewport(rect) {
        return (
          rect &&
          rect.width > 0 &&
          rect.height > 0 &&
          rect.left >= -1 &&
          rect.top >= -1 &&
          rect.right <= window.innerWidth + 1 &&
          rect.bottom <= window.innerHeight + 1
        );
      }

      // Size, line height, weight, and tracking as a fraction of the size.
      function typeOf(selector) {
        const style = getComputedStyle(document.querySelector(selector));
        const size = parseFloat(style.fontSize);
        const tracking =
          style.letterSpacing === "normal" ? 0 : parseFloat(style.letterSpacing) / size;
        return [style.fontSize, style.lineHeight, style.fontWeight, Math.round(tracking * 100) / 100];
      }

      // The family an element is set in, and whether its file has arrived.
      function faceOf(selector) {
        const style = getComputedStyle(document.querySelector(selector));
        const unquote = (name) => name.trim().replace(/^["']|["']$/g, "");
        const family = unquote(style.fontFamily.split(",")[0]);
        const loaded = [...document.fonts].some(
          (face) =>
            unquote(face.family) === family &&
            face.status === "loaded" &&
            face.weight === style.fontWeight,
        );
        return { family, loaded };
      }

      // A button: fill, type, height, and that it is a square-cornered box.
      function button(element) {
        const style = getComputedStyle(element);
        return [
          style.backgroundColor,
          style.color,
          Math.round(element.getBoundingClientRect().height),
          style.borderTopLeftRadius,
        ];
      }

      const loginRect = rectFor(login);
      const faces = [".hero h1", ".heroLine", ".siteFooter"].map(faceOf);
      const serviceTops = [...document.querySelectorAll(".service")].map((node) =>
        Math.round(node.getBoundingClientRect().top),
      );
      const stepTops = [...document.querySelectorAll(".step")].map((node) =>
        Math.round(node.getBoundingClientRect().top),
      );

      return {
        timeElements: document.querySelectorAll("time").length,
        loginHref: login?.getAttribute("href"),
        loginText: login?.textContent?.trim(),
        loginVisible: inViewport(loginRect),
        heading: [...document.querySelectorAll("h1")].map((node) =>
          node.textContent?.trim(),
        ),
        heroLabel: title?.getAttribute("aria-label"),
        heroDataText: title?.dataset.text,
        // the wordmark is the site's name as type, and nothing else
        wordmark: document.querySelector(".wordmark")?.innerHTML,
        // whole, on the first screen, in the wash on the ocean
        headlineVisible: inViewport(rectFor(title)),
        headlineColor: getComputedStyle(title).color,
        // no word of it is cut off or pushed out of its box
        headlineFits: title.scrollWidth <= title.clientWidth + 1,
        // the type scale: display headings, body, and the mono caption
        type: {
          h1: typeOf(".hero h1"),
          h2: typeOf("#services-title"),
          h3: typeOf(".serviceName"),
          step: typeOf(".stepName"),
          body: typeOf(".serviceBlurb"),
          lead: typeOf(".heroLine"),
          caption: typeOf(".siteFooter"),
          nav: typeOf(".siteNav a"),
          button: typeOf(".hero .cta"),
        },
        // three families, each from a file that loaded: no fallback is showing
        facesLoaded: faces.map((face) => face.loaded),
        distinctFaces: new Set(faces.map((face) => face.family)).size,
        headingsShareAFace: ["#services-title", ".serviceName", ".stepName", ".stepIndex"].every(
          (selector) => faceOf(selector).family === faces[0].family,
        ),
        heroLine: document.querySelector(".heroLine")?.textContent?.trim(),
        // where he is based: one line, under the consultant line and above the
        // call to action, on the first screen
        heroLocation: basedIn?.textContent?.trim(),
        heroLocationPlaced: Boolean(
          basedIn &&
            inViewport(rectFor(basedIn)) &&
            basedIn.previousElementSibling === document.querySelector(".heroLine") &&
            basedIn.nextElementSibling === contactCta &&
            basedIn.getBoundingClientRect().height <
              1.5 * parseFloat(getComputedStyle(basedIn).lineHeight),
        ),
        // body type at normal tracking, quieter than the line above it
        heroLocationType: [
          faceOf(".heroLocation").family === faces[1].family,
          getComputedStyle(basedIn).letterSpacing,
          getComputedStyle(basedIn).color,
        ],
        nav: navLinks.map((link) => link.textContent?.trim()),
        navShown: shownLinks.map((link) => link.textContent?.trim()),
        // the header is a row, 96px tall, that scrolls away with the page
        header: [Math.round(header.height), getComputedStyle(headerElement).position],
        // every link that shows is inside the bar, on screen, and big enough to tap
        navUsable: shownLinks.every((link) => {
          const rect = link.getBoundingClientRect();
          return (
            rect.height >= 44 &&
            rect.width >= 40 &&
            rect.left >= header.left &&
            rect.right <= header.right + 0.5 &&
            rect.top >= header.top &&
            rect.bottom <= header.bottom + 0.5
          );
        }),
        // and no two of them overlap, nor does the first one touch the wordmark
        navLinksApart:
          shownLinks.every((link, index) => {
            const next = shownLinks[index + 1]?.getBoundingClientRect();
            return !next || link.getBoundingClientRect().right <= next.left + 0.5;
          }) &&
          document.querySelector(".wordmark").getBoundingClientRect().right + 16 <=
            shownLinks[0].getBoundingClientRect().left,
        // a text link in the bar is the wash, with no underline until hovered
        navLinkStyle: shownLinks
          .filter((link) => !link.classList.contains("navAction"))
          .map((link) => [
            getComputedStyle(link).color,
            getComputedStyle(link).textDecorationLine,
          ]),
        contactCtaHref: contactCta?.getAttribute("href"),
        contactCtaVisible: inViewport(rectFor(contactCta)),
        services: [...document.querySelectorAll(".service .serviceName")].map((node) =>
          node.textContent?.trim(),
        ),
        serviceIcons: document.querySelectorAll(".service .serviceGlyph").length,
        // each card ends on a link to the service's own page
        serviceLinks: [...document.querySelectorAll(".service .serviceLink")].map((link) => [
          link.getAttribute("href"),
          link.textContent?.trim(),
        ]),
        // an ocean text link, underlined, inside its card and big enough to tap
        serviceLinksUsable: [...document.querySelectorAll(".service .serviceLink")].every((link) => {
          const rect = link.getBoundingClientRect();
          const card = link.closest(".service").getBoundingClientRect();
          const style = getComputedStyle(link);
          return (
            rect.height >= 44 &&
            rect.left >= card.left &&
            rect.right <= card.right + 0.5 &&
            rect.bottom <= card.bottom + 0.5 &&
            style.textDecorationLine === "underline" &&
            link.previousElementSibling?.classList.contains("serviceBlurb")
          );
        }),
        serviceLinkColor: [...document.querySelectorAll(".service .serviceLink")].map(
          (link) => getComputedStyle(link).color,
        ),
        // each icon sits in a framed square: a hairline, a soft fill, no radius
        serviceFrames: [...document.querySelectorAll(".serviceIcon")].map((node) => {
          const style = getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return [
            rect.width === rect.height,
            style.borderTopWidth,
            style.borderTopColor,
            style.backgroundColor,
            style.color,
          ];
        }),
        // three across where there is room, one column where there is not
        servicesAcross: new Set(serviceTops).size === 1,
        stepsAcross: new Set(stepTops).size === 1,
        steps: [...document.querySelectorAll(".step .stepName")].map((node) =>
          node.textContent?.trim(),
        ),
        stepNumbers: [...document.querySelectorAll(".stepIndex")].map((node) => [
          node.textContent?.trim(),
          getComputedStyle(node).color,
        ]),
        // the contact band holds the email link, and no placeholder
        placeholders: document.querySelectorAll("[data-placeholder], .contactPlaceholder").length,
        contactLinks: document.querySelectorAll(".contactPanel a").length,
        contactLinkHref: contactLink?.getAttribute("href"),
        contactLinkText: contactLink?.textContent?.trim(),
        contactTitleColor: getComputedStyle(document.querySelector("#contact-title")).color,
        // on the ocean a button is the wash button: wash fill, ocean type,
        // 48px tall, square. The hero's, the bar's and the contact band's are one.
        washButtons: [contactCta, login, contactLink].map(button),
        // the address sits on one line inside the band's column, clear of the
        // screen's edges, and is big enough to tap
        contactLinkFits: (() => {
          const rect = contactLink?.getBoundingClientRect();
          const panel = document.querySelector(".contactPanel")?.getBoundingClientRect();
          return Boolean(
            rect &&
              panel &&
              contactLink.classList.contains("cta") &&
              rect.height >= 44 &&
              rect.height < 70 &&
              contactLink.scrollWidth <= contactLink.clientWidth + 1 &&
              rect.left >= panel.left &&
              rect.right <= panel.right + 0.5 &&
              rect.left >= 16 &&
              rect.right <= window.innerWidth - 16,
          );
        })(),
        // the structured data reaches the document whole, as data
        structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
          (node) => JSON.parse(node.textContent),
        ),
        // the page is the wash; the header, the hero, the contact band and the
        // footer are the ocean; "How I work" sits in the soft well
        bands: {
          page: background(".page"),
          body: background("body"),
          header: background(".siteHeader"),
          hero: background(".hero"),
          services: background(".services"),
          process: background(".process"),
          contact: background(".contact"),
          footer: background(".siteFooter"),
        },
        // every section starts on the same left edge as the wordmark
        column: [
          ".wordmark",
          ".hero h1",
          ".hero .cta",
          "#services-title",
          ".serviceIcon",
          "#process-title",
          ".stepIndex",
          "#contact-title",
          ".siteFooter > span",
        ].map(left),
        sectionPadding: [".services", ".process", ".contact"].map((selector) =>
          Math.round(parseFloat(getComputedStyle(document.querySelector(selector)).paddingTop)),
        ),
        // in-page links must land on a section that exists
        anchorsResolve: [...document.querySelectorAll('a[href^="#"]')].every((link) =>
          document.getElementById(link.getAttribute("href").slice(1)),
        ),
        // the footer: a row of links to the other pages, then the domain and
        // where he is based
        footerParts: [...document.querySelectorAll(".siteFooter > *")].map((node) =>
          node.tagName.toLowerCase(),
        ),
        footerLinks: [...document.querySelectorAll(".siteFooter .footerNav > a")].map((link) => [
          link.getAttribute("href"),
          link.textContent?.trim(),
        ]),
        // each link is the wash, in the type of the header's links, on one
        // line, inside the column, big enough to tap, and clear of the next
        footerLinksUsable: (() => {
          const links = [...document.querySelectorAll(".siteFooter .footerNav > a")];
          const band = document.querySelector(".siteFooter").getBoundingClientRect();
          const edge = document.querySelector(".wordmark").getBoundingClientRect().left;
          return links.every((link, index) => {
            const rect = link.getBoundingClientRect();
            const style = getComputedStyle(link);
            const next = links[index + 1]?.getBoundingClientRect();
            return (
              rect.height >= 44 &&
              rect.height < 70 &&
              rect.left >= edge - 0.5 &&
              rect.right <= window.innerWidth - edge + 0.5 &&
              rect.top >= band.top &&
              rect.bottom <= band.bottom &&
              (!next || next.top >= rect.bottom - 0.5 || next.left >= rect.right + 16) &&
              style.fontSize === "16px" &&
              style.textDecorationLine === "none"
            );
          });
        })(),
        footerLinkColor: [
          ...new Set(
            [...document.querySelectorAll(".siteFooter .footerNav > a")].map(
              (link) => getComputedStyle(link).color,
            ),
          ),
        ],
        // the links sit above the caption, which is the footer's last line
        footerLinksAboveCaption:
          document.querySelector(".footerNav").getBoundingClientRect().bottom <=
          document.querySelector(".siteFooter > span").getBoundingClientRect().top,
        footer: [...document.querySelectorAll(".siteFooter > span")].map((node) =>
          node.textContent?.trim(),
        ),
        footerColor: getComputedStyle(document.querySelector(".siteFooter")).color,
        // each on a line of its own: neither part of the caption wraps or is cut off
        footerFits: [...document.querySelectorAll(".siteFooter > span")].every((node) => {
          const rect = node.getBoundingClientRect();
          return (
            rect.height < 1.5 * parseFloat(getComputedStyle(node).lineHeight) &&
            rect.left >= 0 &&
            rect.right <= window.innerWidth
          );
        }),
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
      };
    });

    // The page is a column of sections, so it scrolls down. It must never scroll sideways.
    assert.deepEqual(
      { ...state, pictures, soft },
      {
        timeElements: 0,
        loginHref: "/signin",
        loginText: "Sign in",
        loginVisible: true,
        heading: ["Websites, search and ads that bring customers"],
        heroLabel: HEADLINE,
        heroDataText: HEADLINE,
        wordmark: "EMIR",
        headlineVisible: true,
        headlineColor: WASH,
        headlineFits: true,
        type: {
          h1: wide ? ["56px", "64px", "500", -0.03] : ["34px", "40px", "500", -0.03],
          h2: wide ? ["40px", "48px", "400", -0.02] : ["32px", "36px", "400", -0.02],
          h3: ["24px", "32px", "400", -0.02],
          step: ["24px", "32px", "400", -0.02],
          body: wide ? ["18px", "28px", "400", 0] : ["16px", "24px", "400", 0],
          lead: wide ? ["18px", "28px", "400", 0] : ["16px", "24px", "400", 0],
          caption: ["14px", "20px", "400", 0],
          nav: ["16px", "24px", "400", 0],
          button: ["16px", "24px", "400", 0],
        },
        facesLoaded: [true, true, true],
        distinctFaces: 3,
        headingsShareAFace: true,
        heroLine: "Web, SEO and advertising consultant.",
        heroLocation: "Based in Brisbane, QLD",
        heroLocationPlaced: true,
        heroLocationType: [true, "normal", BLUE_2],
        nav: ["Services", "How I work", "Contact", "Sign in"],
        navShown: linksShown ? ["Services", "How I work", "Contact", "Sign in"] : ["Sign in"],
        header: [96, "static"],
        navUsable: true,
        navLinksApart: true,
        navLinkStyle: linksShown ? Array(3).fill([WASH, "none"]) : [],
        contactCtaHref: "#contact",
        contactCtaVisible: true,
        services: ["Web design and development", "SEO", "Advertising"],
        serviceIcons: 3,
        serviceLinks: [
          ["/web-design-development", "More about web design and development"],
          ["/seo", "More about SEO"],
          ["/advertising", "More about advertising"],
        ],
        serviceLinksUsable: true,
        serviceLinkColor: Array(3).fill(OCEAN),
        serviceFrames: Array(3).fill([true, "1px", BLUE_3, BLUE_1, OCEAN]),
        servicesAcross: viewport.width >= 1024,
        stepsAcross: viewport.width >= 1024,
        steps: ["Discover", "Design and build", "Launch and refine"],
        stepNumbers: [
          ["1", OCEAN],
          ["2", OCEAN],
          ["3", OCEAN],
        ],
        placeholders: 0,
        contactLinks: 1,
        contactLinkHref: "mailto:mehdi@emir.com.au",
        contactLinkText: "mehdi@emir.com.au",
        contactTitleColor: WASH,
        washButtons: Array(3).fill([WASH, OCEAN, 48, "0px"]),
        contactLinkFits: true,
        structuredData: [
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
        ],
        bands: {
          page: WASH,
          body: WASH,
          header: OCEAN,
          hero: OCEAN,
          services: CLEAR,
          process: BLUE_1,
          contact: OCEAN,
          footer: OCEAN,
        },
        column: Array(9).fill(margin),
        sectionPadding: [section, section, section],
        anchorsResolve: true,
        footerParts: ["nav", "span", "span"],
        footerLinks: [
          ["/web-design-development", "Web design and development"],
          ["/seo", "SEO"],
          ["/advertising", "Advertising"],
          ["/about", "About"],
          ["/faq", "FAQ"],
        ],
        footerLinksUsable: true,
        footerLinkColor: [WASH],
        footerLinksAboveCaption: true,
        footer: ["emir.com.au", "Based in Brisbane, QLD"],
        footerColor: BLUE_2,
        footerFits: true,
        noHorizontalScroll: true,
        pictures: 0,
        soft: [],
      },
      `${viewport.label} layout should show the headline, where he is based, sign-in and the email link without sideways scroll`,
    );
    // the page shows the contact method and the location that app/site.js holds
    assert.equal(state.contactLinkHref, CONTACT.href);
    assert.equal(state.contactLinkText, CONTACT.label);
    assert.equal(state.heroLocation, LOCATION_LINE);
    // the browser chrome is the ocean of the header under it
    assert.equal(
      await page.getAttribute('meta[name="theme-color"]', "content"),
      THEME_COLOR,
    );

    // the header links bring their sections to the top of the screen, title
    // first. Where the bar has dropped them, the same addresses still work.
    for (const id of ["services", "how-i-work"]) {
      if (linksShown) {
        await page.click(`.siteNav a[href="#${id}"]`);
      } else {
        assert.equal(await page.isVisible(`.siteNav a[href="#${id}"]`), false);
        await page.evaluate((target) => {
          window.location.hash = `#${target}`;
        }, id);
      }
      await page.waitForFunction(
        ({ target, padding }) => {
          const title = document.querySelector(`#${target} h2`)?.getBoundingClientRect();
          return Boolean(
            title &&
              window.location.hash === `#${target}` &&
              title.top >= 0 &&
              title.top <= padding + 8,
          );
        },
        { target: id, padding: section },
        { timeout: 5000 },
      );
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    // the hero call to action brings the contact band into view, with the
    // email link on screen under its title
    await page.click(".hero .cta");
    await page.waitForFunction(
      () => {
        const title = document.querySelector("#contact-title")?.getBoundingClientRect();
        const link = document
          .querySelector('.contactPanel a[href^="mailto:"]')
          ?.getBoundingClientRect();
        return Boolean(
          title &&
            link &&
            window.location.hash === "#contact" &&
            title.top >= 0 &&
            title.bottom <= window.innerHeight &&
            link.bottom > title.top &&
            link.top >= 0 &&
            link.bottom <= window.innerHeight,
        );
      },
      null,
      { timeout: 5000 },
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      true,
      `${viewport.label} layout should not scroll sideways at the contact band`,
    );

    await page.mouse.move(1, 1);
    await page.goto(`${url}/signin`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const signInPictures = await page.evaluate(countPictures);
    const signInSoft = await page.evaluate(softEdges);

    const signInState = await page.evaluate(() => {
      const panel = document.querySelector(".signinPanel");
      const username = document.querySelector('input[name="username"]');
      const password = document.querySelector('input[name="password"]');
      const submit = document.querySelector(".signinSubmit");
      const passkey = document.querySelector(".signinPasskey");
      const home = document.querySelector(".loginButton");

      function rectFor(element) {
        const rect = element?.getBoundingClientRect();
        return rect
          ? {
              bottom: rect.bottom,
              height: rect.height,
              left: rect.left,
              right: rect.right,
              top: rect.top,
              width: rect.width,
            }
          : null;
      }

      function inViewport(rect) {
        return (
          rect &&
          rect.width > 0 &&
          rect.height > 0 &&
          rect.left >= -1 &&
          rect.top >= -1 &&
          rect.right <= window.innerWidth + 1 &&
          rect.bottom <= window.innerHeight + 1
        );
      }

      const panelStyle = getComputedStyle(panel);
      const passwordStyle = getComputedStyle(password);
      const passkeyStyle = getComputedStyle(passkey);

      return {
        emailPresent: Boolean(document.querySelector('input[name="email"]')),
        homeHref: home?.getAttribute("href"),
        homeText: home?.textContent?.trim(),
        // the one button in the bar is the wash button
        homeColors: [getComputedStyle(home).backgroundColor, getComputedStyle(home).color],
        panelVisible: inViewport(rectFor(panel)),
        passwordVisible: inViewport(rectFor(password)),
        submitText: submit?.textContent?.trim(),
        submitVisible: inViewport(rectFor(submit)),
        // on the wash the primary button is the ocean under wash type
        submitColors: [getComputedStyle(submit).backgroundColor, getComputedStyle(submit).color],
        title: document.querySelector(".signinTitle")?.textContent?.trim(),
        titleColor: getComputedStyle(document.querySelector(".signinTitle")).color,
        labels: [...document.querySelectorAll(".signinField > span:first-child")].map((node) => [
          node.textContent?.trim(),
          getComputedStyle(node).color,
        ]),
        passkeyText: passkey?.textContent?.trim(),
        passkeyVisible: inViewport(rectFor(passkey)),
        // the second button is the outline: an ocean hairline around ocean type
        passkeyColors: [
          passkeyStyle.backgroundColor,
          passkeyStyle.borderTopColor,
          passkeyStyle.borderTopWidth,
          passkeyStyle.color,
        ],
        // the card is a sharp frame on the wash: a hairline, no fill of its own
        panelFrame: [
          panelStyle.borderTopWidth,
          panelStyle.borderTopStyle,
          panelStyle.borderTopColor,
          panelStyle.backgroundColor,
        ],
        // a sharp input: an edge that shows against the page, wash fill, ink type
        // (the username has focus, so the password shows the edge at rest)
        input: [
          passwordStyle.borderTopWidth,
          passwordStyle.borderTopColor,
          passwordStyle.backgroundColor,
          passwordStyle.color,
          passwordStyle.borderTopLeftRadius,
        ],
        placeholderColor: getComputedStyle(password, "::placeholder").color,
        wordmark: document.querySelector(".wordmark")?.innerHTML,
        bands: [".page", "body", ".siteHeader"].map(
          (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor,
        ),
        usernameAutocomplete: username?.getAttribute("autocomplete"),
        usernameVisible: inViewport(rectFor(username)),
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
        noVerticalScroll:
          document.documentElement.scrollHeight <= window.innerHeight + 1 &&
          document.body.scrollHeight <= window.innerHeight + 1,
      };
    });

    assert.deepEqual(
      { ...signInState, pictures: signInPictures, soft: signInSoft },
      {
        emailPresent: false,
        bands: [WASH, WASH, OCEAN],
        panelFrame: ["1px", "solid", BLUE_3, WASH],
        input: ["1px", EDGE, WASH, INK, "0px"],
        placeholderColor: INK2,
        pictures: 0,
        soft: [],
        wordmark: "EMIR",
        homeHref: "/",
        homeText: "Home",
        homeColors: [WASH, OCEAN],
        noHorizontalScroll: true,
        noVerticalScroll: true,
        panelVisible: true,
        passkeyText: "Sign in with passkey",
        passkeyVisible: true,
        passkeyColors: [CLEAR, OCEAN, "1px", OCEAN],
        passwordVisible: true,
        submitText: "Sign in",
        submitVisible: true,
        submitColors: [OCEAN, WASH],
        title: "Sign in",
        titleColor: INK,
        labels: [
          ["Username", INK],
          ["Password", INK],
        ],
        usernameAutocomplete: "username",
        usernameVisible: true,
      },
      `${viewport.label} sign-in layout should stay visible without scroll`,
    );

    await page.goto(`${url}/this-page-has-flown-away`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const notFoundPictures = await page.evaluate(countPictures);
    const notFoundSoft = await page.evaluate(softEdges);

    const notFoundState = await page.evaluate(() => {
      const link = document.querySelector(".homeLink");
      const rect = link?.getBoundingClientRect();
      return {
        code: document.querySelector(".notFoundCode")?.textContent?.trim(),
        codeColor: getComputedStyle(document.querySelector(".notFoundCode")).color,
        text: document.querySelector(".notFoundText")?.textContent?.trim(),
        textColor: getComputedStyle(document.querySelector(".notFoundText")).color,
        homeHref: link?.getAttribute("href"),
        homeText: link?.textContent?.trim(),
        homeColors: [getComputedStyle(link).backgroundColor, getComputedStyle(link).color],
        homeVisible: Boolean(
          rect &&
            rect.width > 0 &&
            rect.top >= 0 &&
            rect.bottom <= window.innerHeight &&
            rect.left >= 0 &&
            rect.right <= window.innerWidth,
        ),
        wordmarkHref: document.querySelector(".wordmark")?.getAttribute("href"),
        wordmark: document.querySelector(".wordmark")?.innerHTML,
        bands: [".page", ".hero", ".siteHeader"].map(
          (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor,
        ),
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
      };
    });

    assert.deepEqual(
      { ...notFoundState, pictures: notFoundPictures, soft: notFoundSoft },
      {
        code: "404",
        codeColor: OCEAN,
        text: "This page has flown away.",
        textColor: INK2,
        homeHref: "/",
        homeText: "Back to the homepage",
        homeColors: [OCEAN, WASH],
        homeVisible: true,
        wordmarkHref: "/",
        wordmark: "EMIR",
        bands: [WASH, CLEAR, OCEAN],
        noHorizontalScroll: true,
        pictures: 0,
        soft: [],
      },
      `${viewport.label} 404 layout should offer a way home without sideways scroll`,
    );
  }
});

// Runs in a blank page: which colours a screenshot holds, and the bands its
// left edge passes through from the top of the page to the bottom.
async function inspectBands({ png }) {
  const bitmap = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${png}`)).blob(),
  );
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  const at = (x, y) => {
    const i = (y * width + x) * 4;
    return `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`;
  };
  const colours = {};
  const first = {};
  const edge = [];
  let brokenRows = 0;
  for (let y = 0; y < height; y += 1) {
    const left = at(2, y);
    if (edge.at(-1)?.colour !== left) edge.push({ colour: left, from: y });
    // A band is flat from its left edge to its right.
    if (at(width - 3, y) !== left) brokenRows += 1;
    for (let x = 0; x < width; x += 1) {
      const colour = at(x, y);
      colours[colour] = (colours[colour] ?? 0) + 1;
      first[colour] ??= `${x}, ${y}`;
    }
  }
  return { width, height, colours, first, edge, brokenRows };
}

test("behind the content there is only the wash, the ocean bands and the well", async (t) => {
  // The previous backdrops were glowing orbs, then one flat navy field. Now
  // the page is the wash, crossed by flat bands. Capture the full document
  // with its content hidden and look at what is left: every pixel has to be
  // one of the band colours, and the bands have to come in order, so a
  // gradient, a glow, a seam, a picture or a stray tint behind the content
  // fails this.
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
  const page = await context.newPage();
  const reader = await context.newPage();

  const pages = [
    {
      path: "/",
      // ocean header and hero, wash services, the well, ocean contact and footer
      bands: [OCEAN, WASH, BLUE_1, OCEAN],
      // and the one rule: the hairline over the footer
      rules: [BLUE_4],
    },
    { path: "/signin", bands: [OCEAN, WASH], rules: [] },
    { path: "/this-page-has-flown-away", bands: [OCEAN, WASH], rules: [] },
  ];

  for (const viewport of [
    { label: "desktop", width: 1280, height: 720 },
    { label: "mobile", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const { path, bands, rules } of pages) {
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      // Hide the content, and only the content: the type, the frames and the
      // controls. The page, its bands and anything they paint stay.
      await page.addStyleTag({
        content: `.siteHeader > *, .siteFooter > *, .hero > *, .band > *, .signinHome > * {
          visibility: hidden !important;
        }`,
      });
      const hidden = await page.evaluate(() => {
        const shown = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const element = node.parentElement;
          if (!node.textContent.trim() || element.closest("script, style, noscript")) continue;
          if (getComputedStyle(element).visibility !== "hidden") shown.push(node.textContent.trim());
        }
        return shown;
      });
      assert.deepEqual(hidden, [], `${path} ${viewport.label}: all content should be hidden for the capture`);

      const png = (await page.screenshot({ fullPage: true })).toString("base64");
      const result = await reader.evaluate(inspectBands, { png });
      const label = `${path} ${viewport.label}`;

      assert.ok(
        result.width === viewport.width && result.height >= viewport.height,
        `${label}: expected a capture of the whole page, got ${result.width}x${result.height}`,
      );
      // Top to bottom, the page's edge passes through these bands and no others.
      assert.deepEqual(
        result.edge.map((band) => band.colour),
        bands,
        `${label}: the bands should run ${bands.join(", ")}`,
      );
      // The first band is the header: 96px of ocean, or the header and the hero.
      assert.ok(result.edge[1].from >= 96, `${label}: the ocean should hold the header`);
      // Nothing else is painted. A colour outside the set is a tint, a glow or
      // a picture; its first pixel says where.
      const allowed = new Set([...bands, ...rules]);
      const strays = Object.keys(result.colours)
        .filter((colour) => !allowed.has(colour))
        .map((colour) => `${colour} at ${result.first[colour]} (${result.colours[colour]} px)`);
      assert.deepEqual(strays, [], `${label}: only the band colours should be painted`);
      // Each band is flat from edge to edge. (The footer's rule stops short of
      // both edges, so it breaks no row.)
      assert.equal(result.brokenRows, 0, `${label}: every row should be one band`);
      // The rule is a hairline, not a block.
      for (const rule of rules) {
        const pixels = result.colours[rule] ?? 0;
        assert.ok(
          pixels > 0 && pixels <= viewport.width,
          `${label}: ${rule} should be a one-pixel rule, found ${pixels} px`,
        );
      }
    }
  }
});
