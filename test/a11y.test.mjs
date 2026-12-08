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
import { OCEAN_COLOR, WASH_COLOR } from "../app/site.js";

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

// "#263fa9" as the browser reports a computed colour: "rgb(38, 63, 169)".
function computed(hex) {
  return `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
}

const stylesSource = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

// A colour token, read from the stylesheet, as a computed colour.
function token(name) {
  const hex = stylesSource.match(new RegExp(`\\n  ${name}: (#[0-9a-f]{6});`))?.[1];
  assert.ok(hex, `${name} should be a colour in the stylesheet`);
  return computed(hex);
}

const OCEAN = computed(OCEAN_COLOR);
const WASH = computed(WASH_COLOR);
const BLUE_2 = token("--blue-2");
const BLUE_8 = token("--blue-8");

// WCAG contrast ratio between two computed colours.
function contrast(first, second) {
  const luminance = (colour) => {
    const [red, green, blue] = colour
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map((value) => {
        const c = Number(value) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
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

      // Light only: a visitor's dark scheme does not swap the palette. The
      // page stays the wash under the ocean header.
      assert.deepEqual(
        await page.evaluate(() =>
          ["body", ".page", ".siteHeader"].map(
            (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor,
          ),
        ),
        [WASH, WASH, OCEAN],
        `${path} (${scheme}) should keep the light palette`,
      );
    }
  }
});

// Runs in the page: every visible run of text, with its colour and position.
function collectTextRuns() {
  const runs = [];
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
    const rects = [...range.getClientRects()]
      .filter(
        (rect) =>
          rect.width > 1 &&
          rect.height > 1 &&
          rect.bottom > 0 &&
          rect.top < window.innerHeight &&
          rect.right > 0 &&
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

test("text keeps WCAG AA contrast on the wash, in the well and on the ocean bands", async (t) => {
  // Measure it instead of trusting the tokens: read each run's colour, hide
  // the text, and compare against what is really painted behind it, at every
  // scroll position, so each line is measured on the band it actually sits
  // on: wash type on the ocean, the inks on the wash and in the well, ocean
  // type on a wash button, the placeholder in an input. It is measured again
  // for a visitor who asks for more contrast.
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
  // prefers-contrast has no Playwright switch that reaches "more" here, so
  // media features are set over the DevTools protocol.
  const media = await context.newCDPSession(page);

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

    for (const mode of ["default", "more contrast"]) {
      await media.send("Emulation.setEmulatedMedia", {
        features: [
          {
            name: "prefers-contrast",
            value: mode === "more contrast" ? "more" : "no-preference",
          },
          // No smooth scrolling or transitions: every capture is of a page at rest.
          { name: "prefers-reduced-motion", value: "reduce" },
        ],
      });
      const open = async (path) => {
        await page.goto(`${url}${path}`, { waitUntil: "load" });
        // the type is measured where the real font puts it
        await page.evaluate(() => document.fonts.ready);
      };

      await open("/");
      assert.equal(
        await page.evaluate(() => matchMedia("(prefers-contrast: more)").matches),
        mode === "more contrast",
        `${mode}: the contrast preference should be emulated`,
      );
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

// Runs in the page: the focused control, the ring it shows, and the surface
// that ring is drawn on.
function describeFocus() {
  const element = document.activeElement;
  if (!element || element === document.body || element === document.documentElement) return null;
  const style = getComputedStyle(element);
  let ground = "rgba(0, 0, 0, 0)";
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const fill = getComputedStyle(parent).backgroundColor;
    if (fill !== "rgba(0, 0, 0, 0)") {
      ground = fill;
      break;
    }
  }
  const rect = element.getBoundingClientRect();
  return {
    name:
      element.getAttribute("aria-label") ||
      element.getAttribute("name") ||
      element.textContent.trim(),
    focusVisible: element.matches(":focus-visible"),
    style: style.outlineStyle,
    width: parseFloat(style.outlineWidth),
    offset: parseFloat(style.outlineOffset),
    ring: style.outlineColor,
    ground,
    rect: [rect.left, rect.top, rect.width, rect.height],
    onScreen:
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= window.innerHeight &&
      rect.right <= window.innerWidth,
  };
}

// Runs in a blank page: the colours of the given pixels of a screenshot.
async function pixelsAt({ png, points }) {
  const bitmap = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${png}`)).blob(),
  );
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  context.drawImage(bitmap, 0, 0);
  return points.map(([x, y]) => {
    const [red, green, blue] = context.getImageData(x, y, 1, 1).data;
    return `rgb(${red}, ${green}, ${blue})`;
  });
}

test("every control is reached by keyboard and shows a sharp focus ring", async (t) => {
  // Tab through each page. Every stop has to show the ring: two solid pixels,
  // clear of the control, in the ocean on the wash and in the wash on the
  // ocean, where an ocean ring would vanish. The ring is then looked for in a
  // screenshot, so one that is clipped or painted over fails too.
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());

  // Reduced motion, so a control scrolled into view is there at once.
  const context = await browser.newContext({ reducedMotion: "reduce" });
  t.after(() => context.close());
  const page = await context.newPage();
  const reader = await context.newPage();

  const expected = {
    // After the hero: the three service cards' links, the email link, then
    // the footer's links to the other pages.
    "/": (wide) => [
      "EMIR",
      ...(wide ? ["Services", "How I work", "Contact"] : []),
      "Sign in",
      "Get in touch",
      "More about web design and development",
      "More about SEO",
      "More about advertising",
      "mehdi@emir.com.au",
      "Web design and development",
      "SEO",
      "Advertising",
      "About",
      "FAQ",
    ],
    "/signin": () => [
      "EMIR",
      "Home",
      "username",
      "password",
      "Show password",
      "Sign in",
      "Sign in with passkey",
    ],
    "/this-page-has-flown-away": () => ["EMIR", "Back to the homepage"],
  };

  for (const viewport of [
    { label: "desktop", width: 1280, height: 720 },
    { label: "mobile", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const [path, names] of Object.entries(expected)) {
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      // Go once round the page. The sign-in form takes focus on load, so the
      // round can start in the middle and pass through the browser's own
      // chrome on its way back to the top.
      const want = names(viewport.width >= 480);
      const stops = [];
      for (let press = 0; press < want.length + 6; press += 1) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate(describeFocus);
        if (!stop) continue;
        if (stops.some((seen) => seen.name === stop.name)) break;
        const label = `${path} ${viewport.label}: "${stop.name}"`;

        assert.equal(stop.focusVisible, true, `${label} should match :focus-visible`);
        assert.equal(stop.onScreen, true, `${label} should be scrolled into view`);
        assert.equal(stop.style, "solid", `${label} should show a solid ring`);
        assert.ok(stop.width >= 2, `${label} should show a ring of two pixels, got ${stop.width}`);
        assert.ok(stop.offset >= 0, `${label}'s ring should sit outside the control`);
        // The ring is the opposite of the surface it is drawn on.
        assert.equal(
          stop.ring,
          stop.ground === OCEAN ? WASH : OCEAN,
          `${label} on ${stop.ground} should show the right ring`,
        );
        assert.ok(
          contrast(stop.ring, stop.ground) >= 3,
          `${label}: the ring is ${contrast(stop.ring, stop.ground).toFixed(2)}:1 against its surface`,
        );

        // And it is really painted: one pixel inside the ring, at the middle
        // of the control's left edge and of its top edge.
        const [left, top, width, height] = stop.rect;
        const reach = stop.offset + 1;
        const points = [
          [Math.floor(left - reach), Math.floor(top + height / 2)],
          [Math.floor(left + width / 2), Math.floor(top - reach)],
        ];
        const png = (await page.screenshot()).toString("base64");
        assert.deepEqual(
          await reader.evaluate(pixelsAt, { png, points }),
          [stop.ring, stop.ring],
          `${label}: the ring should be painted around the control`,
        );
        stops.push(stop);
      }

      // The same round, read from the top of the page.
      const round = stops.map((stop) => stop.name);
      const top = Math.max(0, round.indexOf(want[0]));
      assert.deepEqual(
        [...round.slice(top), ...round.slice(0, top)],
        want,
        `${path} ${viewport.label}: the keyboard should reach every control, in order`,
      );
    }
  }
});

test("the only motion is a colour change and a smooth scroll, and reduced motion removes both", async (t) => {
  const { server, url } = await startServer();
  t.after(async () => {
    server.kill();
    await once(server, "exit").catch(() => {});
  });

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  t.after(() => browser.close());

  // Runs in the page: everything that would move, and how.
  const readMotion = () => {
    const everything = [...document.querySelectorAll("*")];
    const moving = everything.filter((element) =>
      getComputedStyle(element)
        .transitionDuration.split(",")
        .some((duration) => parseFloat(duration) > 0),
    );
    return {
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
      // every transition on the page, reduced to its distinct shapes
      transitions: [
        ...new Set(
          moving.map((element) => {
            const style = getComputedStyle(element);
            return `${style.transitionProperty} ${style.transitionDuration} ${style.transitionTimingFunction}`;
          }),
        ),
      ].sort(),
      moving: moving.length,
      // nothing runs on its own: no animation, declared or under way. (A
      // transition answers the visitor: the sign-in form's first field takes
      // focus on load, and its edge changes colour as it does.)
      animated: everything.filter((element) => getComputedStyle(element).animationName !== "none")
        .length,
      running: document.getAnimations().filter((animation) => !(animation instanceof CSSTransition))
        .length,
      changing: document.getAnimations().length,
    };
  };
  const fillOf = (selector) => (page) =>
    page.evaluate(
      (target) => getComputedStyle(document.querySelector(target)).backgroundColor,
      selector,
    );

  const EASE = "cubic-bezier(0.37, 0, 0.63, 1)";
  const pages = [
    {
      path: "/",
      transitions: [`background-color 0.12s ${EASE}`],
      // a wash button on the ocean darkens a step under the pointer
      hover: ".hero .cta",
      rest: WASH,
      hovered: BLUE_2,
    },
    {
      path: "/signin",
      transitions: [`background-color 0.12s ${EASE}`, `border-color 0.12s ${EASE}`],
      // a primary button on the wash darkens a step under the pointer
      hover: ".signinSubmit",
      rest: OCEAN,
      hovered: BLUE_8,
    },
    {
      path: "/this-page-has-flown-away",
      transitions: [`background-color 0.12s ${EASE}`],
      hover: ".homeLink",
      rest: OCEAN,
      hovered: BLUE_8,
    },
  ];

  for (const reducedMotion of ["no-preference", "reduce"]) {
    const context = await browser.newContext({
      reducedMotion,
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();

    for (const { path, transitions, hover, rest, hovered } of pages) {
      await page.goto(`${url}${path}`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const label = `${path} (${reducedMotion})`;
      const motion = await page.evaluate(readMotion);

      assert.equal(motion.animated, 0, `${label}: nothing should be animated`);
      assert.equal(motion.running, 0, `${label}: nothing should be moving at rest`);
      if (reducedMotion === "reduce") {
        assert.equal(motion.changing, 0, `${label}: not even a colour should be in transition`);
        assert.deepEqual(
          { scroll: motion.scroll, transitions: motion.transitions, moving: motion.moving },
          { scroll: "auto", transitions: [], moving: 0 },
          `${label}: reduced motion should leave no transition and no smooth scroll`,
        );
      } else {
        assert.equal(motion.scroll, "smooth", `${label}: a section link should scroll smoothly`);
        assert.deepEqual(
          motion.transitions,
          transitions,
          `${label}: the only transitions should be 0.12s colour changes`,
        );
      }

      // Hover still answers either way: with reduced motion at once, and
      // otherwise by the end of the transition.
      const fill = fillOf(hover);
      assert.equal(await fill(page), rest, `${label}: ${hover} at rest`);
      await page.hover(hover);
      if (reducedMotion === "reduce") {
        assert.equal(await fill(page), hovered, `${label}: ${hover} should change at once`);
      } else {
        await page.waitForFunction(
          ({ target, colour }) =>
            getComputedStyle(document.querySelector(target)).backgroundColor === colour,
          { target: hover, colour: hovered },
          { timeout: 5000 },
        );
      }
      await page.mouse.move(0, 0);
    }

    await context.close();
  }
});
