import Link from "next/link";
import { ABOUT, BUSINESS, FAQ, WHO, pageMetadata, pageUrl } from "../content";
import ContentPage from "../content-page";
import { ProcessSection, ServicesGrid } from "../sections";

export const metadata = pageMetadata(ABOUT);

// The page, and the business it is about: the same block the homepage carries.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: ABOUT.linkLabel,
  url: pageUrl(ABOUT.path),
  mainEntity: BUSINESS,
};

export default function AboutPage() {
  return (
    <ContentPage
      path={ABOUT.path}
      title={ABOUT.name}
      line={WHO}
      structuredData={[STRUCTURED_DATA]}
    >
      <section className="services band" aria-labelledby="services-title">
        <h2 className="sectionTitle hasLead" id="services-title">
          Services
        </h2>
        <p className="sectionLead">
          There are three services. Each has a page that describes what the work involves.
        </p>
        <ServicesGrid />
      </section>

      <ProcessSection />

      <section className="questions band" aria-labelledby="questions-title">
        <div className="split">
          <h2 className="sectionTitle" id="questions-title">
            Questions
          </h2>
          <p className="splitBody">
            Answers about the services, how the work runs and how to get in touch are in the{" "}
            <Link href={FAQ.path}>FAQ</Link>.
          </p>
        </div>
      </section>
    </ContentPage>
  );
}
