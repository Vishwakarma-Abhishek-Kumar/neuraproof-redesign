/**
 * All site copy lives here. The hero and the film are from the current neuraproof.ai; the sections
 * below them are the client's December 2026 copy (see docs/content-inventory.md). Components only arrange it.
 * Do not add claims, numbers, features or testimonials that are not in the inventory.
 */

export const EMAIL = "hello@NeuraProof.ai";

export const COMPANY = {
  name: "NeuraProof",
  venture: "NeuraProof, an AceRoute venture",
  url: "https://www.neuraproof.ai",
};

export type SectionId = "hero" | "on-the-rocks" | "the-mix" | "how-it-works" | "the-house" | "behind-the-bar" | "contact";

/** The menu, the section labels and the footer: one set of names. `sub` is the plain-words second line. */
export const NAV_LINKS: { id: SectionId; label: string; sub: string; n: string }[] = [
  { id: "on-the-rocks", label: "On the Rocks", sub: "The problem", n: "01" },
  { id: "the-mix", label: "The Mix", sub: "The solution", n: "02" },
  { id: "the-house", label: "The House", sub: "Your setup", n: "03" },
  { id: "behind-the-bar", label: "Behind the Bar", sub: "Our story", n: "04" },
];

/** Links from before the sections were renamed still land in the right place. */
export const OLD_IDS: Record<string, SectionId> = {
  "our-story": "the-mix",
  "where-things-break": "on-the-rocks",
  "what-we-are-making": "how-it-works",
  "the-product": "how-it-works",
  "your-room": "the-house",
  "where-we-are": "behind-the-bar",
};

export const HERO = {
  eyebrow: "Real bars. Real people. Real conversations.",
  lines: ["We help Bars", "tell their"],
  accent: "STORY",
  support: "Not replacing the bartender. Supporting the craft.",
  primaryCta: { label: "See how it works", href: "#how-it-works" },
  badge: "We help bars tell their story",
};

/** The scrolling strip after The Mix, in order. */
export const PHILOSOPHY = [
  "Real bars.",
  "Real people.",
  "Real conversations.",
  "Not replacing the bartender.",
  "Supporting the craft.",
  "More discovery.",
  "Better choices.",
  "Less confusion.",
];

export const STORY = {
  brandLine: "We help bars tell their story.",
  headline: ["The menu that", "answers back."],
  hook: "Guests ask. Your menu knows.",
  body: "NeuraProof guides every guest to a drink they’ll love, even when your bartender is three deep.",
  keep: "Keep your printed menu. Give guests something it can’t do.",
  /** Spoken in the film (see ride/script), not in the section. */
  opening: "We love bars. Not just cocktails. Not just food.",
  openingAccent: "Bars!",
  places: "The places where people meet, talk, laugh, stay too long, and remember the night later.",
};

/** A finding: its figure, what it says, our own gloss on it (in brackets, set quieter), and where it is from. */
export type Stat = { figure: string; text: string; aside: string; source: { name: string; href?: string } };

export const PROBLEM = {
  headline: ["Bars have never been better.", "Then the guest opens the menu."],
  intro:
    "Beautiful rooms. Serious cocktail programs. Months of R&D behind every drink. And the guest orders the usual, because it’s the one thing they recognize.",
  photo: {
    src: "/images/three-menus",
    alt: "Three open paper menus on a dark wooden bar: a leather-bound cocktail book, a single cream card and a long drinks list.",
  },
  gaps: [
    {
      key: "time",
      title: "The engagement gap",
      text: "A guest stays two hours and gets a few minutes with your bartender. When a question comes up, they see how busy it is and don’t ask. So the drink you’re proudest of never gets explained, and never gets ordered.",
    },
    {
      key: "menu",
      title: "The discovery gap",
      text: "Paper menus and PDFs show your drinks, but they don’t help guests discover what they’ll love. A PDF on a phone is still the same static menu. It can’t answer “What’s like a Negroni, but lighter?” or recommend a drink based on their taste. Guests are left browsing instead of discovering.",
    },
    {
      key: "money",
      title: "The money gap",
      text: "Your menu doesn’t know which keg needs to move, which bottle is already open or what you’re featuring this week. So it sells everything the same way, every night.",
    },
  ],
  opportunity: {
    title: "The opportunity",
    text: "NeuraProof turns drink discovery into guest engagement—and guest engagement into greater profitability.",
    stats: [
      {
        figure: "63%",
        text: "of consumers who already know what they want say a bartender’s recommendation can change their mind",
        aside: "[demonstrating how recommendations can influence guest choices and drive sales].",
        source: { name: "CGA by NIQ, 2025" },
      },
      {
        figure: "22%",
        text: "of US consumers have used AI to help choose a restaurant",
        aside: "[AI gets them there. NeuraProof helps them discover what to drink.]",
        source: { name: "DoorDash, 2026" },
      },
    ] as Stat[],
  },
  /** Spoken in the film (see ride/script), not in the section. */
  beats: [
    { text: "Bars have never been better.", emphasis: true },
    { text: "Beautiful rooms. Serious cocktail programs. Great food. Thoughtful service. Months of R&D behind every drink." },
    { text: "Then the guest opens the menu. That is where things often break.", emphasis: true },
    { text: "Menu is hard to read, choices feel overwhelming, unfamiliar ingredients. The bartender is busy and servers have limited time." },
    { text: "Guests go with a known safe choice or worse, end up ordering something they do not enjoy." },
    { text: "They miss the drink the bar was hoping they would discover." },
    { text: "That is a missed moment.", emphasis: true },
  ],
};

/** The Mix, after its opening (STORY): what the product does for guests, then for the bar. */
export const GAINS = {
  discover: {
    headline: ["Help guests discover", "what to order"],
    hook: "Less guessing. More confidence.",
    text: "Guests see what’s in a drink, what makes it different and why it might be for them.",
  },
  waysTitle: ["Three ways to find", "the right drink"],
  chatbot: ["A general chatbot knows whisky.", "Ask knows which whiskies you’re pouring tonight."],
  guestProof: {
    figure: "81%",
    text: "of diners who had knowingly used AI at a restaurant rated it positively",
    aside: "[supporting AI-powered drink discovery]",
    source: { name: "Toast, 2026", href: "https://pos.toasttab.com/es-us/blog/data/do-restaurant-guests-trust-ai" },
  } as Stat,
  team: {
    headline: ["A menu that works", "as hard as your team"],
    text: "Your bartenders make the drinks and the memories. NeuraProof handles the questions they don’t have time for.",
    benefits: [
      {
        icon: "conversations",
        title: "Better conversations",
        line: "Guests arrive at the bar knowing what interests them, so your team can skip the basics and talk craft.",
      },
      {
        icon: "library",
        title: "A library that’s ready",
        line: "Wine, beer, whisky and spirits come with images and descriptions. Send us your list and we’ll do the rest.",
      },
      {
        icon: "overnight",
        title: "Learns overnight",
        line: "If Ask doesn’t know an answer, it says so. Then it finds the answer overnight, ready for the next guest.",
      },
      {
        icon: "promotion",
        title: "Feature what you want",
        line: "Choose the drinks and the dates. Your feature moves up the menu, then steps back when it’s over.",
      },
      {
        icon: "yield",
        title: "Pour what’s open",
        line: "Give priority to the keg or bottle that’s already open, while it’s at its best.",
      },
      {
        icon: "current",
        title: "Always current",
        line: "Change items, prices and availability instantly. Build a menu for one event or one season.",
      },
    ],
  },
  barProof: {
    figure: "58%",
    text: "of consumers are willing to pay more for a better-quality drink",
    aside: "[that hits the right note].",
    source: { name: "NIQ, 2026", href: "https://www.thedrinksbusiness.com/2026/05/why-bartenders-still-hold-the-keys-to-on-premise-success/" },
  } as Stat,
  example: {
    title: "Turn drink discovery into higher-value sales",
    text: "When guests discover a drink that better matches their taste, they’re more likely to trade up. If just 10 out of 100 nightly guests choose a drink priced $4 higher, that’s",
    figure: "$14,600 in additional annual sales.",
  },
} as const;

export const ROOM = {
  headline: ["Your room.", "Your rules."],
  intro: "NeuraProof stays in the background until a guest wants it.",
  /** Under each device on phones, where they are shown one at a time. */
  captions: ["On their phone", "On your tablet", "On a kiosk"],
  devices: {
    title: "On their phone, your tablet or a kiosk",
    text: "Let guests use their own phone. For a more polished touch, hand them a dedicated tablet or set a kiosk where they wait.",
  },
  venues: {
    title: "At home in serious bars",
    items: [
      { name: "Hotel bars", line: "a confident first order for guests who’ve just arrived." },
      { name: "High-end bars", line: "a deep list, explored instead of skimmed." },
      { name: "Private and corporate events", line: "a menu made for one night." },
    ],
    kiosk: "Run a bottle shop or duty-free store?",
    kioskAsk: "Let’s talk.",
  },
  integrations: {
    title: "Connects to your POS",
    tag: "Coming soon",
    text: "We’re planning integrations with Oracle MICROS Simphony, Toast and Shiji Infrasys, so guests can go from discovering a drink to ordering it.",
    payments: "Payments stay with you.",
  },
} as const;

/** The callouts and the three ways are shared by the film and The Mix; the rest is spoken in the film only. */
export const PRODUCT = {
  title: "Help Guests Discover",
  titleAccent: "What to Order.",
  callouts: [
    { target: "name", label: "Clear drink descriptor" },
    { target: "taste", label: "Taste cues at a glance" },
    { target: "ribbon", label: "Featured item / promotion potential" },
    { target: "drink", label: "Beautiful visual presentation" },
    { target: "price", label: "Price visibility" },
    { target: "spirit", label: "Spirit / category clarity" },
  ],
  values: [
    { title: "Guide Guests to Drinks They’ll Enjoy" },
    {
      title: "Support Hospitality, Not Replace It",
      line: "Give guests the knowledge to start better conversations with your bartenders.",
    },
  ],
  ways: [
    {
      key: "explore",
      title: "Explore",
      sub: "Browse the menu",
      line: "Every drink shows what sets it apart in a few plain words, plus its ingredients, its taste and what to pair it with.",
    },
    {
      key: "tune",
      title: "Tune",
      sub: "Put their taste first",
      line: "Guests pick a style, region or flavor, and the best matches move to the top.",
    },
    {
      key: "ask",
      title: "Ask",
      sub: "Get a real answer",
      line: "What is Macallan, and how is it made? Who’s the chef? What goes with the short rib? With Ask, guests get answers on hundreds of topics, and it knows your bar: your signatures, your ingredients, your people.",
    },
  ],
  deeperTitle: "Go Deeper Into Every Drink.",
  signoff: "neuraproof.ai",
} as const;

/** The demo drink shown in the product mock-ups (from the live site). */
export const DEMO = {
  appName: "NeuraProof Demo",
  category: "Cocktail",
  tab: "The Classics",
  chips: ["Bright & coastal", "Rich & spirit forward", "Tropical & exotic"],
  ribbon: "Bartender’s Special",
  name: "Apple Bottom Beets",
  description: "Smoky beet citrus spritz",
  tasteCues: ["Sweet", "Herbal"],
  spirit: "Mezcal",
  price: "$21",
  photo: "/product/apple-bottom-beets.jpg",
  ingredients: [
    "Amaro",
    "Aperol",
    "Beet Shrub",
    "Citrus",
    "Mezcal",
    "Soda",
    "Tarragon-Green Apple",
    "Yellow Chartreuse",
  ],
  featuredIngredient: {
    name: "Beet Shrub",
    image: "/product/beet-shrub.png",
    text: "A shrub is a fruit, sugar, and vinegar syrup that adds juicy sweetness and bright tang.",
  },
  /** Drafted from the ingredients and taste above, not client copy: to be confirmed. */
  howItsMade: "Shaken with citrus and beet shrub, then topped with soda.",
  whyThisDrink: "Smoky mezcal meets sweet beet, with bright citrus and a herbal finish.",
  /** Filled segments out of 3. */
  tasteProfile: [
    ["Sweet", 3],
    ["Sour", 2],
    ["Bitter", 2],
    ["Salty", 0],
    ["Spice", 0],
    ["Creamy", 0],
    ["Aromatic", 2],
    ["Herbal", 2],
  ] as [string, number][],
  /** The app's Tune screen for whisky. `picks`: the choices it steps through, one from each group. */
  tune: {
    title: "Tune the whisky list your way",
    groups: [
      { label: "Style", options: ["Single Malt", "Bourbon", "Rye", "Blended", "World"] },
      { label: "Country", options: ["Scotland", "USA", "Japan", "Ireland", "India", "Taiwan"] },
      { label: "Age", options: ["≤10", "12", "15", "18+"] },
      { label: "Approachability", options: ["Easy to Drink", "A Little Bolder", "Slow Sipper"] },
      { label: "Smoke", options: ["No smoke", "Light smoke", "Big smoke"] },
      { label: "Body", options: ["Light", "Medium", "Full"] },
    ],
    picks: [
      ["Single Malt", "Scotland", "12", "A Little Bolder", "Big smoke", "Full"],
      ["Bourbon", "USA", "≤10", "Easy to Drink", "No smoke", "Medium"],
      ["World", "Japan", "15", "Slow Sipper", "Light smoke", "Light"],
    ],
    hint: ["Tap Done to see", "best matches first"],
  },
  /** The kiosk's screen: Explore, on whisky. Sample drinks for the picture only. */
  whisky: {
    category: "Whisky",
    tab: "Single Malt",
    chips: ["Smoky", "Sherried", "Light & floral", "Rich & spiced"],
    list: [
      { name: "The Macallan 12", from: "Speyside, Scotland", taste: "Sherry oak, dried fruit", spirit: "Single malt", tint: "#a5521f", liked: true },
      { name: "Lagavulin 16", from: "Islay, Scotland", taste: "Peat smoke, sea salt", spirit: "Single malt", tint: "#b9772a", liked: false },
      { name: "Buffalo Trace", from: "Kentucky, USA", taste: "Vanilla, caramel", spirit: "Bourbon", tint: "#c06a24", liked: true },
      { name: "Redbreast 12", from: "Cork, Ireland", taste: "Spice, toasted nuts", spirit: "Pot still", tint: "#c98a3a", liked: false },
      { name: "Nikka From the Barrel", from: "Japan", taste: "Orchard fruit, oak", spirit: "Blended", tint: "#b5642a", liked: true },
      { name: "Rittenhouse Rye", from: "Kentucky, USA", taste: "Baking spice, cocoa", spirit: "Rye", tint: "#9c4a1c", liked: false },
    ],
  },
  ask: {
    title: ["Not sure", "what to drink?"],
    hint: "Try asking",
    query: "Something smoky with mezcal or bourbon",
    /** The app's Ask screen: what it suggests, and its empty box. */
    prompts: ["Refreshing citrus cocktail with gin or tequila", "Something smoky with mezcal or bourbon", "Sweet & fruity drink that’s easy to sip"],
    placeholder: "Start a new Ask...",
  },
};

export const LOCATION = {
  headline: ["Niles made silent movies.", "We’re making menus talk."],
  text: [
    "We’re from Niles, the small California town where Charlie Chaplin once lived, and filmed The Tramp in 1915.",
    "We love bars. The places where people meet, talk, laugh, stay too long and remember the night later. We like real people and real service, and we think software should stay in its lane.",
    "We’re early, but moving fast. We’ve been traveling, listening, testing and learning from people who care deeply about craft. Now we’re launching with a small group of bars, and we’d love yours to be one of them.",
  ],
  /** Under the headline, in black and white. */
  photo: {
    src: "/images/niles-1280.webp",
    srcSet: "/images/niles-800.webp 800w, /images/niles-1280.webp 1280w",
    alt: "The Niles Town sign, with the old railway station, a palm tree and the hills behind it",
    width: 1280,
    height: 934,
  },
};

export const HELLO = {
  headline: ["Ready for a menu", "that answers back?"],
  text: "Send us your menu. We’ll show you what it can do.",
};

/** The film's last sign, and the wording of the Say Hello buttons. */
export const FINAL_CTA = {
  lines: ["Are you ready", "to tell your"],
  accent: "STORY?",
  action: "Say Hello",
};

export const CONTACT = {
  modalTitle: "Say Hello",
  modalSub: "Tell us about your bar. We’d love to connect.",
  fields: {
    name: { label: "Name", placeholder: "Your name" },
    phone: { label: "Phone", placeholder: "Phone number" },
    email: { label: "Email", placeholder: "Email address" },
    instagram: { label: "Instagram", placeholder: "@yourhandle" },
    message: { label: "Message", placeholder: "How can we help?" },
  },
  submit: "Send Message",
  sending: "Sending...",
  successTitle: "Thank you.",
  successText: "Your message has been sent. We will be in touch shortly.",
  close: "Close",
  errors: {
    name: "Name is required",
    contact: "At least one contact method is required (Phone, Email, or Instagram)",
    email: "Please enter a valid email address",
    phone: "Please enter a valid phone number",
    messageRequired: "Message is required",
    messageShort: "Message must be at least 10 characters long",
    notConfigured: "EmailJS credentials are not configured. Please check the environment configuration.",
    generic: "Failed to send message. Please try again later.",
  },
};
