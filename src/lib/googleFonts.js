export const CURATED_FONTS = {
  editorial: [
    { name: "Bodoni Moda", label: "Bodoni Moda (DIXA Menu Classic)" },
    { name: "Cormorant Garamond", label: "Cormorant Garamond (DIXA Body)" },
    { name: "Suranna", label: "Suranna (Urban Diaries Classic)" },
    { name: "Playfair Display", label: "Playfair Display" },
    { name: "Cinzel", label: "Cinzel" },
    { name: "DM Serif Display", label: "DM Serif Display" },
    { name: "Libre Baskerville", label: "Libre Baskerville" },
    { name: "Lora", label: "Lora" },
    { name: "Merriweather", label: "Merriweather" },
    { name: "Prata", label: "Prata" },
    { name: "EB Garamond", label: "EB Garamond" },
    { name: "Fraunces", label: "Fraunces" },
  ],
  script: [
    { name: "Great Vibes", label: "Great Vibes (DIXA Gold Script)" },
    { name: "Alex Brush", label: "Alex Brush" },
    { name: "Pinyon Script", label: "Pinyon Script" },
    { name: "Allura", label: "Allura" },
    { name: "Parisienne", label: "Parisienne" },
  ],
  ui: [
    { name: "Montserrat", label: "Montserrat (DIXA Clean Sans)" },
    { name: "Michroma", label: "Michroma (Urban Diaries Classic)" },
    { name: "Plus Jakarta Sans", label: "Plus Jakarta Sans" },
    { name: "Inter", label: "Inter" },
    { name: "Space Grotesk", label: "Space Grotesk" },
    { name: "Tenor Sans", label: "Tenor Sans" },
    { name: "Jost", label: "Jost" },
    { name: "Raleway", label: "Raleway" },
    { name: "Syne", label: "Syne" },
    { name: "DM Sans", label: "DM Sans" },
  ],
};

export const BACKGROUND_TEXTURES = [
  { id: "blush-silk", label: "Blush Silk Glow (Default)" },
  { id: "blush-leopard", label: "Plum & Blush Leopard Watermark" },
  { id: "pink-glitter", label: "Pink Glitter Shimmer" },
  { id: "mood-collage", label: "Glam Pink Leopard Collage" },
  { id: "none", label: "Solid Pure Background" },
];

export const SIDE_BORDERS = [
  { id: "pink-leopard", label: "Hot Pink Leopard Print (Default)" },
  { id: "espresso-leopard", label: "Espresso & Blush Leopard" },
  { id: "mood-glitter", label: "Glam Pink Leopard Collage" },
  { id: "pink-glitter", label: "Pink Glitter Shimmer" },
  { id: "none", label: "No Side Borders" },
];

const loadedGoogleFamilies = new Set([
  "Suranna",
  "Michroma",
  "Bodoni Moda",
  "Cormorant Garamond",
  "Great Vibes",
  "Montserrat",
]);
const loadedCustomFontKeys = new Set();

export function loadGoogleFont(family) {
  if (!family || typeof document === "undefined") return;
  const clean = family.trim();
  if (!clean || loadedGoogleFamilies.has(clean)) return;

  const id = `gfont-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  if (document.getElementById(id)) {
    loadedGoogleFamilies.add(clean);
    return;
  }

  const encoded = encodeURIComponent(clean).replace(/%20/g, "+");
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap`;
  document.head.appendChild(link);
  loadedGoogleFamilies.add(clean);
}

export function registerCustomFontFace(fontObj) {
  if (!fontObj?.family || !fontObj?.dataUrl || typeof document === "undefined") return;
  const key = `${fontObj.family}::${fontObj.id || ""}`;
  if (loadedCustomFontKeys.has(key)) return;

  const styleId = `cfont-${fontObj.id || fontObj.family.replace(/[^a-z0-9]+/gi, "-")}`;
  let styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  const format = detectFontFormat(fontObj.fileName || fontObj.dataUrl);
  styleEl.textContent = `
    @font-face {
      font-family: "${fontObj.family.replace(/"/g, "")}";
      src: url("${fontObj.dataUrl}") format("${format}");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
  `;
  loadedCustomFontKeys.add(key);
}

function detectFontFormat(nameOrUrl = "") {
  const lower = nameOrUrl.toLowerCase();
  if (lower.includes("woff2")) return "woff2";
  if (lower.includes("woff")) return "woff";
  if (lower.includes("otf") || lower.includes("opentype")) return "opentype";
  return "truetype";
}

export function applyThemeToDocument(theme, customFonts = []) {
  if (!theme || typeof document === "undefined") return;
  const root = document.documentElement;

  const customNames = new Set((customFonts || []).map((f) => f.family));
  for (const cf of customFonts || []) {
    registerCustomFontFace(cf);
  }

  if (theme.headingFont && !customNames.has(theme.headingFont)) loadGoogleFont(theme.headingFont);
  if (theme.bodyFont && !customNames.has(theme.bodyFont)) loadGoogleFont(theme.bodyFont);
  if (theme.uiFont && !customNames.has(theme.uiFont)) loadGoogleFont(theme.uiFont);
  if (theme.scriptFont && !customNames.has(theme.scriptFont)) loadGoogleFont(theme.scriptFont);

  root.style.setProperty("--color-bg", theme.background || "#fff9fc");
  root.style.setProperty("--color-ink", theme.ink || "#15070c");
  root.style.setProperty("--color-muted", theme.muted || "#7a5869");
  root.style.setProperty("--color-border", theme.border || "#ead4df");
  root.style.setProperty("--color-accent", theme.accent || "#ee91b9");
  root.style.setProperty("--color-accent-deep", theme.accentDeep || "#db5c9d");
  root.style.setProperty("--color-gold", theme.gold || "#a6924e");
  root.style.setProperty("--color-lilac", theme.lilac || "#d6ccd8");
  root.style.setProperty("--color-blush", theme.blush || "#fad8e8");
  root.style.setProperty("--color-plum", theme.plum || "#64384f");
  root.style.setProperty("--color-surface", theme.surface || "#fdf1f6");
  root.style.setProperty("--color-dark", theme.dark || "#2a1220");
  root.style.setProperty("--color-dark-text", theme.darkText || "#fff7fb");
  root.style.setProperty("--font-heading", `"${theme.headingFont || "Bodoni Moda"}"`);
  root.style.setProperty("--font-body", `"${theme.bodyFont || "Cormorant Garamond"}"`);
  root.style.setProperty("--font-ui", `"${theme.uiFont || "Montserrat"}"`);
  root.style.setProperty("--font-script", `"${theme.scriptFont || "Great Vibes"}"`);
  root.style.setProperty("--heading-style", theme.italicHeadings ? "italic" : "normal");
  root.style.setProperty("--body-font-size", `${theme.bodySize || 19}px`);
  root.style.setProperty("--body-line-height", `${theme.lineHeight || 30}px`);
  root.style.setProperty("--ui-letter-spacing", `${theme.uiLetterSpacing ?? 1.8}px`);
  root.style.setProperty("--container-width", `${theme.containerWidth || 1080}px`);
  root.style.setProperty("--texture-opacity", String(theme.textureOpacity ?? 0.08));
  root.style.setProperty("--side-border-width", `${theme.sideBorder === "none" ? 0 : (theme.sideBorderWidth ?? 52)}px`);
}
