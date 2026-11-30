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
 *
 * @param {{ children?: import("react").ReactNode }} props
 */
export default function SiteHeader({ children }) {
  return (
    <header className="siteHeader">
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
  );
}
