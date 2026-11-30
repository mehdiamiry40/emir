import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_COLOR, INK_COLOR, SITE_NAME, THEME_COLOR } from "./site";

export const alt = "Cobalt eagle signal and statement on a pale mist background";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// --cobalt-deep in app/globals.css: the eagle is a shade darker than its signal.
const EAGLE_COLOR = "#123d8f";
const SIGNAL_SIZE = 430;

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

  // The icon is drawn in near-black. Recolour it here rather than with a CSS
  // filter, which can only reach black or white.
  const tintedEagle = eagle.replace(/fill="#[0-9a-f]{3,8}"/gi, `fill="${EAGLE_COLOR}"`);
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
          backgroundImage:
            "radial-gradient(circle at 78% 46%, rgba(47,100,199,0.3), rgba(47,100,199,0) 58%), radial-gradient(circle at 4% 0%, rgba(255,250,238,0.95), rgba(255,250,238,0) 52%)",
          color: INK_COLOR,
          fontFamily: "Inter",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 64,
            display: "flex",
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          {SITE_NAME}
        </div>

        <div
          style={{
            position: "absolute",
            top: (size.height - SIGNAL_SIZE) / 2,
            right: 84,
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
                background: "rgba(47,100,199,0.34)",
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
                width: 4,
                height: 4,
                display: "flex",
                borderRadius: 2,
                background: BRAND_COLOR,
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={eagleSrc}
            width={282}
            height={68}
            alt=""
            style={{ position: "absolute" }}
          />
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 60,
            left: 64,
            display: "flex",
            flexDirection: "column",
            fontSize: 62,
            fontWeight: 700,
            letterSpacing: -0.6,
            lineHeight: 1.04,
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
