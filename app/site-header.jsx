import Link from "next/link";
import { SITE_NAME } from "./site";

/**
 * The glass bar every public page shares: wordmark left, text links right.
 * `stacked` is for a bar with more links than a phone is wide: on a narrow
 * screen the wordmark takes a row of its own above them.
 *
 * @param {{ children?: import("react").ReactNode, stacked?: boolean }} props
 */
export default function SiteHeader({ children, stacked = false }) {
  return (
    <>
      {/* Content scrolling up past the floating bar fades out at the screen edge. */}
      <div className="scrollEdge" aria-hidden="true" />
      <header className={stacked ? "siteHeader siteHeaderStacked" : "siteHeader"}>
        <Link className="wordmark" href="/">
          {SITE_NAME}
        </Link>
        {children ? (
          <nav className="siteNav" aria-label="Site">
            {children}
          </nav>
        ) : null}
      </header>
    </>
  );
}
