# NeuraProof.ai — Audit & Content Inventory

Audited 2026-12-04 from two sources:

1. **Live site** — https://neuraproof.ai/ (rendered DOM, desktop 1280px + mobile 375px).
2. **Live site's source** — `D:\NeuraProofWeb` (aceroute/NeuraProofWeb, branch `main`, `src/App.tsx`, `index.html`, `public/`).

Copy below is verbatim (including original punctuation and quirks). Quirks are flagged with ⚠ — the redesign keeps
the meaning; whether to keep or fix a typo is noted per item.

---

## 1. Site structure & pages

| Item | Finding |
|---|---|
| Pages | **Single-page site.** `sitemap.xml` lists only `https://www.neuraproof.ai/`. The React app has no router; App Engine's catch-all serves `index.html` for every path, so `/anything` renders the same page. No other public pages exist. |
| Canonical | `https://www.neuraproof.ai/` |
| Section anchors (render order) | `#hero` → `#our-story` → *(marquee strip)* → `#where-things-break` → `#what-we-are-making` → `#the-product` → `#where-we-are` → footer |
| Nav (hamburger on all breakpoints) | Our Story · Where Things Break · What We’re Making · Where we are · Contact · **See the Product** (pill) |
| ⚠ Broken link | Nav **“Contact” → `#contact`** — no `#contact` section exists in the React app (only in the no-JS SEO fallback). Clicking does nothing. Redesign: Contact gets a real target. |
| Deep links | `/#section` and `/?section=id` both scroll to the section on load. URL hash is updated on nav click. |
| External links | **None.** No social links (Instagram, LinkedIn, X, etc.) anywhere in the rendered page or source. |
| Contact details | Email **hello@NeuraProof.ai** (in `App.tsx` `EMAIL` const, JSON-LD `contactPoint`, and no-JS fallback “Contact Email: hello@NeuraProof.ai”). Not shown visibly on the rendered page. |
| Floating CTA | Fixed bottom-right pill **“Say Hello →”** on every screen; opens the contact modal. |

## 2. SEO / metadata (index.html)

- `<title>`: **NeuraProof — We help Bars tell their story**
- description: *NeuraProof is a premium hospitality tech venture helping world-class bars tell their story. We bridge the gap between guests and cocktail programs, supporting the craft and hospitality.*
- OG/Twitter description: *Premium hospitality tech venture helping world-class bars tell their story. A better bridge between the guest and the drink.*
- keywords: NeuraProof, neuraproof, NeuraProof AI, AceRoute, bar technology, hospitality tech, cocktail discovery, smart menu, bar analytics, bar stories, bar software, San Francisco Bay Area tech, restaurant companion
- og:image / twitter:image: `/NP_Logo.svg` (⚠ SVG OG images aren’t rendered by most social platforms)
- theme-color `#0B0907`; favicon `/NP_Icon.svg`; apple-touch-icon `/apple-touch-icon.png` (⚠ file does not exist in `public/`)
- JSON-LD Organization: name NeuraProof, alternateName “NeuraProof AI”, foundingDate 2024, address CA / US, description “Building a better bar experience. Launching with a small group of world-class bars.”, contactPoint email hello@NeuraProof.ai. Plus a WebSite node.
- No-JS fallback markup inside `#root` (semantic copy for crawlers) — includes an **older version** of the audience copy (see §5 note).
- `robots.txt`: allow all, sitemap link. `sitemap.xml`: one URL.

## 3. Brand identity (as-is)

| Element | Current |
|---|---|
| Logo | `NP_Logo.svg` (445×100): gold hexagon/cube mark with a heart-shaped interior + wordmark “NeuraProof” in Cormorant Garamond 700 with amber→gold gradient (`#C8813A`→`#F2C060`). Font embedded as base64. `NP_Icon.svg` = mark only (512×512, `#F2C060`). `product/logo-mark.svg` = same mark (used as CSS mask). |
| Palette | bg `#0B0907` · surface `#120D08` · amber `#C8813A` · gold `#F2C060` · text cream `#F2E8D5` · muted `#7A6850` · border `rgba(242,192,96,.1)` · product pages use cool blue `#5B93FF` / `#3B7BFF` on `#07090E` with text `#E8ECF4` |
| Type | **chauncy-pro** (Adobe Fonts kit `dci3fwy`, a casual hand-drawn display face) for hero, CTA, modal; **Cormorant Garamond** (headings, logo); **DM Sans** (body); Instrument Serif loaded but unused |
| Mood | Dark, warm, candle-lit amber; dot-grid texture; radial glow; hand-lettered hero; product section switches to a cool blue “app” palette on a blurred bar photo |
| Motion | Hero types “tell their ” then **STORY** drops in with a bounce; scroll-reveal fade-ups; 40s marquee; pulsing Say Hello button; bouncing ↓ cue; card hover lifts |

## 4. Assets available locally (`D:\NeuraProofWeb\public`)

| File | Size | Use |
|---|---|---|
| `NP_Logo.svg` | 15 KB | Header logo, OG image |
| `NP_Icon.svg` / `logo.svg` / `product/logo-mark.svg` | 9 KB each | Favicon, app-logo mask |
| `product/apple-bottom-beets.jpg` | 720×964, 112 KB | Phone mockup drink photo |
| `product/beet-shrub.png` | 80×80, 12 KB | Ingredient tooltip |
| `product/logo-mark.png` | 512×512, 21 KB | — (unused) |
| `product/logo.jpeg` | 1356×1160, 48 KB | — (unused) |
| `product/ai_generated.webp` | 483 KB | — (unused) |
| Remote: Unsplash `photo-1551024709-8f23befc6f87` | — | “Where Things Break” image (desktop only; hidden < 960px) |
| Remote: Unsplash `photo-1470337458703-46ad1756a187` | — | Blurred bar backdrop behind product section |

---

## 5. Content inventory — verbatim, in page order

> **December 2026 update.** The sections under the film now follow the client’s “Updated Requested” copy, in this order:
> **01 On the Rocks · The problem** (`#on-the-rocks`, was Where Things Break) → **02 The Mix · The solution** (`#the-mix`, was
> Our Story and What Your Bar Gains) → marquee → **03 The House · Your setup** (`#the-house`, was Fits Your Room) →
> **04 Behind the Bar · Our story** (`#behind-the-bar`, was Where We Are) → the closing area (`#contact`). The copy is in
> `src/content/site.ts`; old links to the old section names still work (`OLD_IDS`). What follows is the live site’s copy, for reference.
> The whiskies on the kiosk screen (`DEMO.whisky`) are sample data for the picture, not client copy.

### 5.1 Hero `#hero`
- **H1:** We help Bars tell their **STORY** *(“STORY” in gold, caps)*
- **CTA:** SEE HOW IT WORKS ↓ → `#the-product`
- Decorative scroll cue ↓
- *(Commented-out in source, not live: sub-tagline “we think we can make them better.” and hint “Something new is coming” — **not** carried over.)*

### 5.2 Our Story `#our-story`
> **Replaced in the redesign** by newer client copy: “We help bars tell their story.” / “The menu that answers back.” / “Guests ask. Your menu knows. NeuraProof guides every guest to a drink they’ll love, even when your bartender is three deep.” Buttons: See how it works · Say hello. The marquee (5.3) now ends at “Less confusion.” The live site’s copy is kept below for reference; its first two lines are still spoken in the film.

- **H2:** Our Story
- We love bars. Not just cocktails. Not just food. Bars!
- The places where people meet, talk, laugh, stay too long, and remember the night later.
- We like the analog world. We like real people, real service, real conversations. We are not trying to replace that with screens. But we also know software can help when it stays in its lane.
- That is what we are building. A better bridge between the guest and the drink.

### 5.3 Marquee strip (between Our Story and Where Things Break)
Real bars. · Real people. · Real conversations. · Not replacing the bartender. · Supporting the craft. · More discovery. · Better choices. · Less confusion. · The analog world, elevated. · We help Bars tell their story.

### 5.4 Where Things Break `#where-things-break`
> **Replaced in the redesign** by newer client copy: the headline, the intro and three gaps (time, menu, money); see `PROBLEM` in `src/content/site.ts`. The live site’s copy is kept below for reference; the film still speaks lines from it.

- **H2:** Where Things Break
- Bars have never been better.
- Beautiful rooms. Serious cocktail programs. Great food. Thoughtful service. Months of R&D behind every drink.
- Then the guest opens the menu. That is where things often break.
- Menu is hard to read, choices feel overwhelming, unfamiliar ingredients. The bartender is busy and servers have limited time.
- Guests go with a known safe choice or worse. end up ordering something they do not enjoy. ⚠ *stray period; the SEO fallback reads “or worse, end up…” — redesign uses the comma (same meaning).*
- They miss the drink the bar was hoping they would discover.
- That is a missed moment.
- Image: moody cocktail photo (desktop only).

### 5.5 What We’re Making `#what-we-are-making`
> **5.5 and 5.6 are replaced in the redesign** by one section, What Your Bar Gains (`#the-product`), with newer client copy; see `GAINS` and `PRODUCT` in `src/content/site.ts`. The demo ribbon is now “Bartender’s Special”. The live site’s copy is kept below for reference.

- **H2:** What We’re Making
- We are building a better way for guests to find the right drink.
- The experience should still feel personal. Not robotic.
- Four cards:
  - **FOR GUESTS** — It means less guessing and more confidence.
  - **FOR STAFF** — It means less time decoding the menu from scratch, and more time guiding the conversation.
  - **FOR BARS** — It means more of the program gets seen, understood, and ordered.
  - **FOR BRANDS** — It creates a clearer path from awareness to actual trial.
- ⚠ *Note: the no-JS SEO fallback has an older, different set of audience lines (“Explore the menu with confidence. Find something you'll actually love.” / “Less time decoding. More time guiding. More time being the bartender.” / “Your program, finally discovered. Your craft, finally seen.” / “A real path from awareness to actual trial. Not just hope.”) and an “More discovery — Explore / Better choices — Guide / Less confusion — Clarify” list. The **rendered** copy above is treated as canonical; the fallback lines are not shown to users on the live site.*

### 5.6 The Product `#the-product` (two “pages”)

**Page 1 — Product intro**
- Masthead: **NeuraProof** / rule / WE HELP BARS TELL THEIR STORY.
- Eyebrow list: EXPLORE · GUIDE · CLARIFY
- **H2:** Help Guests Discover **What to Order.**
- Lede: NeuraProof helps guests explore the menu, understand what’s in a drink, and get guided recommendations—while supporting your bar’s hospitality and showcasing your craft.
- **Phone mockup** (“NeuraProof menu app showing the Apple Bottom Beets cocktail”):
  - App bar: [logo mark] NeuraProof Demo [≡]
  - Tabs: Cocktail ▾ | **The Classics**
  - Chips: Bright & coastal · Rich & spirit forward · Tropical & exotic
  - Tools: Tune | Ask
  - Card: ribbon **CHIEF’S SPECIAL** ⚠ *(“Chief’s” — likely meant “Chef’s”; kept as-is since it’s demo UI text — flag for client)*; **Apple Bottom Beets**; *Smoky beet citrus spritz*; photo; ♥; taste cues **Sweet / Herbal**; spirit **MEZCAL**; price **$21**
- Six callouts with leader lines: Clear drink descriptor · Taste cues at a glance · Featured item / promotion potential · Beautiful visual presentation · Price visibility · Spirit / category clarity
- Three value points:
  - **Guide Guests to Drinks They’ll Enjoy** — Personalized recommendations create confident choices and a better guest experience.
  - **Showcase Your Craft and Menu Story** — Highlight your ingredients, techniques, and signature drinks with rich, engaging content.
  - **Support Hospitality, Not Replace It** — Give guests the knowledge to start better conversations with your bartenders.
- Sign-off: — neuraproof.ai —

**Page 2a — Three Ways to Discover**
- **H2:** Three Ways to Discover **A Better Drink Experience.**
- Lede: Give every guest a path to find the right drink—whether they want to browse, refine by preference, or just ask.
- **1 Explore** — *Browse the menu* — [mini UI: logo, Cocktail ▾ | The Classics, chips] — A visual, intuitive way to explore your full menu—from cocktails to whiskey, spirits, wine, and food.
- **2 Tune** — *Refine by taste and style* — [mini UI: “Tune the menu”, STYLE: Bourbon · Rye · **Single Malt**; REGION: **Islay** · Kentucky · Lowlands] — Narrow choices by style, origin, flavor profile, and more—perfect for both curious guests and seasoned enthusiasts.
- **3 Ask** — *Use natural language* — [mini UI: “Not sure what to drink?”, TRY ASKING, “Something smoky with mezcal or bourbon”] — Guests can simply describe what they’re in the mood for and get tailored recommendations in their own words.

**Page 2b — Go Deeper Into Every Drink.**
- Lede: Rich details and ingredient insights turn an interesting menu into an engaging story.
- Panel: **Apple Bottom Beets** / *Smoky beet citrus spritz* / INGREDIENTS: Amaroⓘ · Aperolⓘ · Beet Shrubⓘ · Citrusⓘ · Mezcalⓘ · Sodaⓘ · Tarragon-Green Appleⓘ · Yellow Chartreuseⓘ
- Tooltip: [beet-shrub image] **BEET SHRUB** — A shrub is a fruit, sugar, and vinegar syrup that adds juicy sweetness and bright tang.
- **TASTE PROFILE** (filled of 3): Sweet 3 · Sour 2 · Bitter 2 · Salty 0 · Spice 0 · Creamy 0 · Aromatic 2 · Herbal 2

**Page 2c — Built for the Way Bars Operate.**
- Lede: Keep your menu fresh, flexible, and in sync with your service.
- **Real-Time Updates** — Change items, pricing, and availability instantly.
- **Custom Menus** — Create tailored menus for events, tastings, or seasonal offerings.
- **Highlight Items** — Feature specials, signature drinks, or selected items to drive discovery.
- Sign-off: — neuraproof.ai —

### New in the redesign: Fits Your Room `#your-room`
Client copy that is not on the live site, between What Your Bar Gains and Where We Are; see `ROOM` in `src/content/site.ts`.

### 5.7 Where We Are `#where-we-are`
*The redesign uses newer client copy for this section; see `LOCATION` in `src/content/site.ts`.*
- **H2:** Where We Are
- We’re from Niles, a small town in California where Charlie Chaplin once lived.
- We are early, but moving fast. We have been traveling, listening, testing, and learning from people who care deeply about craft and hospitality.
- We are launching with a small group of world-class bars around the world.
- We want to work with people who care about the guest experience and care about the craft.
- Closing line (oversized): Are you ready to tell your **STORY !** ⚠ *(space before “!”; the brief writes it as “STORY?” — redesign default: “Are you ready to tell your STORY?” per brief; easy to switch back.)*

### New in the redesign: Say Hello `#contact`
The closing section, with newer client copy; it replaces “Are you ready to tell your STORY?” (which the film still ends on). See `HELLO` in `src/content/site.ts`.

### 5.8 Footer
- © {current year} NeuraProof, an AceRoute venture

### 5.9 Contact modal (opened by “Say Hello →”)
- Title: **Say Hello**
- Sub: Tell us about your bar. We’d love to connect.
- Fields: NAME (*Your name*) · PHONE (*Phone number*) · EMAIL (*Email address*) · INSTAGRAM (*@yourhandle*) · MESSAGE (*How can we help?*)
- Submit: **Send Message →** / *Sending...*
- Validation: Name is required · At least one contact method is required (Phone, Email, or Instagram) · Please enter a valid email address · Please enter a valid phone number (`^\+?[0-9\s\-()]{7,20}$`) · Message is required · Message must be at least 10 characters long
- Success: ✓ **Thank you.** — Your message has been sent. We will be in touch shortly. — [Close]
- Errors: EmailJS not-configured / template / service / public-key messages; generic “Failed to send message. Please try again later.”
- Transport: `emailjs.send(VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, {name, phone, email, instagram, message, to_email: hello@NeuraProof.ai, reply_to: email}, {publicKey: VITE_EMAILJS_PUBLIC_KEY})`
- No-JS fallback heading for `#contact`: **Say hello. Cheers.**

---

## 6. Limitations & open flags

1. No additional pages exist to audit (single-page SPA; any path renders the homepage).
2. No social links exist anywhere — none to retain. Footer will carry the email instead (already public in JSON-LD and the SEO fallback).
3. `apple-touch-icon.png` is referenced but missing — the redesign generates one from the mark.
4. Adobe Fonts kit `dci3fwy` (chauncy-pro) is domain-locked to the client’s Adobe account; the redesign loads it for the Where We Are headline only (`src/lib/handFont.ts`), and falls back to its own display face if the kit does not load.
5. Copy quirks flagged ⚠ above (“or worse. end”, “Chief’s Special”, “STORY !”) — meaning preserved; client to confirm final punctuation.
6. Brief’s section list omitted the product section — **kept** per decision (all content preserved).
