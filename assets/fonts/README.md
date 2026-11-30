# Self-hosted fonts

The site serves its own type; nothing is fetched from a font CDN, so the
Content-Security-Policy keeps `font-src 'self' data:`.

| Family | Role | Files here | Licence |
| --- | --- | --- | --- |
| Funnel Display | Headings (`--font-display`) | 400, 500 (`.woff2`), 500 (`.woff`, for the social card) | SIL OFL 1.1, `LICENSE-funnel-display.txt` |
| Inter | Body, buttons, nav (`--font-text`); 700 is the wordmark | 400, 500, 700 (`.woff2`) | SIL OFL 1.1, `LICENSE-inter.txt` |
| IBM Plex Mono | Captions and labels (`--font-code`) | 400, 500 (`.woff2`) | SIL OFL 1.1, `LICENSE-ibm-plex-mono.txt` |

They are the Latin subsets published by Fontsource (`@fontsource/funnel-display`,
`@fontsource/inter`, `@fontsource/ibm-plex-mono`, each at 5.3.0), copied here
unchanged. `app/layout.jsx` loads the `.woff2` files with `next/font/local`;
`app/opengraph-image.jsx` reads the `.woff`, because the card renderer cannot
read `.woff2`.
