import Chevron from "./chevron";
import { CONTACT } from "./site";

/**
 * The closing band of every public page: one line and the one contact method,
 * the email link from app/site.js. Were that ever unset, the band shows a
 * labelled placeholder instead of a made-up method.
 */
export default function ContactBand() {
  return (
    <section className="contact band" id="contact" aria-labelledby="contact-title">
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
  );
}
