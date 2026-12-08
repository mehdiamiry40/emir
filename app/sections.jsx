import Link from "next/link";
import { SERVICES, STEPS } from "./content";
import { MegaphoneIcon, SearchIcon, WebIcon } from "./service-icons";

const ICONS = {
  web: WebIcon,
  seo: SearchIcon,
  ads: MegaphoneIcon,
};

/**
 * The three service cards: an icon, the service's name, its one line and a
 * link to its own page. The homepage and the About page both show them.
 */
export function ServicesGrid() {
  return (
    <ul className="servicesGrid" role="list">
      {SERVICES.map(({ key, name, blurb, path, linkLabel }) => {
        const Icon = ICONS[key];
        return (
          <li className={`service service-${key}`} key={key}>
            <span className="serviceIcon">
              <Icon />
            </span>
            <h3 className="serviceName">{name}</h3>
            <p className="serviceBlurb">{blurb}</p>
            <Link className="serviceLink" href={path}>
              {linkLabel}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** "How I work": the three steps, in order, in the soft well. */
export function ProcessSection() {
  return (
    <section className="process band" id="how-i-work" aria-labelledby="process-title">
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
  );
}

/**
 * A row of short items under hairlines: a name, a line and, where the item is
 * another page, a link to it.
 *
 * @param {{
 *   items: { name: string, blurb: string, href?: string, linkLabel?: string }[],
 * }} props
 */
export function Points({ items }) {
  return (
    <ul className="points" role="list">
      {items.map(({ name, blurb, href, linkLabel }) => (
        <li className="point" key={name}>
          <h3 className="pointName">{name}</h3>
          <p className="pointBlurb">{blurb}</p>
          {href ? (
            <Link className="serviceLink" href={href}>
              {linkLabel}
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
