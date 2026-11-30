import { Analytics } from "@vercel/analytics/react";
import Chevron from "./chevron";
import Eagle from "./eagle";
import HomeCta from "./home-cta";
import SignalField from "./signal-field";
import { CONTACT, SITE_NAME, SOCIAL_DESCRIPTION } from "./site";
import SiteHeader from "./site-header";

const QUOTE_TEXT = "Rise above the noise.";

// What each service is, and nothing more: no results, clients, tools or prices.
const SERVICES = [
  {
    name: "Web design and development",
    blurb: "Planning, designing and building websites.",
  },
  {
    name: "SEO",
    blurb:
      "Search engine optimisation: working on a site’s content and technical setup so search engines can find and understand it.",
  },
  {
    name: "Advertising",
    blurb: "Planning, setting up and managing ad campaigns.",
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
      <div className="page">
        <SiteHeader>
          <a className="navLink" href="#services">
            Services
          </a>
          <a className="navLink" href="#contact">
            Contact
          </a>
          <HomeCta className="signinCta navLink" />
        </SiteHeader>

        <main className="home">
          <section className="signalStage" aria-label="Eagle signal">
            <SignalField />
            <Eagle />
          </section>

          <section className="hero" aria-labelledby="hero-title">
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
            className="services"
            id="services"
            aria-labelledby="services-title"
          >
            <h2 className="sectionTitle" id="services-title">
              Services
            </h2>
            <ul className="servicesGroup" role="list">
              {SERVICES.map((service) => (
                <li className="service" key={service.name}>
                  <h3 className="serviceName">{service.name}</h3>
                  <p className="serviceBlurb">{service.blurb}</p>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="contact"
            id="contact"
            aria-labelledby="contact-title"
          >
            <div className="contactPanel">
              <h2 className="sectionTitle" id="contact-title">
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
