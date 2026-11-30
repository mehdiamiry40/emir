import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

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

test("homepage, sign-in and 404 have no WCAG A/AA axe violations", async (t) => {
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

  for (const path of ["/", "/signin", "/this-page-has-flown-away"]) {
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();

      const violations = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
      }));

      assert.deepEqual(
        violations,
        [],
        `${path} (${scheme}) should have no axe violations: ${JSON.stringify(violations)}`,
      );
    }
  }
});

// Runs in the page: every visible run of text, with its colour and position.
function collectTextRuns() {
  const runs = [];
  const bar = document.querySelector(".siteHeader");
  const barRect = bar?.getBoundingClientRect();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim();
    const element = node.parentElement;
    if (!text || !element || element.closest("script, style, noscript, :disabled")) {
      continue;
    }
    const style = getComputedStyle(element);
    if (style.visibility === "hidden" || style.display === "none") continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    // Text sliding under the sticky header is covered by it: only the part
    // that is still showing below the bar has to be readable.
    const underBar = bar && !bar.contains(element);
    const rects = [...range.getClientRects()]
      .map((rect) => {
        const top =
          underBar && rect.left < barRect.right && rect.right > barRect.left
            ? Math.max(rect.top, barRect.bottom)
            : rect.top;
        return { left: rect.left, top, width: rect.width, height: rect.bottom - top };
      })
      .filter(
        (rect) =>
          rect.width > 1 &&
          rect.height > 1 &&
          rect.top + rect.height > 0 &&
          rect.top < window.innerHeight &&
          rect.left + rect.width > 0 &&
          rect.left < window.innerWidth,
      )
      .map((rect) => [rect.left, rect.top, rect.width, rect.height]);
    if (!rects.length) continue;
    const [left, top, width, height] = rects[0];
    const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
    if (onTop && onTop !== element && !element.contains(onTop) && !onTop.contains(element)) {
      continue;
    }
    const size = parseFloat(style.fontSize);
    runs.push({
      text: text.slice(0, 48),
      color: style.color,
      large: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700),
      rects,
    });
  }
  for (const input of document.querySelectorAll("input[placeholder]:not(:disabled)")) {
    if (input.value) continue;
    const rect = input.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(input).paddingLeft);
    runs.push({
      text: `placeholder "${input.placeholder}"`,
      color: getComputedStyle(input, "::placeholder").color,
      large: false,
      rects: [[rect.left + pad, rect.top + rect.height / 2 - 9, Math.min(140, rect.width - pad * 2), 18]],
    });
  }
  return runs;
}

// Runs in a blank page: the lowest contrast between each run's colour and any
// pixel of the screenshot taken with the text hidden.
async function lowestContrast({ png, runs }) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (r, g, b) =>
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const bitmap = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${png}`)).blob(),
  );
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);

  return runs.map((run) => {
    const [r, g, b] = run.color.match(/[\d.]+/g).map(Number);
    const text = luminance(r, g, b);
    let lowest = Infinity;
    for (const [left, top, w, h] of run.rects) {
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(height, Math.ceil(top + h)); y += 1) {
        for (let x = Math.max(0, Math.floor(left)); x < Math.min(width, Math.ceil(left + w)); x += 1) {
          const i = (y * width + x) * 4;
          const behind = luminance(data[i], data[i + 1], data[i + 2]);
          const ratio =
            (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05);
          if (ratio < lowest) lowest = ratio;
        }
      }
    }
    return lowest;
  });
}

const HIDE_TEXT = `
  *, *::before, *::after {
    color: transparent !important;
    -webkit-text-fill-color: transparent !important;
    text-decoration-color: transparent !important;
    caret-color: transparent !important;
  }
  ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; }
  .chevron { stroke: transparent !important; }
`;

const stylesSource = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
// What a browser without backdrop-filter gets: the stylesheet's own fallback
// block, forced on, with every blur switched off.
const unsupportedBlock = stylesSource.match(
  /@supports not \(\(backdrop-filter: blur\(1px\)\)[^{]*\{([\s\S]*?)\n\}\n/,
)?.[1];
const NO_BACKDROP_FILTER = `${unsupportedBlock}
  *, *::before, *::after {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
`;

test("text keeps WCAG AA contrast on the field and through the glass", async (t) => {
  // axe cannot see through a gradient, a backdrop blur or a translucent panel:
  // it files that text as "incomplete" instead of checking it. So measure it.
  // Read each run's colour, hide the text, and compare against what is really
  // painted behind it, at every scroll position, so each pane is measured with
  // its sheen and its rim, and the sticky header over everything it can cover:
  // the white headline, the orange call to action and every pane.
  assert.ok(unsupportedBlock, "the stylesheet has a fallback for no backdrop-filter");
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
  // prefers-reduced-transparency has no Playwright switch, so media features
  // are set over the DevTools protocol.
  const transparency = await context.newCDPSession(page);

  const failures = [];
  let measured = 0;
  let lowest = { ratio: Infinity, label: "" };

  // A capture can stall on a busy machine. That says nothing about contrast,
  // so a stalled capture is taken once more before it counts as a failure.
  async function capture(label) {
    try {
      return await page.screenshot({ timeout: 15000 });
    } catch {
      try {
        return await page.screenshot({ timeout: 30000 });
      } catch (error) {
        throw new Error(`${label}: ${error.message}`, { cause: error });
      }
    }
  }

  async function measure(label) {
    const runs = await page.evaluate(collectTextRuns);
    const style = await page.addStyleTag({ content: HIDE_TEXT });
    const png = (await capture(label)).toString("base64");
    await style.evaluate((node) => node.remove());
    const ratios = await reader.evaluate(lowestContrast, { png, runs });
    runs.forEach((run, index) => {
      measured += 1;
      const required = run.large ? 3 : 4.5;
      if (ratios[index] / required < lowest.ratio / (lowest.required ?? 1)) {
        lowest = { ratio: ratios[index], required, label: `${label}: "${run.text}"` };
      }
      if (ratios[index] < required) {
        failures.push(`${label}: "${run.text}" is ${ratios[index].toFixed(2)}:1, needs ${required}:1`);
      }
    });
  }

  for (const viewport of [
    { label: "desktop", width: 1280, height: 720 },
    { label: "mobile", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    // The solid panes used when blur is unwanted or unavailable have to pass too.
    for (const mode of ["glass", "reduced transparency", "no backdrop-filter"]) {
      await transparency.send("Emulation.setEmulatedMedia", {
        features: [
          {
            name: "prefers-reduced-transparency",
            value: mode === "reduced transparency" ? "reduce" : "no-preference",
          },
          // No smooth scrolling or transitions: every capture is of a page at rest.
          { name: "prefers-reduced-motion", value: "reduce" },
        ],
      });
      const open = async (path) => {
        await page.goto(`${url}${path}`, { waitUntil: "load" });
        // the type is measured where the real font puts it
        await page.evaluate(() => document.fonts.ready);
        if (mode === "no backdrop-filter") {
          await page.addStyleTag({ content: NO_BACKDROP_FILTER });
        }
      };

      await open("/");
      const maxScroll = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      for (let top = 0; top < maxScroll + 90; top += 90) {
        const y = Math.min(top, maxScroll);
        await page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), y);
        await measure(`/ ${viewport.label} ${mode} scrolled ${y}px`);
      }

      for (const path of ["/signin", "/this-page-has-flown-away"]) {
        await open(path);
        await measure(`${path} ${viewport.label} ${mode}`);
      }
    }
  }

  t.diagnostic(
    `measured ${measured} runs; closest to its limit: ${lowest.label} at ${lowest.ratio.toFixed(2)}:1 (needs ${lowest.required}:1)`,
  );
  assert.ok(measured > 300, `expected to measure the page's text, measured ${measured} runs`);
  assert.deepEqual(failures, [], "every run of text should meet WCAG AA against its real background");
});
