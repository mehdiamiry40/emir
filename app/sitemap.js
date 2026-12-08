import { PAGES, pageUrl } from "./content";
import { SITE_URL } from "./site";

// The homepage, then every content page the footer links.
export default function sitemap() {
  return [
    {
      url: SITE_URL,
      changeFrequency: "yearly",
      priority: 1,
    },
    ...PAGES.map(({ path }) => ({
      url: pageUrl(path),
      changeFrequency: /** @type {const} */ ("yearly"),
      priority: 0.8,
    })),
  ];
}
