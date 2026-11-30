import { Analytics } from "@vercel/analytics/react";
import Chevron from "./chevron";
import Eagle from "./eagle";
import HomeCta from "./home-cta";
import { MegaphoneIcon, SearchIcon, WebIcon } from "./service-icons";
import SignalField from "./signal-field";
import { CONTACT, SITE_NAME, SOCIAL_DESCRIPTION } from "./site";
import SiteHeader from "./site-header";

const QUOTE_TEXT = "Rise above the noise.";

// What each service is, and nothing more: no results, clients, tools or prices.
const SERVICES = [
  {
    key: "web",
    name: "Web design and development",
    blurb: "Planning, designing and building websites.",
    Icon: WebIcon,
  },
  {
    key: "seo",
    name: "SEO",
    blurb:
      "Search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it.",
    Icon: SearchIcon,
  },
  {
    key: "ads",
    name: "Advertising",
    blurb: "Planning, setting up and managing ad campaigns.",
    Icon: MegaphoneIcon,
  },
];

// The order the work happens in. Each line says what the step is, never what it
// achieves: no timelines, client stories or results.
const STEPS = [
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

export const metadata = {
  title: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_NAME,
    description: SOCIAL_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SOCIAL_DESCRIPTION,
  },
};

export default function Home() {
  return (
    <>
      <div className="page pageHome">
        <SiteHeader stacked>
          <a className="navLink" href="#services">
            Services
          </a>
          <a className="navLink" href="#how-i-work">
            How I work
          </a>
          <a className="navLink" href="#contact">
            Contact
          </a>
          <HomeCta className="signinCta navLink navAction" />
        </SiteHeader>

        <main className="home">
          <section className="hero" aria-labelledby="hero-title">
            <div className="signalStage heroEmblem">
              <SignalField />
              <Eagle />
            </div>
            <h1
              className="heroQuote"
              data-text={QUOTE_TEXT}
              id="hero-title"
              aria-label={QUOTE_TEXT}
            >
              {QUOTE_TEXT}
            </h1>
            <p className="heroLine">Web, SEO and advertising consultant.</p>
            <a className="cta" href="#contact">
              Get in touch
              <Chevron />
            </a>
          </section>

          <section
            className="services band"
            id="services"
            aria-labelledby="services-title"
          >
            <h2 className="sectionTitle" id="services-title">
              Services
            </h2>
            <ul className="servicesGrid" role="list">
              {SERVICES.map(({ key, name, blurb, Icon }) => (
                <li className={`service service-${key}`} key={key}>
                  <span className="serviceIcon">
                    <Icon />
                  </span>
                  <h3 className="serviceName">{name}</h3>
                  <p className="serviceBlurb">{blurb}</p>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="process band"
            id="how-i-work"
            aria-labelledby="process-title"
          >
            <h2 className="sectionTitle" id="process-title">
              How I work
            </h2>
            <ol className="processStrip" role="list">
              {STEPS.map((step, index) => (
                <li className="step" key={step.name}>
                  <span className="stepIndex" aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3 className="stepName">{step.name}</h3>
                  <p className="stepBlurb">{step.blurb}</p>
                </li>
              ))}
            </ol>
          </section>

          <section
            className="contact band"
            id="contact"
            aria-labelledby="contact-title"
          >
            <div className="contactPanel">
              <h2 className="sectionTitle contactTitle" id="contact-title">
                Get in touch about web, SEO or advertising work.
              </h2>
              {CONTACT.href ? (
                <a className="cta" href={CONTACT.href}>
                  {CONTACT.label || "Get in touch"}
                  <Chevron />
                </a>
              ) : (
                <p className="contactPlaceholder" data-placeholder="contact">
                  Placeholder: contact method to be added.
                </p>
              )}
            </div>
          </section>
        </main>

        <footer className="siteFooter">
          <span>emir.com.au</span>
        </footer>
      </div>
      <Analytics />
    </>
  );
}
