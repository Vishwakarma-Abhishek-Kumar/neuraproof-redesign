/**
 * All site copy lives here, verbatim from the current neuraproof.ai
 * (see docs/content-inventory.md). Components only arrange it.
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
  | "what-we-are-making"
  | "the-product"
  | "where-we-are"
  | "contact";

/** Navigation — the live site's links, plus "The Product" (its "See the Product" pill). `scene` is the reel's scene number. */
export const NAV_LINKS: { id: SectionId; label: string; scene: string; note: string }[] = [
  { id: "our-story", label: "Our Story", scene: "01", note: "We love bars." },
  { id: "where-things-break", label: "Where Things Break", scene: "02", note: "That is a missed moment." },
  { id: "what-we-are-making", label: "What We’re Making", scene: "03", note: "Not robotic." },
  { id: "the-product", label: "The Product", scene: "04", note: "Explore · Guide · Clarify" },
  { id: "where-we-are", label: "Where We Are", scene: "05", note: "Niles, California" },
  { id: "contact", label: "Contact", scene: "", note: EMAIL },
];

export const HERO = {
  eyebrow: "Real bars. Real people. Real conversations.",
  lines: ["We help Bars", "tell their"],
  accent: "STORY",
  support: "Not replacing the bartender. Supporting the craft.",
  primaryCta: { label: "See how it works", href: "#the-product" },
  badge: "We help bars tell their story",
};

/** The live marquee strip, in order. */
export const PHILOSOPHY = [
  "Real bars.",
  "Real people.",
  "Real conversations.",
  "Not replacing the bartender.",
  "Supporting the craft.",
  "More discovery.",
  "Better choices.",
  "Less confusion.",
  "The analog world, elevated.",
  "We help Bars tell their story.",
];

export const STORY = {
  title: "Our Story",
  opening: "We love bars. Not just cocktails. Not just food.",
  openingAccent: "Bars!",
  places: "The places where people meet, talk, laugh, stay too long, and remember the night later.",
  analog: [
    "We like the analog world. We like real people, real service, real conversations.",
    "We are not trying to replace that with screens.",
    "But we also know software can help when it stays in its lane.",
  ],
  building: "That is what we are building.",
  bridge: "A better bridge between the guest and the drink.",
};

/** Where Things Break — each entry is one beat of the scroll story. */
export const PROBLEM = {
  title: "Where Things Break",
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

export const MAKING = {
  title: "What We’re Making",
  intro: "We are building a better way for guests to find the right drink.",
  personal: "The experience should still feel personal.",
  personalAccent: "Not robotic.",
  audiences: [
    { key: "guests", who: "Guests", line: "It means less guessing and more confidence." },
    {
      key: "staff",
      who: "Staff",
      line: "It means less time decoding the menu from scratch, and more time guiding the conversation.",
    },
    { key: "bars", who: "Bars", line: "It means more of the program gets seen, understood, and ordered." },
    { key: "brands", who: "Brands", line: "It creates a clearer path from awareness to actual trial." },
  ],
} as const;

export const PRODUCT = {
  brand: "NeuraProof",
  tagline: "We help bars tell their story.",
  pillars: ["Explore", "Guide", "Clarify"],
  title: "Help Guests Discover",
  titleAccent: "What to Order.",
  lede: "NeuraProof helps guests explore the menu, understand what’s in a drink, and get guided recommendations—while supporting your bar’s hospitality and showcasing your craft.",
  callouts: [
    { target: "name", label: "Clear drink descriptor" },
    { target: "taste", label: "Taste cues at a glance" },
    { target: "ribbon", label: "Featured item / promotion potential" },
    { target: "drink", label: "Beautiful visual presentation" },
    { target: "price", label: "Price visibility" },
    { target: "spirit", label: "Spirit / category clarity" },
  ],
  values: [
    {
      icon: "guests",
      title: "Guide Guests to Drinks They’ll Enjoy",
      line: "Personalized recommendations create confident choices and a better guest experience.",
    },
    {
      icon: "craft",
      title: "Showcase Your Craft and Menu Story",
      line: "Highlight your ingredients, techniques, and signature drinks with rich, engaging content.",
    },
    {
      icon: "hospitality",
      title: "Support Hospitality, Not Replace It",
      line: "Give guests the knowledge to start better conversations with your bartenders.",
    },
  ],
  ways: {
    title: "Three Ways to Discover",
    titleAccent: "A Better Drink Experience.",
    lede: "Give every guest a path to find the right drink—whether they want to browse, refine by preference, or just ask.",
    items: [
      {
        key: "explore",
        title: "Explore",
        sub: "Browse the menu",
        line: "A visual, intuitive way to explore your full menu—from cocktails to whiskey, spirits, wine, and food.",
      },
      {
        key: "tune",
        title: "Tune",
        sub: "Refine by taste and style",
        line: "Narrow choices by style, origin, flavor profile, and more—perfect for both curious guests and seasoned enthusiasts.",
      },
      {
        key: "ask",
        title: "Ask",
        sub: "Use natural language",
        line: "Guests can simply describe what they’re in the mood for and get tailored recommendations in their own words.",
      },
    ],
  },
  deeper: {
    title: "Go Deeper Into Every Drink.",
    lede: "Rich details and ingredient insights turn an interesting menu into an engaging story.",
  },
  operate: {
    title: "Built for the Way Bars Operate.",
    lede: "Keep your menu fresh, flexible, and in sync with your service.",
    items: [
      { icon: "updates", title: "Real-Time Updates", line: "Change items, pricing, and availability instantly." },
      { icon: "menus", title: "Custom Menus", line: "Create tailored menus for events, tastings, or seasonal offerings." },
      {
        icon: "highlight",
        title: "Highlight Items",
        line: "Feature specials, signature drinks, or selected items to drive discovery.",
      },
    ],
  },
  signoff: "neuraproof.ai",
} as const;

/** The demo drink shown in the product mock-ups (from the live site). */
export const DEMO = {
  appName: "NeuraProof Demo",
  category: "Cocktail",
  tab: "The Classics",
  chips: ["Bright & coastal", "Rich & spirit forward", "Tropical & exotic"],
  ribbon: "Chief’s Special",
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
  origin: { before: "We’re from ", place: "Niles", after: ", a small town in California where Charlie Chaplin once lived." },
  early: "We are early, but moving fast.",
  journey: "We have been traveling, listening, testing, and learning from people who care deeply about craft and hospitality.",
  journeySteps: ["Traveling", "Listening", "Testing", "Learning"],
  launching: "We are launching with a small group of world-class bars around the world.",
  people: "We want to work with people who care about the guest experience and care about the craft.",
};

export const FINAL_CTA = {
  lines: ["Are you ready", "to tell your"],
  accent: "STORY?",
  action: "Say Hello",
};

export const CONTACT = {
  heading: "Say hello. Cheers.",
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
