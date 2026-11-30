# EMIR

One page. One eagle. Live at [www.emir.com.au](https://www.emir.com.au).

The personal homepage of a web, SEO and advertising consultant: a one-page
Next.js site with a short statement, three services, a contact panel, and a
password-protected private page.

## Design

A quiet, left-aligned column of body-sized type on a pale mist background with
a soft cobalt wash, under frosted "liquid glass" panels (the header, the
services group, the contact panel, the sign-in card, and the notes workspace).
The eagle and its signal are the personal mark beside the text, not a
full-screen canvas. The page scrolls down; it must never scroll sideways.

- Every glass surface reads its fill, edge, and blur from the `--glass-*`
  custom properties at the top of `app/globals.css`. Browsers without
  `backdrop-filter`, and visitors who ask for reduced transparency or more
  contrast, get solid panels from the fallback blocks at the end of that file.
- Text must meet WCAG AA against what is really painted behind it. axe cannot
  see through a gradient or a blur, so `test/a11y.test.mjs` measures it from
  screenshots, at every scroll position the sticky header can cover.
- `THEME_COLOR` in `app/site.js` is the page background. The browser chrome,
  the manifest, the social card, and `--mist` in the stylesheet must match it;
  a test checks that they do.

### Content rules

The public pages say only what is true and already decided: the wordmark, the
statement, the consultant line, the three services (what each one is, with no
results, clients, tools, or prices), and `emir.com.au`. Do not add a street
address, phone number, email address, social links, testimonials, or
`LocalBusiness` structured data.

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

- `app/page.jsx` — the homepage: statement, eagle signal, services, contact
- `app/site.js` — name, description, theme color, and the `CONTACT` placeholder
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
