export function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || uid("item");
}

export function makeImage(src, alt = "", overrides = {}) {
  return {
    src: src || "",
    alt,
    x: 50,
    y: 50,
    zoom: 100,
    rotate: 0,
    fit: "cover",
    aspect: "auto",
    align: "center",
    widthPct: 100,
    radius: 0,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    caption: "",
    ...overrides,
  };
}

export function normalizeImage(img, fallbackAlt = "") {
  if (!img) return makeImage("", fallbackAlt);
  if (typeof img === "string") return makeImage(img, fallbackAlt);
  return makeImage(img.src, img.alt ?? fallbackAlt, img);
}

export function getImageFilter(img) {
  const b = img.brightness ?? 100;
  const c = img.contrast ?? 100;
  const s = img.saturate ?? 100;
  const g = img.grayscale ?? 0;
  const sep = img.sepia ?? 0;
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%) grayscale(${g}%) sepia(${sep}%)`;
}

export function getAspectStyle(aspect, defaultAspect = undefined) {
  const map = {
    auto: defaultAspect,
    "16/9": "16 / 9",
    "3/2": "3 / 2",
    "4/3": "4 / 3",
    "4/5": "4 / 5",
    "1/1": "1 / 1",
    "21/9": "21 / 9",
    banner: "1050 / 480",
    card: "370 / 256",
  };
  return map[aspect] !== undefined ? map[aspect] : defaultAspect;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function moveItem(arr, fromIndex, toIndex) {
  const list = [...arr];
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const [moved] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, moved);
  return list;
}

export function safeHref(url, fallback = "#") {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("#")) return trimmed;
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  return fallback;
}

export function safeImageSrc(src) {
  if (!src || typeof src !== "string") return "";
  const trimmed = src.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  return "";
}

export const SECTION_TYPE_LABELS = {
  hero: "Hero Banner",
  "menu-showcase": "Staggered Editorial Menu",
  "post-grid": "Editorial Post Grid",
  spotlight: "Spotlight Carousel",
  instagram: "Instagram Gallery",
  "promo-strip": "3-Card Promo Strip",
  newsletter: "Newsletter Signup",
  split: "Text + Image Split",
  banner: "Full Photo Banner",
  quote: "Editorial Quote Band",
  "rich-text": "Rich Essay / Text",
  gallery: "Custom Photo Gallery",
};
