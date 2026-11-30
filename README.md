# EMIR

One page. One eagle. Live at [www.emir.com.au](https://www.emir.com.au).

The personal homepage of a web, SEO and advertising consultant: a one-page
Next.js site with a hero, three services, a short process, a contact panel, and
a password-protected private page.

## Design

A dark stage: deep navy, with large navy and orange orbs behind every section,
under "liquid glass" panes (the header, the three service cards, the process
strip, the contact panel, the sign-in card, and the notes workspace). The hero
is a display headline under the eagle and its 128-ray signal, which glow orange
as the page's emblem. The page scrolls down; it must never scroll sideways.

### Palette

One navy and one orange, each with its darker step:

| Colour | Hex | In `app/site.js` | In `app/globals.css` | Used for |
| --- | --- | --- | --- | --- |
| Navy | `#1e25a4` | `BRAND_NAVY` | `--navy` | Orbs, the favicon tile |
| Darker navy | `#171d84` | `BRAND_NAVY_DEEP` | `--navy-deep` | Deeper orbs, the solid panes |
| Orange | `#e16633` | `BRAND_COLOR` | `--orange` | The signal and its glow, focus rings, rims, accents, the orange orbs |
| Darker orange | `#c14a22` | `BRAND_COLOR_DEEP` | `--orange-deep` | Surfaces that carry white type: calls to action, step numbers |

These are the same four colours as the 1800cashforcars site (its
`--color-navy`, `--color-navy-800`, `--color-brand` and `--color-logo`). Only
the colours are shared: no logo, artwork, type, layout, or wording comes from
that site. Its fifth colour, the muted navy `#555ab2`, is not used here.

- The night the page is staged on, `THEME_COLOR` (`#070928`), is the darker
  navy at three tenths of its brightness. Type is white, or white with a
  little of the navy in it. Do not add a hue from outside the pair; the one
  exception is `--danger`, the colour of an error message.
- White type on the orange is 3.4:1, which misses WCAG AA, and dark type on it
  fails wherever a shadow falls across it (the sticky header's does). So a
  surface that carries type (a call to action, a step number, a text
  selection) is the darker orange under white type: 4.9:1, and more under a
  shadow. The orange itself is the rim and halo of those surfaces, the signal,
  the focus ring, and the orbs.
- Orange laid straight over navy fades through mauve. Each orange orb therefore
  sits on a wider pool of night, so both colours fade through the night.
- The stylesheet holds the four colours as channels (`--navy: 30 37 164`) so
  each use sets its own alpha. A test checks that the stylesheet, `site.js`,
  the signal, the favicon, and the social card all agree.

### Stage and glass

- **The orbs belong to the document, not the viewport.** Each section paints
  its own layer of orbs (`.hero::before`, `.band::before`), which reaches into
  its neighbours and fades out with a smoothstep mask before its own edge. So
  the colour runs from the top of the page to the bottom with no seam, in the
  browser and in a full-page capture, and the page begins and ends in plain
  `--night`, where it meets the browser chrome. `test/visual-smoke.test.mjs`
  captures the bare backdrop and fails on any straight edge in it. Do not move
  the orbs to a `position: fixed` layer: a full-page capture paints that once,
  one screen tall, and the rest of the page is left flat.
- **Glows are gradients, not blurred shadows.** Chromium cuts a `box-shadow` or
  `text-shadow` off square at its blur radius, and on a dark field that cut
  shows as a faint rectangle. Wide glows (the emblem, the call to action) are
  radial gradients that reach zero inside their own box.
- Every glass pane reads its fill, rim, sheen, and blur from the `--glass-*`
  custom properties at the top of `app/globals.css`. Browsers without
  `backdrop-filter`, and visitors who ask for reduced transparency or more
  contrast, get solid panes from the fallback blocks at the end of that file.
  A pane inside a pane cannot blur the page (its parent is its backdrop), so
  controls inside a pane use plain translucent fills.
- Nothing moves on its own except the signal, and it rests whenever it is
  scrolled out of view. The light sweep on a service card answers the pointer.
  Reduced motion switches the sweep, smooth scrolling, and the signal's
  animation off, at load or while the page is open.
- Text must meet WCAG AA against what is really painted behind it. axe cannot
  see through a gradient or a blur, so `test/a11y.test.mjs` measures it from
  screenshots at every scroll position, as glass, with reduced transparency,
  and with `backdrop-filter` switched off. The sticky header passes over the
  orange call to action, so it carries more fill than the cards
  (`--glass-fill-bar`).
- `THEME_COLOR` in `app/site.js` is the page background. The browser chrome,
  the manifest, the social card, and `--night` in the stylesheet must match
  it; a test checks that they do.

### Content rules

The public pages say only what is true and already decided: the wordmark, the
statement, the consultant line, the three services (what each one is), the
three steps of the process (what each step is), and `emir.com.au`. No results,
clients, tools, prices, timelines, or testimonials. Do not add a street
address, phone number, email address, social links, or `LocalBusiness`
structured data. The service icons in `app/service-icons.jsx` are drawn for
this site; do not swap in an icon set or a brand mark.

**Contact is a placeholder.** There is no public contact method yet, so the
contact panel shows the visible text "Placeholder: contact method to be
added." To replace it, set `CONTACT` in `app/site.js`:

```js
export const CONTACT = { href: "mailto:…", label: "Email …" };
```

The panel then renders that link, and the tests switch from requiring the
placeholder to requiring the link.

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
- `app/site.js` — name, description, the palette, and the `CONTACT` placeholder
- `app/site-header.jsx` — the glass header shared by the public pages
- `app/globals.css` — the whole theme, including the solid fallbacks
- `app/signal-field.jsx` — responsive canvas signal with reduced-motion support
- `app/signin/` — username/password sign-in (server action, revocable session cookie)
- `app/admin/` — protected private notes editor and attachment tray
- `app/api/notes/attachments/` — session-gated upload, download, and removal
- `lib/session.js`, `lib/rate-limit.js`, `lib/notes.js` — auth + persistence
- `lib/attachments.js` — encrypted attachment storage and format sniffing
- `scripts/migrate-legacy-note.mjs` — reviewed offline legacy-note conversion
- `public/eagle-icon.svg` — the traced eagle used everywhere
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
