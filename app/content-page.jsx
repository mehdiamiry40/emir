import { Analytics } from "@vercel/analytics/react";
import Link from "next/link";
import Chevron from "./chevron";
import ContactBand from "./contact-band";
import { ABOUT, FAQ } from "./content";
import HomeCta from "./home-cta";
import JsonLd from "./json-ld";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";

/**
 * The frame of every public page but the homepage: the shared header, an ocean
 * hero with the page's one h1, the page's own sections, then the contact band
 * and the footer the homepage ends on.
 *
 * @param {{
 *   path: string,
 *   eyebrow?: string,
 *   title: string,
 *   line: string,
 *   structuredData: Record<string, unknown>[],
 *   children: import("react").ReactNode,
 * }} props
 */
export default function ContentPage({ path, eyebrow, title, line, structuredData, children }) {
  return (
    <>
      {/* .pageHome is what puts the hero on the header's ocean. .pageContent
          marks the bar with one more link than the homepage's. */}
      <div className="page pageHome pageContent">
        <SiteHeader>
          <Link className="navLink" href="/#services">
            Services
          </Link>
          {[ABOUT, FAQ].map((page) => (
            <Link
              className="navLink"
              href={page.path}
              key={page.path}
              aria-current={page.path === path ? "page" : undefined}
            >
              {page.name}
            </Link>
          ))}
          <a className="navLink" href="#contact">
            Contact
          </a>
          <HomeCta className="signinCta navLink navAction" />
        </SiteHeader>

        <main className="home">
          <section className="hero" aria-labelledby="hero-title">
            {eyebrow ? <p className="heroEyebrow">{eyebrow}</p> : null}
            <h1 className="heroTitle" id="hero-title">
              {title}
            </h1>
            <p className="heroLine">{line}</p>
            <a className="cta" href="#contact">
              Get in touch
              <Chevron />
            </a>
          </section>

          {children}

          <ContactBand />
        </main>

        <SiteFooter current={path} />
      </div>
      {structuredData.map((data) => (
        <JsonLd data={data} key={String(data["@type"])} />
      ))}
      <Analytics />
    </>
  );
}
