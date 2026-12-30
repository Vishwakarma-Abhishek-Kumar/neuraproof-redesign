/**
 * All site copy lives here, verbatim from the current neuraproof.ai, except
 * Our Story, Where Things Break, What Your Bar Gains, Fits Your Room, Where We Are and Say Hello, whose copy is newer
 * (see docs/content-inventory.md, 5.2, 5.4 and 5.5). Components only arrange it.
 * Do not add claims, numbers, features or testimonials that are not in the inventory.
 */

export const EMAIL = "hello@NeuraProof.ai";

export const COMPANY = {
  name: "NeuraProof",
  venture: "NeuraProof, an AceRoute venture",
  url: "https://www.neuraproof.ai",
};

export type SectionId =
  | "hero"
  | "our-story"
  | "where-things-break"
  | "the-product"
  | "how-it-works"
  | "your-room"
  | "where-we-are"
  | "contact";

/** Navigation. `scene` is the reel's scene number. */
export const NAV_LINKS: { id: SectionId; label: string; scene: string; note: string }[] = [
  { id: "our-story", label: "Our Story", scene: "01", note: "We love bars." },
  { id: "where-things-break", label: "Where Things Break", scene: "02", note: "Then the guest opens the menu." },
  { id: "the-product", label: "What Your Bar Gains", scene: "03", note: "Less guessing. More confidence." },
  { id: "your-room", label: "Fits Your Room", scene: "04", note: "Your room. Your rules." },
  { id: "where-we-are", label: "Where We Are", scene: "05", note: "Niles, California" },
  { id: "contact", label: "Contact", scene: "06", note: EMAIL },
];

export const HERO = {
  eyebrow: "Real bars. Real people. Real conversations.",
  lines: ["We help Bars", "tell their"],
  accent: "STORY",
  support: "Not replacing the bartender. Supporting the craft.",
  primaryCta: { label: "See how it works", href: "#the-product" },
  badge: "We help bars tell their story",
};

/** The scrolling strip under Our Story, in order. */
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
  title: "Our Story",
  brandLine: "We help bars tell their story.",
  headline: ["The menu that", "answers back."],
  hook: "Guests ask. Your menu knows.",
  body: "NeuraProof guides every guest to a drink they’ll love, even when your bartender is three deep.",
  howCta: "See how it works",
  helloCta: "Say hello",
  /** Spoken in the film (see ride/script), not in the section. */
  opening: "We love bars. Not just cocktails. Not just food.",
  openingAccent: "Bars!",
  places: "The places where people meet, talk, laugh, stay too long, and remember the night later.",
};

export const PROBLEM = {
  title: "Where Things Break",
  headline: ["Bars have never been better.", "Then the guest opens the menu."],
  intro:
    "Beautiful rooms. Serious cocktail programs. Months of R&D behind every drink. And the guest orders the usual, because it’s the one thing they recognize.",
  photo: {
    src: "https://images.unsplash.com/photo-1551024709-8f23befc6f87",
    alt: "Three cocktails in a row on a wooden bar, garnished with cherry, mint, lime and dragon fruit.",
  },
  gaps: [
    {
      key: "time",
      title: "The time gap",
      text: "A guest stays two hours and gets a few minutes with your bartender. The rest of the time, your bartender is shaking, pouring and closing tabs. The guest has a question, sees how busy it is and doesn’t ask. So the drink you’re proudest of never gets explained, and never gets ordered.",
      proof: [
        "Those minutes with your bartender matter:",
        "63%",
        "of consumers who already know what they want say a bartender’s recommendation can change their mind.",
      ],
    },
    {
      key: "menu",
      title: "The menu gap",
      text: "Paper can tell your story. It can’t tell it to each guest. A PDF is the same page on a smaller screen, and a website can’t say what’s like a Negroni, but lighter. Keep your printed menu. Give guests something it can’t do.",
    },
    {
      key: "money",
      title: "The money gap",
      text: "Your menu doesn’t know which keg needs to move, which bottle is already open or what you’re featuring this week. So it sells everything the same way, every night.",
    },
  ],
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

/** What Your Bar Gains: the product, told as what it does for guests, then for the bar. */
export const GAINS = {
  title: "What Your Bar Gains",
  discover: {
    headline: ["Help guests discover", "what to order"],
    hook: "Less guessing. More confidence.",
    text: "Guests see what’s in a drink, what makes it different and why it might be for them.",
  },
  waysTitle: ["Three ways to find", "the right drink"],
  chatbot: ["A general chatbot knows whisky.", "Ask knows which whiskies you’re pouring tonight."],
  guestProof: { figure: "81%", text: "of diners who had knowingly used AI at a restaurant rated it positively." },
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
        line: "If Ask doesn’t know, it says so. Then it finds the answer overnight, ready for the next guest.",
      },
      {
        icon: "current",
        title: "Always current",
        line: "Change items, prices and availability instantly. Build a menu for one event or one season.",
      },
      {
        icon: "promotion",
        title: "Promotion Manager",
        line: "Choose the drinks and the dates. Your feature moves up the menu, then steps back when it’s over.",
      },
      {
        icon: "yield",
        title: "Yield Manager",
        line: "Give priority to the keg or bottle that’s already open, while it’s at its best.",
      },
    ],
  },
  barProof: { figure: "58%", text: "of consumers are likely to pay extra for a better-quality drink." },
  example: {
    label: "Example",
    text: "Say you serve 100 guests a night. If 1 in 10 chooses a drink that costs $4 more, that’s about",
    figure: "$14,600 a year",
    after: "in added sales.",
  },
} as const;

export const ROOM = {
  title: "Fits Your Room",
  headline: ["Your room.", "Your rules."],
  intro: "NeuraProof stays in the background until a guest wants it.",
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
    kioskAsk: "Ask about our kiosk.",
  },
  integrations: {
    title: "Works with what you have",
    text: "Integrations are planned for Oracle MICROS Simphony, Toast and Shiji Infrasys, so guests can go from discovering a drink to ordering it.",
    payments: "Payments stay with you.",
  },
} as const;

/** The callouts and the three ways are shared by the film and What Your Bar Gains; the rest is spoken in the film only. */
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
      line: "What is Macallan, and how is it made? Who’s the chef? What goes with the short rib? Ask knows hundreds of topics, and it knows your bar: your signatures, your ingredients, your people.",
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
  tune: {
    title: "Tune the menu",
    groups: [
      { label: "Style", options: ["Bourbon", "Rye", "Single Malt"], selected: "Single Malt" },
      { label: "Region", options: ["Islay", "Kentucky", "Lowlands"], selected: "Islay" },
    ],
  },
  ask: {
    title: ["Not sure", "what to drink?"],
    hint: "Try asking",
    query: "Something smoky with mezcal or bourbon",
  },
};

export const LOCATION = {
  title: "Where We Are",
  headline: ["Niles made silent movies.", "We’re making menus talk."],
  origin: "We’re from Niles, a small town in California where Charlie Chaplin once lived.",
  love: "We love bars. The places where people meet, talk, laugh, stay too long and remember the night later. We like real people and real service, and we think software should stay in its lane.",
  early: "We’re early, but moving fast. We’ve been traveling, listening, testing and learning from people who care deeply about craft.",
  launching: "Now we’re launching with a small group of world-class bars.",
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
  title: "Say Hello",
  headline: ["Ready for a menu", "that answers back?"],
  proof: { before: "Your guests already ask AI where to go: ", stat: "22%", after: " of US consumers have used it to help choose a restaurant. Give them something worth asking when they arrive." },
  start: "Start with one bar and one menu. Send us yours, and we’ll show you what it can do.",
  action: "Say hello",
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
