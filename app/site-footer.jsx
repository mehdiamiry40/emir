import Link from "next/link";
import { PAGES } from "./content";
import { LOCATION_LINE } from "./site";

/**
 * The footer every public page shares: a row of links to the other pages, then
 * the domain and where Emir is based.
 *
 * @param {{ current?: string }} props `current` is the path of the page the
 *   footer is on, so its own link can say so.
 */
export default function SiteFooter({ current }) {
  return (
    <footer className="siteFooter">
      <nav className="footerNav" aria-label="Footer">
        {PAGES.map(({ path, name }) => (
          <Link
            className="footerLink"
            href={path}
            key={path}
            aria-current={path === current ? "page" : undefined}
          >
            {name}
          </Link>
        ))}
      </nav>
      <span>emir.com.au</span>
      <span>{LOCATION_LINE}</span>
    </footer>
  );
}
