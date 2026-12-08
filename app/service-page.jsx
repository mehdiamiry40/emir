import {
  ABOUT,
  FAQ,
  SERVICES,
  breadcrumbData,
  pageMetadata,
  serviceByKey,
  serviceData,
} from "./content";
import ContentPage from "./content-page";
import { Points, ProcessSection } from "./sections";

/** The tags of a service's page. @param {import("./content").Service["key"]} key */
export function serviceMetadata(key) {
  return pageMetadata(serviceByKey(key));
}

/**
 * A service's own page. The three share this one template: what the work
 * involves, how it runs, where Emir is based, and the other pages.
 *
 * @param {{ serviceKey: import("./content").Service["key"] }} props
 */
export default function ServicePage({ serviceKey }) {
  const service = serviceByKey(serviceKey);
  const related = [
    ...SERVICES.filter((other) => other.key !== service.key).map((other) => ({
      name: other.name,
      blurb: other.blurb,
      href: other.path,
      linkLabel: other.linkLabel,
    })),
    { name: ABOUT.name, blurb: ABOUT.blurb, href: ABOUT.path, linkLabel: ABOUT.linkLabel },
    { name: FAQ.name, blurb: FAQ.blurb, href: FAQ.path, linkLabel: FAQ.linkLabel },
  ];

  return (
    <ContentPage
      path={service.path}
      eyebrow="Services"
      title={service.name}
      line={service.blurb}
      structuredData={[serviceData(service), breadcrumbData(service)]}
    >
      <section className="involves band" aria-labelledby="involves-title">
        <h2 className="sectionTitle hasLead" id="involves-title">
          What the work involves
        </h2>
        <p className="sectionLead">{service.involvesLead}</p>
        <Points items={service.points} />
      </section>

      <ProcessSection />

      <section className="local band" aria-labelledby="local-title">
        <div className="split">
          <h2 className="sectionTitle" id="local-title">
            {service.localTitle}
          </h2>
          <p className="splitBody">{service.localLine}</p>
        </div>
      </section>

      <section className="related band" aria-labelledby="related-title">
        <h2 className="sectionTitle" id="related-title">
          Related pages
        </h2>
        <Points items={related} />
      </section>
    </ContentPage>
  );
}
