/*
 * The three service icons. Drawn for this site on a 48-unit grid: one stroke
 * weight, round caps and joins, no fills. They are decoration beside a heading
 * that already names the service, so each is hidden from assistive technology.
 */

/** @param {{ children: import("react").ReactNode }} props */
function Icon({ children }) {
  return (
    <svg
      className="serviceGlyph"
      viewBox="0 0 48 48"
      width="48"
      height="48"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A browser window holding a page layout. */
export function WebIcon() {
  return (
    <Icon>
      <rect x="5" y="8" width="38" height="32" rx="7" />
      <path d="M5 17.5h38" />
      <path d="M11.5 12.75h.01M16.5 12.75h.01" />
      <rect x="11" y="23.5" width="11.5" height="10.5" rx="2.5" />
      <path d="M28.5 24.5H37M28.5 29H37M28.5 33.5h5" />
    </Icon>
  );
}

/** A magnifying glass over a rising chart. */
export function SearchIcon() {
  return (
    <Icon>
      <circle cx="21" cy="21" r="14.5" />
      <path d="M31.5 31.5 42.5 42.5" />
      <path d="M14.5 26.5v-3.5M21 26.5v-8M27.5 26.5V14.5" />
    </Icon>
  );
}

/** A megaphone and the sound leaving it. */
export function MegaphoneIcon() {
  return (
    <Icon>
      <path d="M6 20.5v7a2.5 2.5 0 0 0 2.5 2.5H14l13.5 8.5v-29L14 18H8.5A2.5 2.5 0 0 0 6 20.5Z" />
      <path d="M14 18v12" />
      <path d="m15 30 1.9 8.4a2.5 2.5 0 0 0 2.4 2h1.2a2.5 2.5 0 0 0 2.4-3.2l-1-3.7" />
      <path d="M33.5 19.5a6.5 6.5 0 0 1 0 9M37.5 14.5a13.5 13.5 0 0 1 0 19" />
    </Icon>
  );
}
