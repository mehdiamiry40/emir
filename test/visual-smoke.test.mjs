import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { THEME_COLOR } from "../app/site.js";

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
const NIGHT = `rgb(${[1, 3, 5].map((at) => parseInt(THEME_COLOR.slice(at, at + 2), 16)).join(", ")})`;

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
    await page.locator('.signalCanvas[data-ready="true"]').waitFor({
      state: "visible",
    });

    const state = await page.evaluate(() => {
      const eagle = document.querySelector(".eagleWrap");
      const login = document.querySelector(".signinCta");
      const signal = document.querySelector(".signalCanvas");
      const contactCta = document.querySelector(".hero .cta");
      const stage = document.querySelector(".hero .signalStage")?.getBoundingClientRect();
      const quote = document.querySelector(".heroQuote");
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

      const eagleRect = rectFor(eagle);
      const loginRect = rectFor(login);
      const signalContext = signal?.getContext("2d", { willReadFrequently: true });
      const signalPixels = signalContext
        ? signalContext.getImageData(0, 0, signal.width, signal.height).data
        : [];
      let visibleSignalSamples = 0;
      for (let index = 3; index < signalPixels.length; index += 16) {
        if (signalPixels[index] > 0) visibleSignalSamples += 1;
      }

      return {
        timeElements: document.querySelectorAll("time").length,
        eagleLabel: eagle?.getAttribute("aria-label"),
        eagleTag: eagle?.tagName,
        eagleVisible: inViewport(eagleRect),
        loginHref: login?.getAttribute("href"),
        loginText: login?.textContent?.trim(),
        loginVisible: inViewport(loginRect),
        heading: [...document.querySelectorAll("h1")].map((node) =>
          node.textContent?.trim(),
        ),
        heroLabel: quote?.getAttribute("aria-label"),
        // a display headline, not body-sized type
        headlineIsDisplay:
          parseFloat(getComputedStyle(quote).fontSize) >= (window.innerWidth >= 1000 ? 56 : 44),
        heroLine: document.querySelector(".heroLine")?.textContent?.trim(),
        // the first screen holds the whole hero, down to its call to action
        heroFillsFirstScreen:
          document.querySelector(".hero").getBoundingClientRect().bottom >=
          window.innerHeight - 1,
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
        placeholder: document
          .querySelector('.contactPanel [data-placeholder="contact"]')
          ?.textContent?.trim(),
        // the panes are real glass: a backdrop blur over a translucent fill
        glassPanes: [".siteHeader", ".service", ".processStrip", ".contactPanel"].every(
          (selector) => {
            const style = getComputedStyle(document.querySelector(selector));
            const filter = style.backdropFilter || style.webkitBackdropFilter || "";
            const alpha = Number(style.backgroundColor.match(/[\d.]+(?=\)$)/)?.[0] ?? 1);
            return /blur\(\d+px\)/.test(filter) && /saturate/.test(filter) && alpha < 0.7;
          },
        ),
        stage: getComputedStyle(document.querySelector(".page")).backgroundColor,
        // in-page links must land on a section that exists
        anchorsResolve: [...document.querySelectorAll('a[href^="#"]')].every((link) =>
          document.getElementById(link.getAttribute("href").slice(1)),
        ),
        footer: document.querySelector(".siteFooter")?.textContent?.trim(),
        // the eagle and its signal are the hero's centrepiece: centred, large,
        // whole, and still an emblem rather than a canvas that fills the screen
        emblemIsCentrepiece: Boolean(
          stage &&
            Math.abs(stage.left + stage.width / 2 - window.innerWidth / 2) <= 1 &&
            stage.width >= 0.35 * Math.min(window.innerWidth, window.innerHeight) &&
            inViewport(stage) &&
            (stage.width * stage.height) / (window.innerWidth * window.innerHeight) < 0.4,
        ),
        signalCanvasReady: signal?.dataset.ready === "true",
        signalHasPixels: visibleSignalSamples > 100,
        signalRayCount: Number(
          document.querySelector(".signalField")?.dataset.rayCount,
        ),
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
      };
    });

    // The page is a column of sections, so it scrolls down. It must never scroll sideways.
    assert.deepEqual(
      state,
      {
        timeElements: 0,
        eagleLabel: "Animate eagle",
        eagleTag: "BUTTON",
        eagleVisible: true,
        loginHref: "/signin",
        loginText: "Sign in",
        loginVisible: true,
        heading: ["Rise above the noise."],
        heroLabel: "Rise above the noise.",
        headlineIsDisplay: true,
        heroLine: "Web, SEO and advertising consultant.",
        heroFillsFirstScreen: true,
        nav: ["Services", "How I work", "Contact", "Sign in"],
        navUsable: true,
        navLinksApart: true,
        contactCtaHref: "#contact",
        contactCtaVisible: true,
        services: ["Web design and development", "SEO", "Advertising"],
        serviceIcons: 3,
        steps: ["Discover", "Design and build", "Launch and refine"],
        placeholder: "Placeholder: contact method to be added.",
        glassPanes: true,
        stage: NIGHT,
        anchorsResolve: true,
        footer: "emir.com.au",
        emblemIsCentrepiece: true,
        signalCanvasReady: true,
        signalHasPixels: true,
        signalRayCount: 128,
        noHorizontalScroll: true,
      },
      `${viewport.label} layout should show the eagle, sign-in and contact link without sideways scroll`,
    );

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

    // the hero call to action brings the contact panel into view, clear of the header
    await page.click(".hero .cta");
    await page.waitForFunction(
      () => {
        const header = document.querySelector(".siteHeader")?.getBoundingClientRect();
        const title = document.querySelector("#contact-title")?.getBoundingClientRect();
        return Boolean(
          header &&
            title &&
            window.location.hash === "#contact" &&
            title.top >= header.bottom &&
            title.bottom <= window.innerHeight,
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
        stage: getComputedStyle(document.querySelector(".page")).backgroundColor,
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
      signInState,
      {
        emailPresent: false,
        homeHref: "/",
        homeText: "Home",
        noHorizontalScroll: true,
        noVerticalScroll: true,
        panelVisible: true,
        passkeyText: "Sign in with passkey",
        passkeyVisible: true,
        passwordVisible: true,
        stage: NIGHT,
        submitText: "Sign in",
        submitVisible: true,
        title: "Sign in",
        usernameAutocomplete: "username",
        usernameVisible: true,
      },
      `${viewport.label} sign-in layout should stay visible without scroll`,
    );

    await page.goto(`${url}/this-page-has-flown-away`, { waitUntil: "load" });

    const notFoundState = await page.evaluate(() => {
      const link = document.querySelector(".homeLink");
      const rect = link?.getBoundingClientRect();
      return {
        code: document.querySelector(".notFoundCode")?.textContent?.trim(),
        text: document.querySelector(".notFoundText")?.textContent?.trim(),
        homeHref: link?.getAttribute("href"),
        homeVisible: Boolean(
          rect &&
            rect.width > 0 &&
            rect.top >= 0 &&
            rect.bottom <= window.innerHeight &&
            rect.left >= 0 &&
            rect.right <= window.innerWidth,
        ),
        wordmarkHref: document.querySelector(".wordmark")?.getAttribute("href"),
        // the signal is there, with nothing at its centre
        signalWithoutEagle:
          document.querySelectorAll(".signalCanvas").length === 1 &&
          document.querySelectorAll(".eagleWrap, .eagleMark").length === 0,
        stage: getComputedStyle(document.querySelector(".page")).backgroundColor,
        noHorizontalScroll:
          document.documentElement.scrollWidth <= window.innerWidth + 1 &&
          document.body.scrollWidth <= window.innerWidth + 1,
      };
    });

    assert.deepEqual(
      notFoundState,
      {
        code: "404",
        text: "This page has flown away.",
        homeHref: "/",
        homeVisible: true,
        wordmarkHref: "/",
        signalWithoutEagle: true,
        stage: NIGHT,
        noHorizontalScroll: true,
      },
      `${viewport.label} 404 layout should offer a way home without sideways scroll`,
    );
  }
});

test("the signal rests when it is off screen or motion is reduced", async (t) => {
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());

  // Every frame the signal draws starts by clearing its canvas, so count those.
  const countFrames = () => {
    window.signalFrames = 0;
    const clearRect = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      window.signalFrames += 1;
      return clearRect.apply(this, args);
    };
  };
  async function framesIn(page, milliseconds) {
    await page.evaluate(() => {
      window.signalFrames = 0;
    });
    await delay(milliseconds);
    return page.evaluate(() => window.signalFrames);
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(countFrames);
  await page.goto(url, { waitUntil: "load" });
  await page.locator('.signalCanvas[data-ready="true"]').waitFor();
  assert.ok((await framesIn(page, 600)) > 5, "the signal moves while it is on screen");

  // scrolled past the hero there is nothing to watch, so nothing is drawn
  await page.evaluate(() => window.scrollTo({ top: 1400, behavior: "instant" }));
  await delay(300);
  assert.equal(await framesIn(page, 600), 0, "the signal holds still off screen");

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await delay(300);
  assert.ok((await framesIn(page, 600)) > 5, "the signal resumes when it returns");

  // switching the preference on while the page is open stops it, with a frame left drawn
  await page.emulateMedia({ reducedMotion: "reduce" });
  await delay(300);
  assert.equal(await framesIn(page, 600), 0, "the signal stops for reduced motion");
  assert.equal(
    await page.evaluate(() => {
      const canvas = document.querySelector(".signalCanvas");
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let drawn = 0;
      for (let index = 3; index < pixels.length; index += 16) if (pixels[index] > 0) drawn += 1;
      return drawn > 100;
    }),
    true,
    "the still signal is still drawn",
  );

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await delay(300);
  assert.ok((await framesIn(page, 600)) > 5, "the signal moves again when motion is allowed");

  // and a visitor who arrives with the preference set never sees it move
  const still = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: "reduce",
  });
  await still.addInitScript(countFrames);
  await still.goto(url, { waitUntil: "load" });
  await still.locator('.signalCanvas[data-ready="true"]').waitFor();
  await delay(300);
  assert.equal(await framesIn(still, 600), 0, "the signal never starts with reduced motion");
});

// Runs in a blank page. Looks for a straight edge in a screenshot of the bare
// backdrop: a line whose step in level is not explained by the steps around it.
// Lines are compared in pairs, which cancels the browser's own gradient dither.
async function inspectBackdrop({ png, bands }) {
  const bitmap = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${png}`)).blob(),
  );
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  const level = (x, y) => {
    const i = (y * width + x) * 4;
    return (data[i] + data[i + 1] + data[i + 2]) / 3;
  };
  const WINDOW = 80;
  let worst = { step: 0, where: "" };

  function scan(kind, length, breadth, read) {
    for (let start = 0; start + WINDOW <= breadth; start += WINDOW / 2) {
      const mean = new Float32Array(length);
      for (let i = 0; i < length; i += 1) {
        let sum = 0;
        for (let b = start; b < start + WINDOW; b += 1) sum += read(i, b);
        mean[i] = sum / WINDOW;
      }
      const step = (i) => (mean[i + 2] + mean[i + 3]) / 2 - (mean[i] + mean[i + 1]) / 2;
      for (let i = 12; i < length - 14; i += 1) {
        const around = [-10, -8, -6, -4, 4, 6, 8, 10]
          .map((offset) => step(i + offset))
          .sort((a, b) => a - b);
        const excess = Math.abs(step(i) - (around[3] + around[4]) / 2);
        if (excess > worst.step) worst = { step: excess, where: `${kind} ${i}, from ${start}` };
      }
    }
  }
  scan("row", height, width, (y, x) => level(x, y));
  scan("column", width, height, (x, y) => level(x, y));

  const pixel = (x, y) => {
    const i = (y * width + x) * 4;
    return `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`;
  };
  // how vivid the most colourful pixel behind each section is
  const colour = bands.map(({ top, bottom }) => {
    let most = 0;
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(height, Math.ceil(bottom)); y += 4) {
      for (let x = 0; x < width; x += 4) {
        const i = (y * width + x) * 4;
        const spread =
          Math.max(data[i], data[i + 1], data[i + 2]) -
          Math.min(data[i], data[i + 1], data[i + 2]);
        if (spread > most) most = spread;
      }
    }
    return most;
  });

  return {
    worst,
    colour,
    firstRow: [0, width >> 1, width - 1].map((x) => pixel(x, 0)),
    lastRow: [0, width >> 1, width - 1].map((x) => pixel(x, height - 1)),
  };
}

test("the orbs run behind the whole page without a seam", async (t) => {
  // v1 had a wash that stopped one screen down, leaving a line across the page.
  // Capture the full document with its content hidden and look at the backdrop
  // alone: colour behind every section, no straight edge anywhere, and plain
  // night along the first and last row, where the page meets the browser.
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
    { path: "/", sections: [".hero", ".services", ".process", ".contact"] },
    { path: "/signin", sections: [".signinHome"] },
    { path: "/this-page-has-flown-away", sections: [".notFoundHome"] },
  ];

  for (const viewport of [
    { label: "desktop", width: 1280, height: 720 },
    { label: "mobile", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const { path, sections } of pages) {
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      const bands = await page.evaluate(
        (selectors) =>
          selectors.map((selector) => {
            const rect = document.querySelector(selector).getBoundingClientRect();
            return { top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY };
          }),
        sections,
      );
      await page.addStyleTag({
        content: `.siteHeader, .siteFooter > *, .hero > *, .band > *, .signinHome > * {
          visibility: hidden !important;
        }`,
      });
      const png = (await page.screenshot({ fullPage: true })).toString("base64");
      const result = await reader.evaluate(inspectBackdrop, { png, bands });
      const label = `${path} ${viewport.label}`;

      assert.ok(
        result.worst.step < 1.6,
        `${label}: the backdrop has a straight edge at ${result.worst.where} (a step of ${result.worst.step.toFixed(2)} levels)`,
      );
      result.colour.forEach((spread, index) => {
        assert.ok(
          spread >= 90,
          `${label}: no vivid orb behind ${sections[index]} (strongest colour spread ${spread})`,
        );
      });
      assert.deepEqual(
        [...result.firstRow, ...result.lastRow],
        Array(6).fill(NIGHT),
        `${label}: the page should begin and end in plain night`,
      );
    }
  }
});
