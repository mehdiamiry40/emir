import "./globals.css";
import localFont from "next/font/local";
import { DESCRIPTION, SITE_NAME, SITE_URL, THEME_COLOR } from "./site";

// The three families are served from this site (assets/fonts), never from a
// font CDN. Each one hands its name to the stylesheet through a property.

// Headings.
const display = localFont({
  src: [
    { path: "../assets/fonts/funnel-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/funnel-display-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Helvetica", "Arial", "sans-serif"],
});

// Body, buttons and nav. The 700 is the wordmark.
const text = localFont({
  src: [
    { path: "../assets/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-text",
  display: "swap",
  fallback: ["Helvetica", "Arial", "sans-serif"],
});

// Captions and labels. Small and below the fold, so it is not preloaded.
const code = localFont({
  src: [
    { path: "../assets/fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-code",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "Menlo", "Consolas", "monospace"],
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  description: DESCRIPTION,
  icons: {
    icon: "/favicon.svg",
    apple: "/apple-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    // The page runs under the status bar and its header is the deep blue, so
    // the status bar's text is white.
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: THEME_COLOR,
  viewportFit: "cover",
};

/** @param {{ children: import("react").ReactNode }} props */
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${code.variable}`}>
      <body>{children}</body>
    </html>
  );
}
