# EMIR

One page. Live at [www.emir.com.au](https://www.emir.com.au).

The personal homepage of a web, SEO and advertising consultant based in
Brisbane, QLD: a one-page Next.js site with a hero, three services, a short
process, a contact panel with an email link, and a password-protected private
page.

## Design

A plain dark blue field with orange accents, under "liquid glass" panes (the
header, the three service cards, the process strip, the contact panel, the
sign-in card, and the notes workspace). The hero is type: the headline
"Websites, search and ads that bring customers", the consultant line, "Based
in Brisbane, QLD" under it, and one call to action. The only brand mark is the
EMIR wordmark, set as type. There is no logo, emblem, picture, or canvas
anywhere on the site. The page scrolls down; it must never scroll sideways.

### Palette

One navy and one orange, each with its darker step:

| Colour | Hex | In `app/site.js` | In `app/globals.css` | Used for |
| --- | --- | --- | --- | --- |
| Navy | `#1e25a4` | `BRAND_NAVY` | `--navy` | The solid fallback panes, the favicon and app-icon tile |
| Darker navy | `#171d84` | `BRAND_NAVY_DEEP` | `--navy-deep` | The field (`THEME_COLOR`), the tint in the glass, input wells |
| Orange | `#e16633` | `BRAND_COLOR` | `--orange` | Focus rings, the far corner of a pane's rim, the step track, the outline of the contact fallback, the rim of a button |
| Darker orange | `#c14a22` | `BRAND_COLOR_DEEP` | `--orange-deep` | Surfaces that carry white type: calls to action, step numbers, primary buttons |

These are the same four colours as the 1800cashforcars site (its
`--color-navy`, `--color-navy-800`, `--color-brand` and `--color-logo`). Only
the colours are shared: no logo, artwork, type, layout, or wording comes from
that site. Its fifth colour, the muted navy `#555ab2`, is not used here.

- Type is white, or white with a little of the navy in it. Shadows are black.
  Do not add a hue from outside the pair; the one exception is `--danger`, the
  colour of an error message.
- **Orange is the accent, never a fill behind content.** It is a button, a
  ring, a rule, a rim or a border. Do not bring back an orange glow, orb or
  wash.
- White type on the orange is 3.4:1, which misses WCAG AA, and dark type on it
  fails wherever a shadow falls across it (the sticky header's does). So a
  surface that carries type (a call to action, a step number, a text
  selection) is the darker orange under white type: 4.9:1, and more under a
  shadow.
- The stylesheet holds the four colours as channels (`--navy: 30 37 164`) so
  each use sets its own alpha. A test checks that the stylesheet, `site.js`,
  the favicon, and the social card all agree, and that no other colour is
  written anywhere in the stylesheet.

### Field and glass

- **The field is one flat colour.** `--field` is the darker navy, `#171d84`,
  and the page and the body are that and nothing else: no gradient, glow,
  layer or picture is painted on it. `test/visual-smoke.test.mjs` captures
  every public page in full with its content hidden and fails if a single
  pixel is not `#171d84`. Do not give `.page`, `.hero`, `.band` or any section
  a `::before` or `::after` backdrop.
- **A pane is the field seen through glass.** Its backdrop is blurred and
  lifted in saturation, then tinted so it settles at about the navy, one step
  lighter than the field. With nothing but a flat field behind it, a pane
  reads as glass by its light: a sheen pooled in the upper-left corner, a rim
  that runs from white to orange, a specular top edge, and a soft shadow. The
  blur itself shows wherever something passes behind a pane, most of all under
  the sticky header.
- Every glass pane reads its fill, rim, sheen, and blur from the `--glass-*`
  custom properties at the top of `app/globals.css`. Browsers without
  `backdrop-filter`, and visitors who ask for reduced transparency or more
  contrast, get solid panes from the fallback blocks at the end of that file:
  the navy on the darker navy. A pane inside a pane cannot blur the page (its
  parent is its backdrop), so controls inside a pane use plain translucent
  fills.
- The strip of page above the floating header is covered by an opaque band of
  the field (`.scrollEdge`), so content scrolling up goes behind it. It is
  opaque on purpose: a translucent fade of the field's colour over the field
  rounds one level dark, and the field would no longer be exactly `#171d84`.
- Nothing moves on its own: the stylesheet has no keyframes. The light sweep
  on a service card answers the pointer, and reduced motion switches the
  sweep and smooth scrolling off.
- Text must meet WCAG AA against what is really painted behind it. axe cannot
  see through a gradient or a blur, so `test/a11y.test.mjs` measures it from
  screenshots at every scroll position, as glass, with reduced transparency,
  and with `backdrop-filter` switched off. The sticky header passes over the
  white headline and the orange call to action, so it carries more fill than
  the cards (`--glass-fill-bar`).
- `THEME_COLOR` in `app/site.js` is the field. The browser chrome, the
  manifest, the social card, and `--field` in the stylesheet must match it; a
  test checks that they do.
- The favicon and the app icons are the wordmark in white on a navy tile,
  drawn from the outlines of `assets/inter-700.ttf`.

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
- `app/service-icons.jsx` — the three service icons
- `app/site.js` — name, headline, description, the palette, the `CONTACT` email link and the `LOCATION`
- `app/site-header.jsx` — the glass header shared by the public pages
- `app/globals.css` — the whole theme, including the solid fallbacks
- `app/opengraph-image.jsx` — the social card: the wordmark and the headline on the field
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
