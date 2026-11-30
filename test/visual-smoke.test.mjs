import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { CONTACT, HEADLINE, LOCATION_LINE, THEME_COLOR } from "../app/site.js";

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

// THEME_COLOR as the browser reports a computed colour.
const FIELD = `rgb(${[1, 3, 5].map((at) => parseInt(THEME_COLOR.slice(at, at + 2), 16)).join(", ")})`;

// Runs in the page: how many elements draw, name or point at an eagle, a
// signal or any other picture. The site is type, glass and three drawn icons.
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
    { label: "mobile", width: 390, height: 844 },
    { label: "narrow", width: 320, height: 568 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const pictures = await page.evaluate(countPictures);

    const state = await page.evaluate(() => {
      const login = document.querySelector(".signinCta");
      const contactCta = document.querySelector(".hero .cta");
      const contactLink = document.querySelector(".contactPanel a");
      const basedIn = document.querySelector(".heroLocation");
      const title = document.querySelector(".hero h1");
      const header = document.querySelector(".siteHeader")?.getBoundingClientRect();
      const navLinks = [...document.querySelectorAll(".siteNav a")];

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

      const loginRect = rectFor(login);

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
        // a display headline, not body-sized type
        headlineIsDisplay:
          parseFloat(getComputedStyle(title).fontSize) >= (window.innerWidth >= 1000 ? 56 : 40),
        // whole, on the first screen, in white
        headlineVisible: inViewport(rectFor(title)),
        headlineColor: getComputedStyle(title).color,
        // no word of it is cut off or pushed out of its box
        headlineFits: title.scrollWidth <= title.clientWidth + 1,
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
        nav: navLinks.map((link) => link.textContent?.trim()),
        // every header link is inside the bar, on screen, and big enough to tap
        navUsable: navLinks.every((link) => {
          const rect = link.getBoundingClientRect();
          return (
            rect.height >= 40 &&
            rect.width >= 40 &&
            rect.left >= header.left &&
            rect.right <= header.right + 0.5 &&
            rect.top >= header.top &&
            rect.bottom <= header.bottom + 0.5
          );
        }),
        // and no two of them overlap
        navLinksApart: navLinks.every((link, index) => {
          const next = navLinks[index + 1]?.getBoundingClientRect();
          return !next || link.getBoundingClientRect().right <= next.left + 0.5;
        }),
        contactCtaHref: contactCta?.getAttribute("href"),
        contactCtaVisible: inViewport(rectFor(contactCta)),
        services: [...document.querySelectorAll(".service .serviceName")].map((node) =>
          node.textContent?.trim(),
        ),
        serviceIcons: document.querySelectorAll(".service .serviceGlyph").length,
        steps: [...document.querySelectorAll(".step .stepName")].map((node) =>
          node.textContent?.trim(),
        ),
        // the contact panel holds the email link, and no placeholder
        placeholders: document.querySelectorAll("[data-placeholder], .contactPlaceholder").length,
        contactLinks: document.querySelectorAll(".contactPanel a").length,
        contactLinkHref: contactLink?.getAttribute("href"),
        contactLinkText: contactLink?.textContent?.trim(),
        // the same call to action as the hero's: the darker orange under white type
        contactLinkColors: contactLink && [
          contactLink.classList.contains("cta"),
          getComputedStyle(contactLink).backgroundColor,
          getComputedStyle(contactLink).color,
        ],
        // the address sits on one line inside the pane, clear of its edges,
        // and is big enough to tap
        contactLinkFits: (() => {
          const rect = contactLink?.getBoundingClientRect();
          const panel = document.querySelector(".contactPanel")?.getBoundingClientRect();
          return Boolean(
            rect &&
              panel &&
              rect.height >= 44 &&
              rect.height < 70 &&
              contactLink.scrollWidth <= contactLink.clientWidth + 1 &&
              rect.left >= panel.left + 16 &&
              rect.right <= panel.right - 16,
          );
        })(),
        // the structured data reaches the document whole, as data
        structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
          (node) => JSON.parse(node.textContent),
        ),
        // the panes are real glass: a backdrop blur over a translucent fill
        glassPanes: [".siteHeader", ".service", ".processStrip", ".contactPanel"].every(
          (selector) => {
            const style = getComputedStyle(document.querySelector(selector));
            const filter = style.backdropFilter || style.webkitBackdropFilter || "";
            const alpha = Number(style.backgroundColor.match(/[\d.]+(?=\)$)/)?.[0] ?? 1);
            return /blur\(\d+px\)/.test(filter) && /saturate/.test(filter) && alpha < 0.7;
          },
        ),
        // the field is the plain dark blue, on the page and on the document under it
        field: [".page", "body", "html"].map(
          (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor,
        ),
        // the call to action is the orange's darker step, under white type
        ctaColors: [
          getComputedStyle(contactCta).backgroundColor,
          getComputedStyle(contactCta).color,
        ],
        // in-page links must land on a section that exists
        anchorsResolve: [...document.querySelectorAll('a[href^="#"]')].every((link) =>
          document.getElementById(link.getAttribute("href").slice(1)),
        ),
        footer: [...document.querySelectorAll(".siteFooter > *")].map((node) =>
          node.textContent?.trim(),
        ),
        // each on a line of its own: neither part of the footer wraps or is cut off
        footerFits: [...document.querySelectorAll(".siteFooter > *")].every((node) => {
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
      { ...state, pictures },
      {
        timeElements: 0,
        loginHref: "/signin",
        loginText: "Sign in",
        loginVisible: true,
        heading: ["Websites, search and ads that bring customers"],
        heroLabel: HEADLINE,
        heroDataText: HEADLINE,
        wordmark: "EMIR",
        headlineIsDisplay: true,
        headlineVisible: true,
        headlineColor: "rgb(255, 255, 255)",
        headlineFits: true,
        heroLine: "Web, SEO and advertising consultant.",
        heroLocation: "Based in Brisbane, QLD",
        heroLocationPlaced: true,
        nav: ["Services", "How I work", "Contact", "Sign in"],
        navUsable: true,
        navLinksApart: true,
        contactCtaHref: "#contact",
        contactCtaVisible: true,
        services: ["Web design and development", "SEO", "Advertising"],
        serviceIcons: 3,
        steps: ["Discover", "Design and build", "Launch and refine"],
        placeholders: 0,
        contactLinks: 1,
        contactLinkHref: "mailto:mehdi@emir.com.au",
        contactLinkText: "mehdi@emir.com.au",
        contactLinkColors: [true, "rgb(193, 74, 34)", "rgb(255, 255, 255)"],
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
        glassPanes: true,
        field: [FIELD, FIELD, FIELD],
        ctaColors: ["rgb(193, 74, 34)", "rgb(255, 255, 255)"],
        anchorsResolve: true,
        footer: ["emir.com.au", "Based in Brisbane, QLD"],
        footerFits: true,
        noHorizontalScroll: true,
        pictures: 0,
      },
      `${viewport.label} layout should show the headline, where he is based, sign-in and the email link without sideways scroll`,
    );
    // the page shows the contact method and the location that app/site.js holds
    assert.equal(state.contactLinkHref, CONTACT.href);
    assert.equal(state.contactLinkText, CONTACT.label);
    assert.equal(state.heroLocation, LOCATION_LINE);

    // the other header links land their sections just under the bar
    for (const id of ["services", "how-i-work"]) {
      await page.click(`.siteNav a[href="#${id}"]`);
      await page.waitForFunction(
        (target) => {
          const header = document.querySelector(".siteHeader")?.getBoundingClientRect();
          const title = document.querySelector(`#${target} h2`)?.getBoundingClientRect();
          return Boolean(
            header &&
              title &&
              window.location.hash === `#${target}` &&
              title.top >= header.bottom &&
              title.top <= header.bottom + 140,
          );
        },
        id,
        { timeout: 5000 },
      );
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    // the hero call to action brings the contact panel into view, clear of the
    // header, with the email link on screen under its title
    await page.click(".hero .cta");
    await page.waitForFunction(
      () => {
        const header = document.querySelector(".siteHeader")?.getBoundingClientRect();
        const title = document.querySelector("#contact-title")?.getBoundingClientRect();
        const link = document
          .querySelector('.contactPanel a[href^="mailto:"]')
          ?.getBoundingClientRect();
        return Boolean(
          header &&
            title &&
            link &&
            window.location.hash === "#contact" &&
            title.top >= header.bottom &&
            title.bottom <= window.innerHeight &&
            link.top >= title.bottom &&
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
      `${viewport.label} layout should not scroll sideways at the contact panel`,
    );

    await page.goto(`${url}/signin`, { waitUntil: "load" });
    const signInPictures = await page.evaluate(countPictures);

    const signInState = await page.evaluate(() => {
      const panel = document.querySelector(".signinPanel");
      const username = document.querySelector('input[name="username"]');
      const password = document.querySelector('input[name="password"]');
      const submit = document.querySelector(".signinSubmit");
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

      return {
        emailPresent: Boolean(document.querySelector('input[name="email"]')),
        homeHref: home?.getAttribute("href"),
        homeText: home?.textContent?.trim(),
        panelVisible: inViewport(rectFor(panel)),
        passwordVisible: inViewport(rectFor(password)),
        submitText: submit?.textContent?.trim(),
        submitVisible: inViewport(rectFor(submit)),
        title: document.querySelector(".signinTitle")?.textContent?.trim(),
        passkeyText: document.querySelector(".signinPasskey")?.textContent?.trim(),
        passkeyVisible: inViewport(rectFor(document.querySelector(".signinPasskey"))),
        // the card is glass too: a backdrop blur over a translucent fill
        glassCard: (() => {
          const style = getComputedStyle(panel);
          const filter = style.backdropFilter || style.webkitBackdropFilter || "";
          const alpha = Number(style.backgroundColor.match(/[\d.]+(?=\)$)/)?.[0] ?? 1);
          return /blur\(\d+px\)/.test(filter) && /saturate/.test(filter) && alpha < 0.7;
        })(),
        wordmark: document.querySelector(".wordmark")?.innerHTML,
        field: getComputedStyle(document.querySelector(".page")).backgroundColor,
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
      { ...signInState, pictures: signInPictures },
      {
        emailPresent: false,
        field: FIELD,
        glassCard: true,
        pictures: 0,
        wordmark: "EMIR",
        homeHref: "/",
        homeText: "Home",
        noHorizontalScroll: true,
        noVerticalScroll: true,
        panelVisible: true,
        passkeyText: "Sign in with passkey",
        passkeyVisible: true,
        passwordVisible: true,
        submitText: "Sign in",
        submitVisible: true,
        title: "Sign in",
        usernameAutocomplete: "username",
        usernameVisible: true,
      },
      `${viewport.label} sign-in layout should stay visible without scroll`,
    );

    await page.goto(`${url}/this-page-has-flown-away`, { waitUntil: "load" });
    const notFoundPictures = await page.evaluate(countPictures);

    const notFoundState = await page.evaluate(() => {
      const link = document.querySelector(".homeLink");
      const rect = link?.getBoundingClientRect();
      return {
        code: document.querySelector(".notFoundCode")?.textContent?.trim(),
        text: document.querySelector(".notFoundText")?.textContent?.trim(),
        homeHref: link?.getAttribute("href"),
        homeText: link?.textContent?.trim(),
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
        field: getComputedStyle(document.querySelector(".page")).backgroundColor,
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
      };
    });

    assert.deepEqual(
      { ...notFoundState, pictures: notFoundPictures },
      {
        code: "404",
        text: "This page has flown away.",
        homeHref: "/",
        homeText: "Back to the homepage",
        homeVisible: true,
        wordmarkHref: "/",
        wordmark: "EMIR",
        field: FIELD,
        noHorizontalScroll: true,
        pictures: 0,
      },
      `${viewport.label} 404 layout should offer a way home without sideways scroll`,
    );
  }
});

// Runs in a blank page: every pixel of a screenshot that is not the one colour.
async function inspectField({ png, field }) {
  const bitmap = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${png}`)).blob(),
  );
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  const [red, green, blue] = field.match(/\d+/g).map(Number);
  let other = 0;
  let first = "";
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i] !== red || data[i + 1] !== green || data[i + 2] !== blue) {
        other += 1;
        if (!first) first = `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]}) at ${x}, ${y}`;
      }
    }
  }
  return { width, height, other, first };
}

test("the field is one plain dark blue from the top of every page to the bottom", async (t) => {
  // The backdrop used to be layers of glowing orbs. Now nothing is painted on
  // it at all. Capture the full document with its content hidden and look at
  // what is left: every pixel of every page has to be the field colour, so a
  // gradient, a glow, a seam or a picture behind the content fails this.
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

  for (const viewport of [
    { label: "desktop", width: 1280, height: 720 },
    { label: "mobile", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const path of ["/", "/signin", "/this-page-has-flown-away"]) {
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      // Hide the content, and only the content: the panes, the type and the
      // controls. The page, its sections and anything they paint stay.
      await page.addStyleTag({
        content: `.siteHeader, .siteFooter > *, .hero > *, .band > *, .signinHome > * {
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
      const result = await reader.evaluate(inspectField, { png, field: FIELD });
      const label = `${path} ${viewport.label}`;

      assert.ok(
        result.width === viewport.width && result.height >= viewport.height,
        `${label}: expected a capture of the whole page, got ${result.width}x${result.height}`,
      );
      assert.equal(
        result.other,
        0,
        `${label}: ${result.other} pixels of the bare field are not ${FIELD}; the first is ${result.first}`,
      );
    }
  }
});
