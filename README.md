# neuraproof.ai — "Bottle City" redesign

The NeuraProof marketing site, rebuilt as a short film you ride through. It plays a night at
a fictional bar, The Night Shelf, in real-time 3D: in off a rainy street, up to the counter,
over a guest's shoulder as the menu opens, and down into the back bar, where the bottles are
a city at night. The guest asks for "something smoky", a beam of light finds the one bottle
in the city, it pours, the drink lands, and the camera walks back out to a neon sign that
flickers on for the call to action. It plays on its own at a slow drift; scrolling takes over
(forwards or back), and it drifts on again a moment after you stop. Below the film, every
word of the site sits in a calm, readable section ("The Menu").

All copy, links and CTAs are carried over verbatim from the live site
([docs/content-inventory.md](docs/content-inventory.md)). Image credits:
[CREDITS.md](CREDITS.md).

## Stack

React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Framer Motion · GSAP ScrollTrigger ·
three.js (the film) · Web Audio (the opt-in soundscape) · Lucide icons · EmailJS (the "Say Hello" form).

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
| `npm run people` | Rebuilds the film's people (`public/people/*.glb`) from the Rocketbox source files. `npm run people -- --fetch` downloads those first (~360 MB into `assets-src/people/raw/`, git-ignored; the list is `assets-src/people/files.txt`). Only needed when the cast or their movements change. |
| `node scripts/brand-assets.mjs` | Regenerates the ink logo, the Apple touch icon and the social card (`public/brand/`). Needs `assets-src/photos/hero-bartender.jpg` (git-ignored; see CREDITS.md). Only needed when the brand marks change. |

## How it fits together

- **The film** (`src/ride/`). `Ride.tsx` is the hero: a section 12 screens tall with a sticky
  stage, so the page's own scroll position is the film's playhead. `script.ts` is the
  screenplay: chapters, beats, the words on screen and their timings (in seconds of a 79.5-second
  film), and the camera's keyframes. `world/` builds the set in code: street, room, the bottle
  city, the beam and the drink; `cast.ts` brings in the people and `stage.ts` poses them second
  by second. `engine.ts` owns the renderer and, on desktop, the bloom and film
  finish. `autopilot.ts` plays the film by scrolling the page, and steps aside the moment you
  scroll yourself. three.js is its own download, fetched after the first paint.
- **The people** are Microsoft Rocketbox avatars (MIT), converted by `scripts/people.mjs` into
  small glTF files with recorded movements (sitting, talking, drinking). They load in the
  background while the film is still out on the street; the film never waits for them. The guest
  is seen from behind and beside, the crowd stands in twos and threes at the high tables, and the
  bartender works the back bar until he takes the night's bottle down and pours it. Their hands
  are posed in code (`world/ik.ts`), so they really hold the menu, the bottle and the glass.
- **Glass and liquid** (`world/glass.ts`, `world/bottle.ts`, `world/pour.ts`). Every bottle
  reflects the bar (a reflection of the room, made once at load) and its liquid bends what is
  behind it (one copy of the frame each frame, not a second render). The pour is worked out
  backwards from where it lands: the stream falls in a real arc from the spout, thins as it
  falls, throws up drops where it hits, and the drink swirls and settles.
- **Phones and slower machines** get the same film from a lighter build: fewer bottles, less
  rain, fewer lights, fewer people (with lighter models), no bloom, lower resolution.
- **The ice cube** (`src/ice/`). Below the film, one ice cube from the film's drink travels the
  page. `IceLayer.tsx` is a fixed canvas under the content (the sections have no background of
  their own, so the cube shows between the words; the words are always on top; the photo that opens The Mix is
  opaque, so there it travels unseen and comes out from under the photo's lower edge). `beats.ts` is
  its script: six stops, each pinned to an element marked `data-ice="…"` (or found by selector),
  and a lane at the side of the screen between them; it rolls off the side when content comes up that
  lane, so it never passes under a card or a line of text. It comes in from the film's drink (On the Rocks),
  lands corner first on the broken line and cracks (at the foot of On the Rocks), catches the phone's cool
  light and then rests by the second heading (The Mix), melts on the skyline (Behind the Bar),
  and drops into a fresh drink by Say Hello. `cube.ts` draws it: a rounded cube traced through
  in the shader (refraction, total internal reflection, trapped bubbles, a milky core, the crack),
  with bright rounded edges, frost, wet drops, rivulets and a meltwater sheen on top. Where it
  rests it stands in a small pool of light with its shadow and the bright patch the ice focuses
  into it (on a near-black page a shadow only shows inside light). `engine.ts` lights it with a
  small bar made in code and reuses the film's glass and drink. Phones get a lighter build; if frames
  run slow it draws at fewer pixels; with reduced motion it sits still at each stop. Moving or
  renaming a `data-ice` element moves the stop with it.
- **Sound** is off until asked for (the Sound button on the film bar). It is synthesised in the
  browser (`src/ride/soundscape.ts`): rain, the room, a slow lounge chord, the pour.
- **The loader** (inline in `index.html`, so it shows before any JavaScript) fills a thin gold line
  and lifts once the film's first frame is drawn (`src/lib/loader.ts`). If WebGL fails, the hero
  shrinks to one screen (headline, Say Hello, a poster backdrop) and the rest of the page works as normal.
- **Loading order.** The first download is the navbar and the film. Each section below (and GSAP,
  which only they use) is its own file, mounted in idle time, at once for a link to a section
  (`src/lib/mount.ts`).
- **Content** lives in `src/content/site.ts`; sections are in `src/sections/`.
- **Accessibility.** Skip link, visible focus, a keyboard-trapped menu and form dialog that close
  on Escape, a "Skip to content" button on the film, play/pause on the film bar, and `prefers-reduced-motion`
  honoured everywhere (the film does not autoplay; scrolling steps between still frames).
- **SEO.** Title, description, canonical, Open Graph/Twitter cards and JSON-LD in `index.html`,
  plus a full text fallback inside `#root` for crawlers and visitors without JavaScript.
  `robots.txt` and `sitemap.xml` are in `public/`.

## Deploy (Google App Engine)

`app.yaml` serves `dist/` as static files, the same way as the current site, with handlers added
for the image, font and model types (`webp`, `avif`, `woff2`, `glb`) and folders (`/product`, `/brand`, `/people`;
the `/images` and `/ice` handlers are left over from the previous design and match nothing). Hashed build files are cached for a year, images for 7 days, and the page
itself is never cached, so a new deploy shows at once. All handlers redirect HTTP to HTTPS.
`.gcloudignore` keeps the upload to `app.yaml` and `dist/`.

```sh
gcloud auth login
gcloud config set project <your-project-id>
npm run build            # with .env in place (see EmailJS keys)
gcloud app deploy
```

After deploying, check that `https://www.neuraproof.ai/robots.txt` and `/sitemap.xml` return
their files (not the page), that the film plays, and that the form sends.
