import { Analytics } from "@vercel/analytics/react";
import Chevron from "./chevron";
import ContactBand from "./contact-band";
import { BUSINESS } from "./content";
import HomeCta from "./home-cta";
import JsonLd from "./json-ld";
import { ProcessSection, ServicesGrid } from "./sections";
import { DESCRIPTION, HEADLINE, LOCATION_LINE, SITE_NAME } from "./site";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";

// Structured data for search engines: the business, as app/content.js holds
// it. It repeats what the page says and adds nothing: no street address, phone
// number, hours or prices.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  ...BUSINESS,
};

export const metadata = {
  title: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_NAME,
    description: DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DESCRIPTION,
  },
};

export default function Home() {
  return (
    <>
      <div className="page pageHome">
        <SiteHeader>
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
            <h1
              className="heroTitle"
              data-text={HEADLINE}
              id="hero-title"
              aria-label={HEADLINE}
            >
              {HEADLINE}
            </h1>
            <p className="heroLine">Web, SEO and advertising consultant.</p>
            <p className="heroLocation">{LOCATION_LINE}</p>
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
            <ServicesGrid />
          </section>

          <ProcessSection />

          <ContactBand />
        </main>

        <SiteFooter />
      </div>
      <JsonLd data={STRUCTURED_DATA} />
      <Analytics />
    </>
  );
}
