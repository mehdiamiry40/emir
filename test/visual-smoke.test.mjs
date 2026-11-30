import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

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
      const stage = document.querySelector(".signalStage")?.getBoundingClientRect();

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
        heroLabel: document.querySelector(".heroQuote")?.getAttribute("aria-label"),
        contactCtaHref: contactCta?.getAttribute("href"),
        contactCtaVisible: inViewport(rectFor(contactCta)),
        services: [...document.querySelectorAll(".service .serviceName")].map((node) =>
          node.textContent?.trim(),
        ),
        // in-page links must land on a section that exists
        anchorsResolve: [...document.querySelectorAll('a[href^="#"]')].every((link) =>
          document.getElementById(link.getAttribute("href").slice(1)),
        ),
        footer: document.querySelector(".siteFooter")?.textContent?.trim(),
        // the eagle is a mark beside the text, not a canvas that fills the screen
        eagleIsAMark: Boolean(
          stage &&
            (stage.width * stage.height) / (window.innerWidth * window.innerHeight) <
              0.3,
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

    // The page has sections now, so it may scroll down. It must never scroll sideways.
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
        contactCtaHref: "#contact",
        contactCtaVisible: true,
        services: ["Web design and development", "SEO", "Advertising"],
        anchorsResolve: true,
        footer: "emir.com.au",
        eagleIsAMark: true,
        signalCanvasReady: true,
        signalHasPixels: true,
        signalRayCount: 128,
        noHorizontalScroll: true,
      },
      `${viewport.label} layout should show the eagle, sign-in and contact link without sideways scroll`,
    );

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
        noHorizontalScroll: true,
      },
      `${viewport.label} 404 layout should offer a way home without sideways scroll`,
    );
  }
});
