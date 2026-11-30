import Link from "next/link";
import { SITE_NAME } from "./site";

/**
 * The header every public page shares: a row on the deep blue, wordmark left,
 * links right. On the homepage the hero follows on the same blue, so the two
 * read as one field.
 *
 * @param {{ children?: import("react").ReactNode }} props
 */
export default function SiteHeader({ children }) {
  return (
    <header className="siteHeader">
      <Link className="wordmark" href="/">
        {SITE_NAME}
      </Link>
      {children ? (
        <nav className="siteNav" aria-label="Site">
          {children}
        </nav>
      ) : null}
    </header>
  );
}
