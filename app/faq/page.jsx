import Link from "next/link";
import { FAQ, QUESTIONS, answerText, pageMetadata } from "../content";
import ContentPage from "../content-page";

export const metadata = pageMetadata(FAQ);

// The questions and answers on the page, word for word, and no others.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: QUESTIONS.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: answerText(answer),
    },
  })),
};

export default function FaqPage() {
  return (
    <ContentPage
      path={FAQ.path}
      title={FAQ.heading}
      line={FAQ.blurb}
      structuredData={[STRUCTURED_DATA]}
    >
      <section className="faq band" aria-label="Questions and answers">
        <div className="faqList">
          {QUESTIONS.map(({ question, answer }) => (
            <div className="faqItem split" key={question}>
              <h2 className="faqQuestion">{question}</h2>
              <p className="faqAnswer splitBody">
                {answer.map((part) =>
                  typeof part === "string" ? (
                    part
                  ) : part.href.startsWith("/") ? (
                    <Link href={part.href} key={part.href}>
                      {part.text}
                    </Link>
                  ) : (
                    <a href={part.href} key={part.href}>
                      {part.text}
                    </a>
                  ),
                )}
              </p>
            </div>
          ))}
        </div>
      </section>
    </ContentPage>
  );
}
