# neuraproof.ai — "Clear Ice" redesign

The NeuraProof marketing site, rebuilt. One ice cube carries the story down the page:
it refracts the headline, drops into a glass, cracks and splits where things break,
re-forms with the audiences etched in, wraps the phone as a slab, melts, and a fresh
cube lands for the final call to action. Every animation is tied to scroll and plays
back in reverse when you scroll up.

All copy, links and CTAs are carried over verbatim from the live site
([docs/content-inventory.md](docs/content-inventory.md)). Photo credits:
[CREDITS.md](CREDITS.md).

## Stack

React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Framer Motion · GSAP ScrollTrigger ·
three.js (the live cube) · Lucide icons · EmailJS (the "Say Hello" form).

## Getting started

Requires Node 20.19+ or 22.12+ (what Vite 8 needs) and npm.

```sh
npm install
cp .env.example .env    # then fill in the three EmailJS values
npm run dev             # http://localhost:5173
```

### EmailJS keys

The "Say Hello" form sends through EmailJS. Put the same keys the current site uses in `.env`:

| Variable | Where to find it |
|---|---|
| `VITE_EMAILJS_SERVICE_ID` | EmailJS dashboard → Email Services |
| `VITE_EMAILJS_TEMPLATE_ID` | EmailJS dashboard → Email Templates |
| `VITE_EMAILJS_PUBLIC_KEY` | EmailJS dashboard → Account → API keys |

Vite bakes them into the JavaScript **at build time**, so they must be in `.env` on the machine
that runs `npm run build`. Setting them on App Engine afterwards does nothing. Without them the
form answers "EmailJS credentials are not configured" (the live site's wording) and sends nothing.
`.env` is git-ignored: never commit it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload. |
| `npm run build` | Type-checks, then builds the site into `dist/`. |
| `npm run preview` | Serves `dist/` locally, to check the production build. |
| `npm run typecheck` | TypeScript only. |
| `npm run images` | Regenerates the responsive photos (AVIF + WebP) in `public/images/` and `src/content/images.generated.ts` from the originals in `assets-src/photos/` (git-ignored; see CREDITS.md). Only needed when a photo changes. |
| `npm run stills` | Re-renders the ice-cube stills that phones and tablets show (`public/ice/*.webp`). Needs `npm run dev` running in another terminal and Google Chrome (set `CHROME_PATH` if it is not in the usual place). Only needed when the cube's look changes. |

## How it fits together

- **The cube.** On desktop screens with a mouse or trackpad, one WebGL canvas (three.js,
  `src/lib/ice/engine.ts`) follows the page: each section registers a "chapter" that says where
  the cube sits and what state it is in, and the canvas moves to whichever chapter fills most of
  the screen. three.js is loaded only there, after the page has loaded. Phones, tablets and touch
  screens get pre-rendered stills of the same cube instead (`src/components/IceStill.tsx`).
- **The loader.** A small CSS ice cube (inline in `index.html`, so it shows before any
  JavaScript) frosts as the page loads and drops away once the app and its fonts are ready
  (`src/lib/loader.ts`). The page stays hidden underneath until then, so nothing jumps as the
  fonts swap in.
- **Loading order.** The first download and render are only the navbar and the hero. Each section
  below (and GSAP, which only they use) is its own file: their code downloads once the loader has
  lifted, and they mount one by one after the hero's entrance has played, or at once on any scroll,
  tap or key press, or for a link to a section (`src/lib/mount.ts`). On phones the hero's cube still
  is preloaded from `index.html`, since it is the largest thing on the first screen.
- **The cube's shaders** compile in the background before the cube is first drawn. Windows compiles
  them slowly the first time (about three seconds on an integrated GPU; the browser caches them
  after), and drawing earlier would freeze the page until the compile finished.
- **Content** lives in `src/content/site.ts`; sections are in `src/sections/`.
- **Accessibility.** Skip link, visible focus, a keyboard-trapped menu and form dialog that close
  on Escape, and `prefers-reduced-motion` honoured everywhere (the cube rests, nothing falls).
- **SEO.** Title, description, canonical, Open Graph/Twitter cards and JSON-LD in `index.html`,
  plus a full text fallback inside `#root` for crawlers and visitors without JavaScript.
  `robots.txt` and `sitemap.xml` are in `public/`.

## Deploy (Google App Engine)

`app.yaml` serves `dist/` as static files, the same way as the current site, with handlers added
for the new image and font types (`webp`, `avif`, `woff2`) and folders (`/images`, `/ice`,
`/product`, `/brand`). Hashed build files are cached for a year, images for 7 days, and the page
itself is never cached, so a new deploy shows at once. All handlers redirect HTTP to HTTPS.
`.gcloudignore` keeps the upload to `app.yaml` and `dist/`.

```sh
gcloud auth login
gcloud config set project <your-project-id>
npm run build            # with .env in place (see EmailJS keys)
gcloud app deploy
```

After deploying, check that `https://www.neuraproof.ai/robots.txt` and `/sitemap.xml` return
their files (not the page), that an image under `/ice/` loads, and that the form sends.
