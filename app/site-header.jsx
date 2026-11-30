import Link from "next/link";
import { SITE_NAME } from "./site";

const WORDMARK_PIXELS = [
  [4, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [1, 3],
  [2, 3],
  [4, 3],
  [6, 3],
  [7, 3],
  [2, 4],
  [3, 4],
  [4, 4],
  [5, 4],
  [6, 4],
  [3, 5],
  [5, 5],
];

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
          <span className="wordmarkMark" aria-hidden="true">
            {WORDMARK_PIXELS.map(([column, row], index) => (
              <i
                key={`${column}-${row}-${index}`}
                style={{ gridColumn: column, gridRow: row }}
              />
            ))}
          </span>
          <span>{SITE_NAME}</span>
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
