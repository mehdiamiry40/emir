export const SITE_NAME = "EMIR";
export const SITE_URL = "https://www.emir.com.au";
export const DESCRIPTION =
  "EMIR — the personal homepage of a web, SEO and advertising consultant.";
export const SOCIAL_DESCRIPTION = "EMIR — Rise above the noise.";
export const SIGNIN_PATH = "/signin";
export const ADMIN_PATH = "/admin";

// The pale mist the public pages sit on. The browser chrome, the manifest and the
// social card all read this, so they change together.
export const THEME_COLOR = "#eef2f9";
// The social card draws the signal in BRAND_COLOR and its type in INK_COLOR.
// They match --cobalt and --ink in app/globals.css.
export const BRAND_COLOR = "#2f64c7";
export const INK_COLOR = "#0c2250";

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
