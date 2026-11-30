import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  BRAND_COLOR,
  BRAND_COLOR_DEEP,
  BRAND_NAVY,
  BRAND_NAVY_DEEP,
  INK_COLOR,
  SIGNAL_COLOR,
  SITE_NAME,
  THEME_COLOR,
} from "./site";

export const alt =
  "White eagle in a glowing orange signal, with the statement Rise above the noise, on a dark navy background";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SIGNAL_SIZE = 440;

// A palette colour at an alpha, so every colour on the card comes from site.js.
function tint(hex, alpha) {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgba(${channels.join(",")},${alpha})`;
}

// One orb: stops are [alpha, percent] pairs, ending at zero so it has no rim.
function orb(at, colours, stops) {
  const list = stops.map(
    ([alpha, percent], index) =>
      `${tint(colours[Math.min(index, colours.length - 1)], alpha)} ${percent}%`,
  );
  return `radial-gradient(circle at ${at}, ${list.join(", ")})`;
}

// The page's orbs, as in app/globals.css: the orange light of the signal
// behind the eagle, and navy in the four corners. Orange laid straight over
// navy fades through mauve, so a pool of night sits between them and both fade
// through the night instead.
const ORBS = [
  orb(
    "76% 50%",
    [BRAND_COLOR, BRAND_COLOR, BRAND_COLOR_DEEP],
    [
      [0.62, 0],
      [0.4, 9],
      [0.2, 19],
      [0.06, 30],
      [0, 40],
    ],
  ),
  orb(
    "76% 50%",
    [THEME_COLOR],
    [
      [0.94, 0],
      [0.86, 24],
      [0.56, 38],
      [0.18, 50],
      [0, 60],
    ],
  ),
  orb(
    "100% 0%",
    [BRAND_NAVY],
    [
      [1, 0],
      [0.74, 9],
      [0.36, 19],
      [0.1, 30],
      [0, 42],
    ],
  ),
  orb(
    "100% 100%",
    [BRAND_NAVY],
    [
      [0.95, 0],
      [0.7, 8],
      [0.34, 17],
      [0.1, 27],
      [0, 38],
    ],
  ),
  orb(
    "0% 100%",
    [BRAND_NAVY_DEEP],
    [
      [1, 0],
      [0.74, 9],
      [0.36, 19],
      [0.1, 30],
      [0, 42],
    ],
  ),
  orb(
    "14% 0%",
    [BRAND_NAVY],
    [
      [1, 0],
      [0.74, 11],
      [0.36, 23],
      [0.1, 36],
      [0, 50],
    ],
  ),
].join(", ");

const RAYS = Array.from({ length: 96 }, (_, index) => {
  const angle = (index / 96) * Math.PI * 2;
  return {
    angle: index * 3.75,
    x: 50 + Math.cos(angle) * 48,
    y: 50 + Math.sin(angle) * 48,
  };
});
const RAY_LINES = Array.from({ length: 48 }, (_, index) => index * 3.75);

export default async function OpengraphImage() {
  const [eagle, font] = await Promise.all([
    readFile(join(process.cwd(), "public/eagle-icon.svg"), "utf8"),
    readFile(join(process.cwd(), "assets/inter-700.ttf")),
  ]);

  // The icon is drawn in near-black. Recolour it here so it matches the page's ink.
  const tintedEagle = eagle.replace(/fill="#[0-9a-f]{3,8}"/gi, `fill="${INK_COLOR}"`);
  const eagleSrc = `data:image/svg+xml;base64,${Buffer.from(tintedEagle).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: THEME_COLOR,
          backgroundImage: ORBS,
          color: INK_COLOR,
          fontFamily: "Inter",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 54,
            left: 64,
            display: "flex",
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 0.6,
          }}
        >
          {SITE_NAME}
        </div>

        <div
          style={{
            position: "absolute",
            top: (size.height - SIGNAL_SIZE) / 2,
            right: 68,
            width: SIGNAL_SIZE,
            height: SIGNAL_SIZE,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: SIGNAL_SIZE / 2,
          }}
        >
          {RAY_LINES.map((angle) => (
            <div
              key={`ray-${angle}`}
              style={{
                position: "absolute",
                top: SIGNAL_SIZE / 2,
                left: 8,
                width: SIGNAL_SIZE - 16,
                height: 1,
                display: "flex",
                background: tint(SIGNAL_COLOR, 0.45),
                transform: `rotate(${angle}deg)`,
              }}
            />
          ))}
          {RAYS.map((ray) => (
            <div
              key={`dot-${ray.angle}`}
              style={{
                position: "absolute",
                left: `${ray.x}%`,
                top: `${ray.y}%`,
                width: 5,
                height: 5,
                display: "flex",
                borderRadius: 3,
                background: SIGNAL_COLOR,
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={eagleSrc}
            width={300}
            height={72}
            alt=""
            style={{ position: "absolute" }}
          />
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 58,
            left: 64,
            display: "flex",
            flexDirection: "column",
            fontSize: 92,
            fontWeight: 700,
            letterSpacing: -4,
            lineHeight: 0.98,
          }}
        >
          <div style={{ display: "flex" }}>Rise above</div>
          <div style={{ display: "flex" }}>the noise.</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Inter",
          data: font,
          weight: 700,
          style: "normal",
        },
      ],
    },
  );
}
