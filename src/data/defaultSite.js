import { makeImage } from "../lib/types";

export const DEFAULT_SITE_DATA = {
  version: 2,
  brand: {
    name: "DIXA",
    tagline: "Luxury · Style · Lifestyle Posts",
    logoMode: "dixa", // "dixa" | "wordmark" | "image"
    logoImage: makeImage("", "Brand Logo", { fit: "contain", aspect: "auto", widthPct: 100 }),
    ownerName: "Diya",
    location: "India",
    email: "thedixaclubofficial@gmail.com",
    instagramHandle: "@dixadiaries",
    instagramUrl: "https://instagram.com",
    bio: "A soft-glam lifestyle & editorial space exploring personal style, mindful living, curated posts, and everyday elegance — thoughtfully created by DIXA.",
    copyright: "© 2026 DIXA. All Rights Reserved.",
    socials: {
      instagram: "https://instagram.com",
      pinterest: "https://pinterest.com",
      facebook: "https://facebook.com",
      twitter: "https://x.com",
      youtube: "https://youtube.com",
    },
  },

  adminSettings: {
    passcode: "",
  },

  theme: {
    background: "#fff9fc",
    ink: "#15070c",
    muted: "#7a5869",
    border: "#ead4df",
    accent: "#ee91b9",
    accentDeep: "#db5c9d",
    gold: "#a6924e",
    lilac: "#d6ccd8",
    blush: "#fad8e8",
    plum: "#64384f",
    surface: "#fdf1f6",
    dark: "#2a1220",
    darkText: "#fff7fb",
    headingFont: "Bodoni Moda",
    bodyFont: "Cormorant Garamond",
    uiFont: "Montserrat",
    scriptFont: "Great Vibes",
    italicHeadings: false,
    bodySize: 19,
    lineHeight: 30,
    uiLetterSpacing: 1.8,
    containerWidth: 1080,
    backgroundTexture: "blush-silk",
    textureOpacity: 0.08,
    sideBorder: "pink-leopard",
    sideBorderWidth: 52,
  },

  paletteSwatches: [
    "#fdecf4",
    "#fcd6e4",
    "#f4c2d7",
    "#d6ccd8",
    "#c3b5c7",
    "#ecebef",
    "#fad8e8",
    "#ee91b9",
    "#db5c9d",
    "#a15f7b",
    "#64384f",
    "#15070c",
  ],

  customFonts: [],

  categories: [
    { id: "cat-lifestyle", slug: "lifestyle", name: "Lifestyle", description: "Mindful routines, soft glam aesthetics, and modern living essays." },
    { id: "cat-style", slug: "style", name: "Style", description: "Timeless silhouettes, pink-blush edits, and curated wardrobe notes." },
    { id: "cat-travel", slug: "travel", name: "Travel", description: "Dreamy getaways, boutique stays, and visual postcards." },
    { id: "cat-wellness", slug: "wellness", name: "Wellness", description: "Self-care rituals, glow skincare, and slow gentle mornings." },
    { id: "cat-gourmet", slug: "gourmet", name: "Gourmet", description: "Pretty recipes, brunch tablescapes, and comforting drinks." },
  ],

  topNav: [
    { id: "tnav-about", label: "About", to: "/about" },
    { id: "tnav-sub", label: "Subscription", to: "/subscription" },
    { id: "tnav-contact", label: "Contact", to: "/contact" },
  ],

  // Exact Page 3 Menu requirement: HOME, ABOUT, LIFESTYLE, POSTS, CONTACT, SUBSCRIPTION
  mainNav: [
    { id: "nav-home", label: "HOME", to: "/", children: [] },
    { id: "nav-about", label: "ABOUT", to: "/about", children: [] },
    {
      id: "nav-lifestyle",
      label: "LIFESTYLE",
      to: "/category/lifestyle",
      children: [
        { id: "nav-l-1", label: "Lifestyle", to: "/category/lifestyle" },
        { id: "nav-l-2", label: "Style", to: "/category/style" },
        { id: "nav-l-3", label: "Wellness", to: "/category/wellness" },
        { id: "nav-l-4", label: "Travel", to: "/category/travel" },
        { id: "nav-l-5", label: "Gourmet", to: "/category/gourmet" },
      ],
    },
    { id: "nav-posts", label: "POSTS", to: "/posts", children: [] },
    { id: "nav-contact", label: "CONTACT", to: "/contact", children: [] },
    { id: "nav-subscription", label: "SUBSCRIPTION", to: "/subscription", children: [] },
  ],

  posts: [
    {
      id: "post-1",
      slug: "soft-glam-blush-edit-season",
      title: "The Soft-Glam Blush & Plum Edit for Every Season",
      category: "style",
      date: "2026-12-22",
      author: "DIXA",
      readTime: "4 min read",
      featured: true,
      excerpt: "Blending pale rose mist, bubblegum pink shimmer, and deep espresso-plum accents into an effortlessly confident wardrobe.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=85",
        "Curated soft blush neutral wardrobe",
        { x: 50, y: 40, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-1-1",
          type: "paragraph",
          text: "Color tells a story before you ever say a word. Pairing airy blush pastels with grounded plum and warm antique gold creates that unmistakable balance — playful yet poised, feminine yet commanding.",
        },
        {
          id: "b-1-2",
          type: "heading",
          text: "Balance shimmer with classic silhouettes",
        },
        {
          id: "b-1-3",
          type: "paragraph",
          text: "Let one standout texture — a hint of leopard print, soft sparkle, or glossy satin — carry the moment against crisp ivory knits and tailored plaids.",
        },
        {
          id: "b-1-4",
          type: "quote",
          text: "Elegance shines brightest when you wear what makes you feel unmistakably yourself.",
          attribution: "DIXA",
        },
      ],
    },
    {
      id: "post-2",
      slug: "morning-rituals-that-spark-confidence",
      title: "Slow Morning Rituals That Spark Quiet Confidence",
      category: "wellness",
      date: "2026-12-16",
      author: "DIXA",
      readTime: "5 min read",
      featured: true,
      excerpt: "Five gentle habits — skincare, warm sunlight, handwritten pages, and unhurried coffee — to ground every day beautifully.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=85",
        "Quiet morning meditation pose",
        { x: 50, y: 50, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-2-1",
          type: "paragraph",
          text: "How you spend the first twenty minutes of your morning shapes the entire tone of your day. Give yourself a soft buffer before checking notifications.",
        },
      ],
    },
    {
      id: "post-3",
      slug: "art-of-creating-a-signature-moodboard",
      title: "How to Build a Signature Personal Moodboard",
      category: "lifestyle",
      date: "2026-12-10",
      author: "DIXA",
      readTime: "4 min read",
      featured: true,
      excerpt: "Collecting textures, blush palettes, inspiring quotes, and visual anchors that bring your creative identity to life.",
      coverImage: makeImage(
        "/assets/dixa-hero-banner.jpg",
        "Blush pink leopard with hibiscus flower",
        { x: 68, y: 38, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-3-1",
          type: "paragraph",
          text: "A great moodboard is your visual north star. Start with 2–3 core moods — a color strip, a signature print, and one hero portrait — then let everything on your website echo that world.",
        },
        {
          id: "b-3-2",
          type: "image",
          image: makeImage("/assets/dixa-mood-leopard.jpg", "Blush & plum leopard texture", { align: "center", widthPct: 75, aspect: "16/9", caption: "Signature blush-and-espresso leopard motif." }),
        },
      ],
    },
    {
      id: "post-4",
      slug: "perfect-green-smoothie-and-brunch-edit",
      title: "Pretty Weekend Brunch & Green Smoothie Edit",
      category: "gourmet",
      date: "2026-12-03",
      author: "DIXA",
      readTime: "3 min read",
      featured: false,
      excerpt: "Crisp pear, baby spinach, chilled almond milk, and berries plated simply for a sunlit Sunday table.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=1200&q=85",
        "Fresh smoothie glass",
        { x: 50, y: 45, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-4-1",
          type: "paragraph",
          text: "Blend chilled almond milk, organic spinach, ripe pear, and fresh lime for a bright, silky glass that looks as lovely as it tastes.",
        },
      ],
    },
    {
      id: "post-5",
      slug: "slow-weekend-guide-heritage-courtyards",
      title: "A Slow Weekend Escape Through Sunlit Courtyards",
      category: "travel",
      date: "2026-11-26",
      author: "DIXA",
      readTime: "6 min read",
      featured: false,
      excerpt: "Warm laterite walls, sandstone arches, café stops, and quiet corners made for unhurried wanderlust.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=85",
        "Sunlit heritage courtyard architecture",
        { x: 50, y: 50, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-5-1",
          type: "paragraph",
          text: "Nothing beats leaving space on your itinerary to simply wander, notice beautiful stone textures, and capture golden-hour portraits.",
        },
      ],
    },
    {
      id: "post-6",
      slug: "balancing-mind-body-and-creative-energy",
      title: "Simple Ways to Balance Mind, Body & Creative Spark",
      category: "lifestyle",
      date: "2026-11-18",
      author: "DIXA",
      readTime: "5 min read",
      featured: false,
      excerpt: "Small seasonal resets — journaling, gentle walks, soft playlists, and protecting your quiet evenings.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=85",
        "Calm botanical wellness aesthetic",
        { x: 50, y: 50, aspect: "card" }
      ),
      blocks: [
        {
          id: "b-6-1",
          type: "paragraph",
          text: "Protect one quiet evening every week solely for curiosity, skincare, music, and rest.",
        },
      ],
    },
  ],

  spotlight: [
    {
      id: "sp-1",
      title: "The Signature Blush & Leopard Mood",
      category: "Lifestyle",
      exclusive: true,
      link: "/post/art-of-creating-a-signature-moodboard",
      image: makeImage("/assets/dixa-mood-leopard.jpg", "Leopard texture", { aspect: "3/2" }),
    },
    {
      id: "sp-2",
      title: "Pink Shimmer & Everyday Glam",
      category: "Style",
      exclusive: true,
      link: "/post/soft-glam-blush-edit-season",
      image: makeImage("/assets/dixa-glitter-texture.jpg", "Pink glitter shimmer", { aspect: "3/2" }),
    },
    {
      id: "sp-3",
      title: "Join the DIXA Reader Club",
      category: "Subscription",
      exclusive: true,
      link: "/subscription",
      image: makeImage("/assets/dixa-hero-banner.jpg", "DIXA Club", { x: 65, y: 35, aspect: "3/2" }),
    },
    {
      id: "sp-4",
      title: "Sunlit Heritage Escapes",
      category: "Travel",
      exclusive: true,
      link: "/post/slow-weekend-guide-heritage-courtyards",
      image: makeImage("https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=85", "Heritage architecture", { aspect: "3/2" }),
    },
  ],

  instagram: [
    { id: "ig-1", caption: "Hibiscus & blush mood.", link: "https://instagram.com", image: makeImage("/assets/dixa-mood-cheetah.jpg", "Pink leopard mood", { x: 50, y: 35, aspect: "1/1" }) },
    { id: "ig-2", caption: "Signature leopard print.", link: "https://instagram.com", image: makeImage("/assets/dixa-mood-leopard.jpg", "Leopard print", { aspect: "1/1" }) },
    { id: "ig-3", caption: "Sparkle season energy.", link: "https://instagram.com", image: makeImage("/assets/dixa-mood-glitter.jpg", "Pink glitter collage", { aspect: "1/1" }) },
    { id: "ig-4", caption: "Afternoon light & neutral styling.", link: "https://instagram.com", image: makeImage("https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80", "Fashion portrait", { x: 50, y: 20, aspect: "1/1" }) },
    { id: "ig-5", caption: "Morning pages & fresh blooms.", link: "https://instagram.com", image: makeImage("https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=80", "Fresh white flowers", { aspect: "1/1" }) },
    { id: "ig-6", caption: "Slow coffee rituals.", link: "https://instagram.com", image: makeImage("https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80", "Coffee flatlay", { aspect: "1/1" }) },
  ],

  promoCards: [
    {
      id: "promo-1",
      title: "About Me",
      subtitle: "Meet the Voice Behind DIXA",
      link: "/about",
      image: makeImage("/assets/dixa-about.png", "About Me portrait", { x: 50, y: 25, aspect: "16/9" }),
    },
    {
      id: "promo-2",
      title: "Posts",
      subtitle: "Explore All Stories",
      link: "/posts",
      image: makeImage("/assets/dixa-mood-leopard.jpg", "Leopard editorial", { aspect: "16/9" }),
    },
    {
      id: "promo-3",
      title: "Subscribe",
      subtitle: "Plans & Exclusive Perks",
      link: "/subscription",
      image: makeImage("/assets/dixa-glitter-texture.jpg", "Pink glitter subscribe", { aspect: "16/9" }),
    },
  ],

  newsletter: {
    heading: "Subscribe To Our Newsletter",
    subheading: "Blush-tinted style edits, Sunday reflections, recipes & exclusive drops — delivered straight to your inbox.",
    buttonLabel: "Subscribe",
    placeholder: "Your email address",
    successMessage: "Welcome to DIXA! You're subscribed.",
  },

  subscriptionPage: {
    scriptEyebrow: "Membership",
    heading: "Pricing and plans",
    subheading: "Choose the DIXA experience that fits you best — from our free Sunday letter to full VIP editorial access.",
    currency: "₹",
    yearlyDiscountPct: 17,
    trustBadges: ["UPI QR payment only", "Exact plan amount locked", "Cancel anytime"],
    bannerTitle: "Curated beauty, style & lifestyle posts every Sunday",
    bannerSubtitle: "Upgrade, downgrade, or cancel anytime with one click.",
    plans: [
      {
        id: "plan-newsletter",
        name: "Dixa Newsletters",
        tagline: "Weekly editorial updates straight to your inbox",
        tone: "blush",
        popular: false,
        badge: "",
        monthlyPrice: 25,
        audienceLabel: "For newsletter readers",
        sliderTiers: [],
        ctaLabel: "Subscribe — ₹25/mo",
        ctaSubnote: "Pay exact amount via UPI QR · Cancel anytime",
        featuresHeading: "Included",
        features: [
          "Newsletters subscription",
        ],
      },
      {
        id: "plan-club",
        name: "The Dixa club",
        tagline: "For loyal readers & community members",
        tone: "pink",
        popular: true,
        badge: "Most popular",
        monthlyPrice: 370,
        audienceLabel: "Includes full Spotlight exclusivity",
        sliderTiers: [],
        ctaLabel: "Join The Dixa club",
        ctaSubnote: "Pay exact amount via UPI QR · Cancel anytime",
        featuresHeading: "Included",
        features: [
          "Community membership",
          "Newsletters subscription",
          "Spotlight exclusivity",
          "Online mail club membership",
        ],
      },
      {
        id: "plan-diamond",
        name: "Diamond Dixa club",
        tagline: "The complete premium DIXA experience",
        tone: "lilac",
        popular: false,
        badge: "Premium",
        monthlyPrice: 750,
        audienceLabel: "Premium community & mail club access",
        sliderTiers: [],
        ctaLabel: "Join Diamond Dixa club",
        ctaSubnote: "Pay exact amount via UPI QR · Cancel anytime",
        featuresHeading: "Included",
        features: [
          "Premium community membership",
          "Newsletters subscription",
          "Spotlight exclusivity",
          "Premium mail club membership",
        ],
      },
    ],
  },

  homeSections: [
    {
      id: "sec-hero",
      type: "hero",
      enabled: true,
      data: {
        eyebrow: "Welcome to DIXA",
        title: "Soft Glam, Bold Stories & Everyday Magic",
        subtitle: "Personal style, mindful diaries, curated moodboards & modern lifestyle inspiration.",
        ctaLabel: "Explore Posts",
        ctaLink: "/posts",
        overlayOpacity: 8,
        showTextOverlay: true,
        textAlign: "left",
        height: 490,
        image: makeImage(
          "/assets/dixa-hero-banner.jpg",
          "White and pink spotted leopard wearing hibiscus flower on blush background",
          { x: 65, y: 38, aspect: "banner" }
        ),
      },
    },
    {
      id: "sec-menu-showcase",
      type: "menu-showcase",
      enabled: true,
      data: {
        scriptHeading: "Menu",
      },
    },
    {
      id: "sec-grid",
      type: "post-grid",
      enabled: true,
      data: {
        heading: "Latest Diaries",
        subheading: "Fresh style edits, lifestyle reflections, wellness & visual inspiration.",
        columns: 3,
        postsPerPage: 6,
        categoryFilter: "all",
        showExcerpt: true,
        showMeta: true,
        showShare: true,
        showPagination: true,
      },
    },
    {
      id: "sec-spotlight",
      type: "spotlight",
      enabled: true,
      data: {
        heading: "Spotlight",
        visibleCount: 3,
        showExclusiveBar: true,
        exclusiveEyebrow: "Subscription Exclusive",
        exclusiveTitle: "Unlock Members-Only Spotlight Posts",
        exclusiveSubtitle: "Get full access to private style edits, beauty notes & early releases with a DIXA subscription.",
        exclusiveCtaLabel: "View Subscription Plans",
      },
    },
    {
      id: "sec-instagram",
      type: "instagram",
      enabled: true,
      data: {
        heading: "Instagram",
        columns: 6,
        showHandle: true,
      },
    },
    {
      id: "sec-promos",
      type: "promo-strip",
      enabled: true,
      data: {
        columns: 3,
      },
    },
  ],

  aboutPage: {
    scriptTitle: "About",
    serifTitle: "Me",
    eyebrow: "Behind DIXA",
    title: "About Me",
    lead: "Welcome to DIXA — a soft, expressive corner of the internet where blush aesthetics, bold confidence, everyday fashion, and honest reflections live side by side.",
    portrait: makeImage(
      "/assets/dixa-about.png",
      "Portrait against rustic stone wall",
      { x: 52, y: 26, aspect: "4/5" }
    ),
    paragraphs: [
      "I started sharing posts here to celebrate personal style, mindful routines, favorite cafés, and the tiny glamorous details that turn ordinary days into lasting memories.",
      "Whether you are here for visual moodboards, lifestyle diaries, honest essays, or creative inspiration, I hope this space feels warm, stylish, and unmistakably real.",
    ],
    quote: "Be soft enough to enjoy the little things, and bold enough to stand out in your own way.",
    highlights: [
      { id: "hl-1", label: "Aesthetic", value: "Blush Glam" },
      { id: "hl-2", label: "Diaries", value: "Weekly" },
      { id: "hl-3", label: "Pillars", value: "5" },
      { id: "hl-4", label: "Club Tiers", value: "3" },
    ],
    pressLabel: "Signature Themes",
    pressNames: ["Lifestyle", "Personal Style", "Moodboards", "Wellness"],
  },

  contactPage: {
    eyebrow: "Say Hello",
    title: "Contact & Collaborations",
    lead: "For brand collaborations, editorial features, creative partnerships, or simply to say hi — drop a note below.",
    email: "thedixaclubofficial@gmail.com",
    location: "India",
    responseTime: "Replies within 2 business days",
    image: makeImage(
      "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=85",
      "Clean creative studio desk",
      { aspect: "4/3" }
    ),
  },

  customPages: [],

  mediaLibrary: [
    makeImage("/assets/dixa-hero-banner.jpg", "DIXA Pink Leopard Hero"),
    makeImage("/assets/dixa-about.png", "About Me Portrait"),
    makeImage("/assets/dixa-mood-cheetah.jpg", "Moodboard Pink Cheetah"),
    makeImage("/assets/dixa-mood-leopard.jpg", "Moodboard Leopard Texture"),
    makeImage("/assets/dixa-mood-glitter.jpg", "Moodboard Glitter Collage"),
    makeImage("/assets/dixa-glitter-texture.jpg", "Pink Glitter Shimmer"),
  ],
};
