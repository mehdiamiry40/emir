export const SITE_NAME = "EMIR";
export const SITE_URL = "https://www.emir.com.au";
// The homepage headline. The social card sets the same words.
export const HEADLINE = "Websites, search and ads that bring customers";
// One description for the meta tag, the manifest and the social tags: whose site
// this is and the three services on it, and nothing more.
export const DESCRIPTION =
  "EMIR — web, SEO and advertising consultant. Web design and development, search engine optimisation and advertising.";
export const SIGNIN_PATH = "/signin";
export const ADMIN_PATH = "/admin";

// The palette: one navy and one orange, each with its darker step. They are the
// same four colours as the 1800cashforcars site (its --color-navy,
// --color-navy-800, --color-brand and --color-logo); only the colours are
// shared. They match --navy, --navy-deep, --orange and --orange-deep in
// app/globals.css.
export const BRAND_NAVY = "#1e25a4";
export const BRAND_NAVY_DEEP = "#171d84";
export const BRAND_COLOR = "#e16633";
// White type on BRAND_COLOR misses WCAG AA; on this darker step it passes.
export const BRAND_COLOR_DEEP = "#c14a22";

// The plain field every page sits on: the darker navy, flat, from the top of
// the page to the bottom. The browser chrome, the manifest and the social card
// all read this, so they change together. It matches --field in app/globals.css.
export const THEME_COLOR = BRAND_NAVY_DEEP;
// Type is white. It matches --ink in app/globals.css.
export const INK_COLOR = "#ffffff";

// TODO(contact): the site has no public contact method yet, and none is invented
// here. Set `href` to the real target (a mailto:, tel: or https: link) and `label`
// to its link text. While `href` is null the homepage shows a labelled placeholder.
/** @type {{ href: string | null, label: string | null }} */
export const CONTACT = { href: null, label: null };

export const MANIFEST_ICONS = [
  {
    src: "/favicon.svg",
    sizes: "any",
    type: "image/svg+xml",
  },
  {
    src: "/apple-icon.png",
    sizes: "180x180",
    type: "image/png",
  },
  {
    src: "/icon-512.png",
    sizes: "512x512",
    type: "image/png",
  },
  {
    src: "/icon-512-maskable.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "maskable",
  },
];
