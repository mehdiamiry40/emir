import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { HEADLINE, SITE_NAME, THEME_COLOR, WASH_COLOR } from "./site";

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
  // The wordmark is Inter, as it is in the header and the favicon. The headline
  // is the display face. The card renderer reads .ttf and .woff, not .woff2.
  const [wordmarkFont, displayFont] = await Promise.all([
    readFile(join(process.cwd(), "assets/inter-700.ttf")),
    readFile(join(process.cwd(), "assets/fonts/funnel-display-latin-500-normal.woff")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: THEME_COLOR,
          color: WASH_COLOR,
          fontFamily: "Funnel Display",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 64,
            left: MARGIN,
            display: "flex",
            fontFamily: "Inter",
            fontSize: 44,
            fontWeight: 700,
            letterSpacing: 1.76,
          }}
        >
          {SITE_NAME}
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 72,
            left: MARGIN,
            display: "flex",
            flexDirection: "column",
            fontSize: 104,
            fontWeight: 500,
            letterSpacing: -3.12,
            lineHeight: 1.1,
          }}
        >
          {LINES.map((line) => (
            <div key={line} style={{ display: "flex" }}>
              {line}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Inter",
          data: wordmarkFont,
          weight: 700,
          style: "normal",
        },
        {
          name: "Funnel Display",
          data: displayFont,
          weight: 500,
          style: "normal",
        },
      ],
    },
  );
}
