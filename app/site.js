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

// The two colours everything outside the stylesheet needs. They match --ocean
// and --wash in app/globals.css; a test checks that they do.
//
// The deep blue of the header, the hero, the contact band and the footer.
export const OCEAN_COLOR = "#263fa9";
// The page, and the type that sits on the blue.
export const WASH_COLOR = "#fefefe";

// The browser chrome, the manifest and the social card all read this, so they
// change together.
export const THEME_COLOR = OCEAN_COLOR;

// The public contact method: the email address Emir gave for enquiries. The
// contact panel links `href` with `label` as its text, and the structured data
// carries the same address. Were `href` ever null again, the panel would show
// a labelled placeholder instead of a made-up method.
/** @type {{ href: string | null, label: string | null }} */
export const CONTACT = {
  href: "mailto:mehdi@emir.com.au",
  label: "mehdi@emir.com.au",
};

// Where Emir is based: a city and a state, and nothing closer than that. There
// is no street address, postcode or phone number here, and none is to be added.
export const LOCATION = {
  locality: "Brisbane",
  region: "QLD",
  country: "AU",
};
// The same place in words: the line the hero and the footer both show.
export const LOCATION_LINE = "Based in Brisbane, QLD";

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
