import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { INK_COLOR, SIGNAL_COLOR, SITE_NAME, THEME_COLOR } from "./site";

export const alt =
  "White eagle in a glowing cobalt signal, with the statement Rise above the noise, on a dark navy background";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SIGNAL_SIZE = 440;

// The page's orbs, in the same hues as app/globals.css: an electric halo behind
// the eagle, violet above it, teal and rose in the lower corners.
const ORBS = [
  "radial-gradient(circle at 76% 50%, rgba(64,128,255,0.72), rgba(64,128,255,0.32) 26%, rgba(47,100,199,0.1) 46%, rgba(47,100,199,0) 62%)",
  "radial-gradient(circle at 100% 0%, rgba(124,58,255,0.8), rgba(124,58,255,0.3) 24%, rgba(124,58,255,0) 50%)",
  "radial-gradient(circle at 0% 100%, rgba(16,196,180,0.6), rgba(16,196,180,0.2) 22%, rgba(16,196,180,0) 44%)",
  "radial-gradient(circle at 100% 100%, rgba(255,56,140,0.5), rgba(255,56,140,0.16) 20%, rgba(255,56,140,0) 40%)",
  "radial-gradient(circle at 18% 0%, rgba(47,100,199,0.6), rgba(47,100,199,0.2) 24%, rgba(47,100,199,0) 48%)",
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
                background: "rgba(169,198,255,0.4)",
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
