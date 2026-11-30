import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_COLOR, HEADLINE, INK_COLOR, SITE_NAME, THEME_COLOR } from "./site";

export const alt = `The EMIR wordmark and the statement ${HEADLINE}, in white on a plain dark blue background`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MARGIN = 72;

// The headline, broken by hand: the card's renderer does not balance lines.
const LINES = ["Websites, search", "and ads that", "bring customers"];
if (LINES.join(" ") !== HEADLINE) {
  throw new Error("The social card's lines no longer spell the homepage headline.");
}

export default async function OpengraphImage() {
  const font = await readFile(join(process.cwd(), "assets/inter-700.ttf"));

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: THEME_COLOR,
          color: INK_COLOR,
          fontFamily: "Inter",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 62,
            left: MARGIN,
            display: "flex",
            fontSize: 40,
            fontWeight: 700,
            letterSpacing: 0.8,
          }}
        >
          {SITE_NAME}
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 66,
            left: MARGIN,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* The one accent: a short rule in the orange. */}
          <div
            style={{
              width: 104,
              height: 10,
              display: "flex",
              marginBottom: 34,
              borderRadius: 5,
              background: BRAND_COLOR,
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 108,
              fontWeight: 700,
              letterSpacing: -5,
              lineHeight: 1,
            }}
          >
            {LINES.map((line) => (
              <div key={line} style={{ display: "flex" }}>
                {line}
              </div>
            ))}
          </div>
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
