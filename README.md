# EMIR

One page. Live at [www.emir.com.au](https://www.emir.com.au).

The personal homepage of a web, SEO and advertising consultant based in
Brisbane, QLD: a one-page Next.js site with a hero, three services, a short
process, a contact panel with an email link, and a password-protected private
page.

## Design

A light page between two deep blue bands. The page is a near-white wash; the
header and the hero share one field of ocean blue, and the closing contact
band and the footer share another. Between them, "Services" sits on the wash
and "How I work" in a soft blue well. The hero is type: the headline
"Websites, search and ads that bring customers", the consultant line, "Based
in Brisbane, QLD" under it, and one call to action. The only brand mark is the
EMIR wordmark, set as type. There is no logo, emblem, picture, or canvas
anywhere on the site. The page scrolls down; it must never scroll sideways.

The look follows `boat.dev`'s system (its colours, type scale, spacing and
square corners) and nothing else of it: no wording, logo, illustration or
font file comes from that site.

### Colour

Light only: there is no dark palette and no theme switch. Every colour is a
custom property at the top of `app/globals.css`:

| Token | Hex | Used for |
| --- | --- | --- |
| `--wash` | `#fefefe` | The page; type and buttons on the ocean |
| `--ink` | `#060606` | Headings and input text on the wash |
| `--ink2` | `#4d4d4d` | Body, blurbs, captions, placeholders |
| `--ocean` | `#263fa9` | Header, hero, contact band, footer; primary buttons; the focus ring; step numbers |
| `--blue-1` | `#f1f3f9` | The well under "How I work"; the fill of an icon's square |
| `--blue-2` | `#e0e3f2` | Quiet type on the ocean; a wash or outline button under the pointer |
| `--blue-3` | `#c2c9e6` | Hairlines and frames |
| `--blue-4` | `#929fd3` | The rule over the footer. Never type: it is 3.4:1 on the ocean |
| `--blue-8` | `#1e3180` | A primary button under the pointer |
| `--blue-9` | `#162358` | A primary button, pressed |
| `--n-3` | `#e0e0e0` | Neutral hairlines |
| `--n-6` | `#767676` | The edge of an input |
| `--error` | `#b42318` | A form error |

- `OCEAN_COLOR` and `WASH_COLOR` in `app/site.js` are the same two colours for
  everything outside the stylesheet. `THEME_COLOR` is the ocean, so the
  browser chrome, the manifest and the social card match the header. A test
  checks that the stylesheet and `site.js` agree and that no other colour is
  written anywhere in the stylesheet.
- White type lives only on the ocean or a darker blue. On the wash and in the
  well, type is `--ink` or `--ink2`. Do not bring back the orange accent or
  the navy field.
- **A control reads its colours from `--btn-*` and `--focus`.** On the wash
  those give the primary button (ocean under wash type) and an ocean focus
  ring. The ocean bands (`.siteHeader`, `.pageHome .hero`, `.contact`,
  `.siteFooter`, `.notesHeader`) are one rule that swaps them, so a button
  inside a band is the wash button and its ring is the wash, without a rule of
  its own. An ocean ring on the ocean would not show.

### Type

Three families, all served from this site (`assets/fonts`, loaded by
`app/layout.jsx` with `next/font/local`). Nothing is fetched from a font CDN,
and the Content-Security-Policy keeps `font-src 'self' data:`.

| Role | Family | Property |
| --- | --- | --- |
| Headings, step numbers | Funnel Display 400 and 500 | `--font-display` |
| Body, buttons, nav, forms | Inter 400 and 500 (700 for the wordmark) | `--font-text` |
| Footer and small labels | IBM Plex Mono 400 and 500 | `--font-code` |

| Style | From 768px | Below 768px |
| --- | --- | --- |
| h1 | 500, 56/64, -0.03em | 34/40 |
| h2 | 400, 40/48, -0.02em | 32/36 |
| h3 | 400, 24/32, -0.02em | the same |
| Body | 18/28 | 16/24 |
| Caption | Plex Mono 14/20 | the same |
| Nav and buttons | Inter 16/24 | the same |

### Shape, layout and motion

- **Squares.** No button, input, card or panel has a radius, a shadow, a blur
  or a gradient. A frame is a one-pixel hairline. `test/visual-smoke.test.mjs`
  walks every element of every public page and fails on any of them.
- A section spans the page and pads itself in to one shared column, at most
  1248px wide, with a margin of 48px (from 1024px), 32px (from 768px) or 16px.
  Sections are padded 96px, 80px or 64px at the same widths.
- The header is a 96px row that scrolls away with the page. Below 480px it
  keeps its one button and drops the three text links; the hero's call to
  action still leads to the contact band.
- A button is 48px tall. Primary: ocean under wash type. Wash (on the ocean):
  wash under ocean type. Outline: an ocean hairline around ocean type.
- Behind the content there is only the wash, the ocean bands, the well, and
  one rule over the footer. The same test captures every public page in full
  with its content hidden and fails on any other colour, or on a band that is
  not flat from edge to edge.
- Nothing moves on its own: the stylesheet has no keyframes. A button's fill
  and an input's edge change colour over 0.12s, and a section link scrolls
  smoothly; `prefers-reduced-motion: reduce` switches both off.
- Text must meet WCAG AA against what is really painted behind it.
  `test/a11y.test.mjs` measures it from screenshots at every scroll position,
  and again with `prefers-contrast: more`. The same file tabs through every
  page and looks for the focus ring around each control, in the screenshot as
  well as in the styles.
- The favicon and the app icons are the wordmark in white on the blue tile it
  was drawn on (`#1e25a4`), from the outlines of `assets/inter-700.ttf`. The
  restyle did not recolour them.
- `/admin` wears the same tokens (an ocean bar over a framed sheet). Only its
  chrome was restyled; the editor, the attachment tray and the passkey dialog
  behave as before.

### Content rules

The public pages say only what is true and already decided: the wordmark, the
headline (`HEADLINE` in `app/site.js`, which the social card repeats), the
consultant line, where he is based, the three services (what each one is), the
three steps of the process (what each step is), the email address, and
`emir.com.au`. The meta, Open Graph and Twitter descriptions are one sentence,
`DESCRIPTION`, which names the consultant and the three services and nothing
else. No results, clients, tools, prices, timelines, or testimonials. Do not
add a street address, postcode, phone number, opening hours, social links, or
`LocalBusiness` structured data. The service icons in `app/service-icons.jsx`
are drawn for this site; do not swap in an icon set or a brand mark.

**The content pages add no facts.** `/web-design-development`, `/seo`,
`/advertising`, `/about` and `/faq` are written from `app/content.js`. They
repeat the homepage's services and steps word for word and describe the work
in general terms: what a service involves, never what it achieved, who it was
for, what it costs or how long it takes. They name no platform or tool. Each
has its own title, description, h1 and canonical address, is listed in
`sitemap.xml`, and is linked from the homepage's service cards and the footer.
The FAQ's structured data is built from the same list as the questions on the
page, so it cannot say something the page does not.
`test/content-pages.test.mjs` writes every title, heading and answer out in
full and fails on a banned word, a numeral, a second contact method or a
picture.

**Contact is one email link.** `CONTACT` in `app/site.js` holds the address
Emir gave for enquiries:

```js
export const CONTACT = {
  href: "mailto:mehdi@emir.com.au",
  label: "mehdi@emir.com.au",
};
```

The contact panel renders it as its call to action, and the hero's "Get in
touch" scrolls to that panel. If `href` were ever set back to `null`, the panel
would show the visible text "Placeholder: contact method to be added." instead
of a made-up method; the tests require the link and forbid the placeholder.

**Location is a city and a state.** `LOCATION` in `app/site.js` is Brisbane,
QLD, AU, and `LOCATION_LINE` is the phrase "Based in Brisbane, QLD", shown
under the consultant line and in the footer beside `emir.com.au`.

**Structured data repeats the page.** The homepage carries one JSON-LD block,
a `ProfessionalService` with the site's name and URL, the email address, and a
`PostalAddress` of `addressLocality`, `addressRegion` and `addressCountry`
only. It is data, not a script the browser runs, so the Content-Security-Policy
needs no hash for it. A test lists every property, so adding one (a
`streetAddress`, a `telephone`) fails `npm test`.
The service pages each carry a `Service` (provided by that same
`ProfessionalService`) and a `BreadcrumbList`, About an `AboutPage`, and the
FAQ a `FAQPage`.

## Commands

```bash
npm run dev     # dev server
npm run build   # production build
npm start       # serve the production build
npm test        # build + smoke/visual/a11y tests (Playwright + axe)
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | no | Username for `/signin`; defaults to `emir`. |
| `ADMIN_PASSWORD` | yes | Password for `/signin` → `/admin`; use a long, random value. |
| `SESSION_SECRET` | no | Dedicated base64-encoded 32-byte key for authenticated session cookies. Generate with `openssl rand -base64 32`. When omitted, sessions use a domain-separated key derived from `NOTES_ENCRYPTION_KEY`. |
| `NOTES_ENCRYPTION_KEY` | yes | Base64-encoded 32-byte key used for AES-256-GCM note encryption and as the migration-safe session-key fallback. Generate once with `openssl rand -base64 32`. |
| `PASSKEY_RP_ID` | production | WebAuthn relying-party domain, without a scheme or port; for this site use `emir.com.au`. |
| `PASSKEY_ORIGINS` | production | Comma-separated HTTPS origins allowed to create and use passkeys. |
| `UPSTASH_REDIS_REST_URL` or `KV_REST_API_URL` | production | Durable Redis endpoint used for private notes, sessions, passkeys, and sign-in rate limiting. |
| `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_TOKEN` | production | Token for the private authentication and notes database. |
| `CRON_SECRET` | production | Bearer secret for the daily Redis keepalive. Generate with `openssl rand -base64 32`. Vercel sends it as `Authorization` on the cron request. Until it is set, the cron is rejected and the database is not kept active. |

Production sign-in, session validation, and note storage fail closed when their
configuration is missing. Copy `.env.example` to `.env.local` for local setup.
Development uses in-memory fallbacks when Redis is not configured; production
never does.

Sessions are authenticated independently of `ADMIN_PASSWORD` and backed by
short-lived Redis records. Signing out revokes the current record immediately.
Sessions created with a passkey remain valid only while that credential is
registered. Setting a dedicated `SESSION_SECRET` lets session keys rotate
independently of encrypted notes; changing whichever key is active signs out
all existing sessions.

Notes are encrypted before they are written to Redis, and normal application
reads reject legacy plaintext records. If a trusted pre-encryption backup still
needs migration, review it offline, independently record its SHA-256 digest, and
run:

```bash
TRUSTED_SHA256='paste-the-reviewed-64-character-hex-digest-here'
node scripts/migrate-legacy-note.mjs /secure/path/legacy-note.json "$TRUSTED_SHA256" > encrypted-note.json.tmp &&
  mv encrypted-note.json.tmp encrypted-note.json
```

The command requires `NOTES_ENCRYPTION_KEY`, verifies the exact input digest,
performs no Redis operations, and emits an authenticated envelope for a
controlled maintenance import. With a trusted maintenance client, store the
parsed JSON object—not a quoted JSON string—at Redis key
`emir:notes:primary` before deploying the strict reader. Then load `/admin` and
confirm the expected note before deleting the trusted backup. Avoid placing
plaintext in logs or shell history. Keep a secure backup of
`NOTES_ENCRYPTION_KEY`: replacing or losing it makes existing notes unreadable.
Never commit the real key to Git.

Notes can carry attachments: up to 10 files of 4 MB each, limited to PDF, PNG,
JPG, WEBP, and GIF. The format is decided by sniffing the file's own magic
bytes, so the browser-supplied content type and file extension are never
trusted; SVG is excluded because it is an active document. Each file is
encrypted with the same AES-256-GCM envelope as the note and stored under its
own Redis key, with the encrypted metadata index at `emir:notes:attachments`.
The metadata index is read, modified, and written back, so every update takes
a lock: an in-process queue serializes requests inside one server instance,
and a Redis lock (`emir:notes:attachments:lock`, held only for the index
write) serializes the instances against each other. Without it, two uploads
landing together would each write their own view of the list and one would be
lost.

Attach a file with the button, by dropping it on the page, or by pasting it.
`/api/notes/attachments/<id>` requires a valid session and serves every file
inline, so pictures and PDFs both preview in place; the response is sandboxed
to an opaque origin by its own content-security policy, so a stored file
cannot run anything or reach the session.
Attachments need Redis for the same reason notes do; without it they report as
unavailable in production.

Passkeys use WebAuthn discoverable credentials with device verification. Sign in
with the password once to add a passkey from `/admin`; subsequent sign-ins can
use the passkey without a username. The private key remains with the device or
its passkey provider. Redis stores only the public credential, transport
metadata, signature counter, and five-minute one-time challenges.

The public pages show no date. **Do not reintroduce one — no clocks, midnight
timers, copyright year, or "current date" logic on the homepage or the social
card.**

## Structure

- `app/page.jsx` — the homepage: hero, services, how I work, contact
- `app/web-design-development/`, `app/seo/`, `app/advertising/` — the three service pages, all rendered by `app/service-page.jsx`
- `app/about/`, `app/faq/` — the About page and the FAQ
- `app/content.js` — the words the public pages share: the services and their pages, the steps, the FAQ's questions, the page titles and descriptions, and the structured data
- `app/content-page.jsx` — the frame of a content page: header, ocean hero, contact band, footer
- `app/sections.jsx`, `app/contact-band.jsx`, `app/site-footer.jsx`, `app/json-ld.jsx` — the parts the homepage and the content pages share
- `app/sitemap.js` — the homepage and every content page
- `app/service-icons.jsx` — the three service icons
- `app/site.js` — name, headline, description, the two shared colours, the `CONTACT` email link and the `LOCATION`
- `app/site-header.jsx` — the ocean header shared by the public pages
- `app/globals.css` — the whole theme: tokens, type, bands, buttons
- `app/opengraph-image.jsx` — the social card: the wordmark and the headline on the ocean
- `assets/fonts/` — the self-hosted fonts and their licences
- `app/signin/` — username/password sign-in (server action, revocable session cookie)
- `app/admin/` — protected private notes editor and attachment tray
- `app/api/notes/attachments/` — session-gated upload, download, and removal
- `lib/session.js`, `lib/rate-limit.js`, `lib/notes.js` — auth + persistence
- `lib/attachments.js` — encrypted attachment storage and format sniffing
- `scripts/migrate-legacy-note.mjs` — reviewed offline legacy-note conversion
- `public/` — the wordmark favicon and app icons
- `test/` — smoke, visual, and axe accessibility tests (run in CI)

## Deployment notes

Vercel deploys `main` to [www.emir.com.au](https://www.emir.com.au). Protect
`main` in GitHub and require the `test` check before merge.

Upstash deletes a free database after 14 days without activity. `vercel.json`
schedules `GET /api/cron/redis-keepalive` once a day at 04:00 UTC
(`0 4 * * *`, the Hobby plan limit). On Hobby, Vercel may run that job any
time during the 04:00 hour. The route writes and reads
`emir:ops:redis-keepalive` only. Set `CRON_SECRET` in the Vercel project for
Production before relying on it.
