import { CONTACT, LOCATION, LOCATION_LINE, SITE_NAME, SITE_URL } from "./site";

/*
 * The words the public pages share: the three services, the three steps, the
 * pages themselves and the questions on the FAQ.
 *
 * Everything here describes what the work is. Nothing here says what it
 * achieved, who it was for, what it costs or how long it takes: there are no
 * figures, names, quotes or promises to keep in step with anything.
 */

// Whose site this is, in one sentence. The About page and the service pages
// open their local line with it.
export const WHO = `${SITE_NAME} is a web, SEO and advertising consultant based in ${LOCATION.locality}, ${LOCATION.region}.`;

/**
 * @typedef {{ name: string, blurb: string }} Point
 * @typedef {{
 *   key: "web" | "seo" | "ads",
 *   name: string,
 *   blurb: string,
 *   path: string,
 *   linkLabel: string,
 *   title: string,
 *   description: string,
 *   involvesLead: string,
 *   points: Point[],
 *   localTitle: string,
 *   localLine: string,
 * }} Service
 */

// What each service is, and nothing more: no results, clients, tools or prices.
// `name` and `blurb` are the homepage's card; the rest is the service's own page.
/** @type {Service[]} */
export const SERVICES = [
  {
    key: "web",
    name: "Web design and development",
    blurb: "Planning, designing and building websites.",
    path: "/web-design-development",
    linkLabel: "More about web design and development",
    title: `Web Design and Development Brisbane | ${SITE_NAME}`,
    description: `Web design and development from ${SITE_NAME}, a web, SEO and advertising consultant based in Brisbane, QLD: planning, designing and building websites.`,
    involvesLead:
      "Web design and development is the work of planning, designing and building a website. These are the parts of that work.",
    points: [
      {
        name: "Planning",
        blurb: "Working out which pages the site needs and how they fit together.",
      },
      {
        name: "Design",
        blurb: "Designing the layout and look of the pages.",
      },
      {
        name: "Build",
        blurb: "Building the site from the design.",
      },
      {
        name: "Checks before launch",
        blurb: "Checking the site on desktop and mobile screens before it goes live.",
      },
    ],
    localTitle: "Web design and development in Brisbane",
    localLine: `${WHO} Web design and development is one of the three services, alongside SEO and advertising.`,
  },
  {
    key: "seo",
    name: "SEO",
    blurb:
      "Search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it.",
    path: "/seo",
    linkLabel: "More about SEO",
    title: `SEO Consultant Brisbane | ${SITE_NAME}`,
    description: `Search engine optimisation from ${SITE_NAME}, a web, SEO and advertising consultant based in Brisbane, QLD: working on a site’s content and technical setup.`,
    involvesLead:
      "SEO is short for search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it. These are the parts of that work.",
    points: [
      {
        name: "Review",
        blurb: "Looking at the site’s current content and technical setup.",
      },
      {
        name: "Page planning",
        blurb: "Planning pages around what people search for.",
      },
      {
        name: "Content",
        blurb: "Working on page titles, headings and the content of each page.",
      },
      {
        name: "Technical setup",
        blurb: "Working on the technical side, such as sitemaps and page metadata.",
      },
    ],
    localTitle: "An SEO consultant in Brisbane",
    localLine: `${WHO} SEO is one of the three services, alongside web design and development and advertising.`,
  },
  {
    key: "ads",
    name: "Advertising",
    blurb: "Planning, setting up and managing ad campaigns.",
    path: "/advertising",
    linkLabel: "More about advertising",
    title: `Advertising Consultant Brisbane | ${SITE_NAME}`,
    description: `Advertising from ${SITE_NAME}, a web, SEO and advertising consultant based in Brisbane, QLD: planning, setting up and managing ad campaigns.`,
    involvesLead:
      "Advertising is the work of planning, setting up and managing ad campaigns. These are the parts of that work.",
    points: [
      {
        name: "Planning",
        blurb: "Working out what a campaign is for and who it needs to reach.",
      },
      {
        name: "Setting up",
        blurb: "Setting up the campaigns and the ads that run in them.",
      },
      {
        name: "Managing",
        blurb: "Looking after the campaigns while they run.",
      },
      {
        name: "Adjusting",
        blurb: "Reviewing the campaigns and making adjustments.",
      },
    ],
    localTitle: "An advertising consultant in Brisbane",
    localLine: `${WHO} Advertising is one of the three services, alongside web design and development and SEO.`,
  },
];

/** @param {Service["key"]} key */
export function serviceByKey(key) {
  const service = SERVICES.find((candidate) => candidate.key === key);
  if (!service) throw new Error(`No service is keyed "${key}".`);
  return service;
}

// The order the work happens in. Each line says what the step is, never what it
// achieves: no timelines, client stories or results.
export const STEPS = [
  {
    name: "Discover",
    blurb: "Learning what the site or campaign is for and who it needs to reach.",
  },
  {
    name: "Design and build",
    blurb: "Planning the work, then designing, building or setting it up.",
  },
  {
    name: "Launch and refine",
    blurb: "Putting it live, then reviewing it and making adjustments.",
  },
];

export const ABOUT = {
  path: "/about",
  name: "About",
  title: `About ${SITE_NAME} | Web, SEO and Advertising Consultant in Brisbane`,
  description: `${WHO} Services: web design and development, search engine optimisation and advertising.`,
  blurb: `Who ${SITE_NAME} is, the three services and how the work runs.`,
  linkLabel: `About ${SITE_NAME}`,
};

export const FAQ = {
  path: "/faq",
  name: "FAQ",
  heading: "Frequently asked questions",
  title: `FAQ | ${SITE_NAME}, Web, SEO and Advertising Consultant Brisbane`,
  description: `Answers about ${SITE_NAME}’s web design and development, SEO and advertising work, how the work runs, and how to get in touch.`,
  blurb: "Answers about the services, how the work runs and how to get in touch.",
  linkLabel: "Read the FAQ",
};

// Every page the footer links, in order: the three services, then About and FAQ.
// The sitemap lists the same pages.
export const PAGES = [
  ...SERVICES.map(({ path, name }) => ({ path, name })),
  { path: ABOUT.path, name: ABOUT.name },
  { path: FAQ.path, name: FAQ.name },
];

const [WEB, SEO, ADS] = SERVICES;
const EMAIL = CONTACT.href?.startsWith("mailto:") ? CONTACT.href.slice("mailto:".length) : null;

/**
 * An answer is a run of parts: plain words, or words that link somewhere. The
 * page renders the parts; the structured data joins their text. Both read this
 * list, so neither can say something the other does not.
 *
 * @typedef {string | { text: string, href: string }} AnswerPart
 * @typedef {{ question: string, answer: AnswerPart[] }} Question
 */

/** @type {Question[]} */
export const QUESTIONS = [
  {
    question: "What services do you offer?",
    answer: [
      `${SITE_NAME} offers three services: `,
      { text: "web design and development", href: WEB.path },
      ", ",
      { text: "SEO", href: SEO.path },
      " and ",
      { text: "advertising", href: ADS.path },
      ".",
    ],
  },
  {
    question: "Where are you based?",
    answer: [`${SITE_NAME} is ${LOCATION_LINE.charAt(0).toLowerCase()}${LOCATION_LINE.slice(1)}.`],
  },
  {
    question: "How do you work?",
    answer: [
      `The work runs in three steps. ${STEPS.map(
        ({ name, blurb }) => `${name}: ${blurb.charAt(0).toLowerCase()}${blurb.slice(1)}`,
      ).join(" ")}`,
    ],
  },
  {
    question: "Do you work on websites, search and ads together?",
    answer: [
      `Yes. ${SITE_NAME} offers all three services: web design and development, SEO and advertising.`,
    ],
  },
  {
    question: "What does web design and development involve?",
    answer: [
      `${WEB.blurb} That covers working out which pages the site needs, designing their layout and look, building the site and checking it on desktop and mobile screens before it goes live.`,
    ],
  },
  {
    question: "What is SEO?",
    answer: [
      `SEO is ${SEO.blurb.charAt(0).toLowerCase()}${SEO.blurb.slice(1)}`,
    ],
  },
  {
    question: "What does advertising involve?",
    answer: [
      `${ADS.blurb} That covers working out what a campaign is for and who it needs to reach, setting it up, and looking after it while it runs.`,
    ],
  },
  // Only asked while there is a contact method to answer with.
  ...(EMAIL && CONTACT.href
    ? [
        {
          question: "How can I get in touch?",
          answer: ["By email, at ", { text: EMAIL, href: CONTACT.href }, "."],
        },
      ]
    : []),
];

/** The words of an answer, without its links. @param {AnswerPart[]} answer */
export function answerText(answer) {
  return answer.map((part) => (typeof part === "string" ? part : part.text)).join("");
}

/* ---------- Structured data ---------- */

// The business, as the homepage's structured data has always given it: the
// site's name and URL, the public email address, and the city, state and
// country. It repeats what the pages say and adds nothing: no street address,
// phone number, hours or prices.
export const BUSINESS = {
  "@type": "ProfessionalService",
  name: SITE_NAME,
  url: SITE_URL,
  ...(EMAIL ? { email: EMAIL } : {}),
  address: {
    "@type": "PostalAddress",
    addressLocality: LOCATION.locality,
    addressRegion: LOCATION.region,
    addressCountry: LOCATION.country,
  },
};

/** A page's full address. @param {string} path */
export function pageUrl(path) {
  return `${SITE_URL}${path}`;
}

/** Home, then the page. @param {{ name: string, path: string }} page */
export function breadcrumbData({ name, path }) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name, item: pageUrl(path) },
    ],
  };
}

/** @param {Service} service */
export function serviceData({ name, blurb, path }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    serviceType: name,
    description: blurb,
    url: pageUrl(path),
    provider: BUSINESS,
  };
}

/**
 * The tags every content page sets: its own title and description, and itself
 * as the canonical address.
 *
 * @param {{ title: string, description: string, path: string }} page
 */
export function pageMetadata({ title, description, path }) {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
