/**
 * One block of structured data. It is data, not code: the browser never runs
 * it, so the Content-Security-Policy needs no hash for it. "<" is escaped so
 * nothing in it can close the element.
 *
 * @param {{ data: Record<string, unknown> }} props
 */
export default function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
