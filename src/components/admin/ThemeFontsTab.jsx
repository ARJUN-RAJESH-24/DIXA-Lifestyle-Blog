import React, { useRef, useState } from "react";
import { Palette, Plus, Trash2, Upload, Type } from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { BACKGROUND_TEXTURES, CURATED_FONTS, SIDE_BORDERS, loadGoogleFont, registerCustomFontFace } from "../../lib/googleFonts";
import { readFileAsDataUrl } from "../../lib/storage";
import { uid } from "../../lib/types";

const THEME_PRESETS = [
  {
    id: "dixa",
    name: "DIXA Blush & Plum",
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
      backgroundTexture: "blush-silk",
      textureOpacity: 0.08,
    },
  },
  {
    id: "classic",
    name: "Urban Diaries Classic",
    theme: {
      background: "#ffffff",
      ink: "#000000",
      muted: "#585b61",
      border: "#cdcdcd",
      accent: "#ffcc0d",
      accentDeep: "#d9a900",
      gold: "#a6924e",
      surface: "#f8f8f8",
      dark: "#1a1a1a",
      darkText: "#ffffff",
      headingFont: "Suranna",
      bodyFont: "Suranna",
      uiFont: "Michroma",
      scriptFont: "Great Vibes",
      italicHeadings: true,
      backgroundTexture: "none",
      textureOpacity: 0.05,
    },
  },
  {
    id: "glitter",
    name: "DIXA Leopard Glam",
    theme: {
      background: "#fdf2f7",
      ink: "#15070c",
      muted: "#6e475c",
      border: "#e8bfd3",
      accent: "#db5c9d",
      accentDeep: "#a15f7b",
      gold: "#a6924e",
      surface: "#fad8e8",
      dark: "#64384f",
      darkText: "#fff7fb",
      headingFont: "Bodoni Moda",
      bodyFont: "Cormorant Garamond",
      uiFont: "Montserrat",
      scriptFont: "Great Vibes",
      italicHeadings: false,
      backgroundTexture: "blush-leopard",
      textureOpacity: 0.07,
    },
  },
  {
    id: "ivory",
    name: "Warm Ivory & Gold",
    theme: {
      background: "#fbf8f3",
      ink: "#1c1917",
      muted: "#6b6258",
      border: "#dfd6c9",
      accent: "#c5a059",
      accentDeep: "#a6924e",
      gold: "#a6924e",
      surface: "#f3eee6",
      dark: "#26211c",
      darkText: "#fbf8f3",
      headingFont: "Cormorant Garamond",
      bodyFont: "Lora",
      uiFont: "Montserrat",
      scriptFont: "Great Vibes",
      italicHeadings: true,
      backgroundTexture: "none",
      textureOpacity: 0.06,
    },
  },
];

export default function ThemeFontsTab() {
  const { site, updateSite } = useSite();
  const [customGFont, setCustomGFont] = useState("");
  const [uploadingFont, setUploadingFont] = useState(false);
  const fontFileRef = useRef(null);
  const t = site.theme || {};
  const customFonts = site.customFonts || [];

  const patchTheme = (patch) =>
    updateSite((p) => ({ ...p, theme: { ...p.theme, ...patch } }));

  const handleLoadGoogleFont = () => {
    const clean = customGFont.trim();
    if (!clean) return;
    loadGoogleFont(clean);
    patchTheme({ headingFont: clean });
    setCustomGFont("");
  };

  const handleFontUpload = async (file) => {
    if (!file) return;
    setUploadingFont(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const family = file.name.replace(/\.(ttf|otf|woff2?)$/i, "").replace(/[-_]+/g, " ").trim() || "CustomFont";
      const fontObj = { id: uid("font"), family, fileName: file.name, dataUrl };
      registerCustomFontFace(fontObj);
      updateSite((p) => ({
        ...p,
        customFonts: [...(p.customFonts || []), fontObj],
        theme: { ...p.theme, headingFont: family },
      }));
    } finally {
      setUploadingFont(false);
    }
  };

  const allHeadingOptions = [
    ...customFonts.map((f) => ({ name: f.family, label: `${f.family} (Custom Upload)` })),
    ...CURATED_FONTS.editorial,
    ...CURATED_FONTS.ui,
  ];
  const allUiOptions = [
    ...customFonts.map((f) => ({ name: f.family, label: `${f.family} (Custom Upload)` })),
    ...CURATED_FONTS.ui,
    ...CURATED_FONTS.editorial,
  ];

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Live Specimen Preview */}
      <div
        className="border border-zinc-200 rounded p-8 text-center transition-colors"
        style={{ backgroundColor: t.background || "#fff", color: t.ink || "#000" }}
      >
        <div
          className="uppercase mb-2"
          style={{
            fontFamily: `"${t.uiFont || "Michroma"}", sans-serif`,
            fontSize: 9.5,
            letterSpacing: `${t.uiLetterSpacing ?? 1.5}px`,
            color: t.muted || "#585b61",
          }}
        >
          Live Typography &amp; Palette Specimen
        </div>
        <h2
          style={{
            fontFamily: `"${t.headingFont || "Suranna"}", Georgia, serif`,
            fontStyle: t.italicHeadings === false ? "normal" : "italic",
            fontSize: 42,
            lineHeight: 1.15,
          }}
        >
          {site.brand?.name || "Diya's Diaries"}
        </h2>
        <p
          className="max-w-[560px] mx-auto mt-3"
          style={{
            fontFamily: `"${t.bodyFont || "Suranna"}", Georgia, serif`,
            fontSize: `${t.bodySize || 18}px`,
            lineHeight: `${t.lineHeight || 28}px`,
            color: t.muted || "#585b61",
          }}
        >
          Soft morning light, intentional wardrobes, and stories composed like a timeless print magazine.
        </p>
        <span
          className="inline-block mt-5 px-6 py-2.5 uppercase"
          style={{
            backgroundColor: t.accent || "#ffcc0d",
            color: "#000",
            fontFamily: `"${t.uiFont || "Michroma"}", sans-serif`,
            fontSize: 9,
            letterSpacing: `${t.uiLetterSpacing ?? 1.5}px`,
          }}
        >
          Accent Button
        </span>
      </div>

      {/* Presets */}
      <div className="bg-white border border-zinc-200 rounded p-5">
        <h3 className="text-sm font-semibold not-italic font-sans mb-3 flex items-center gap-2">
          <Palette size={15} /> Quick Editorial Presets
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => patchTheme(preset.theme)}
              className="border border-zinc-200 rounded p-3 text-left hover:border-zinc-900 transition-colors"
            >
              <div className="flex gap-1.5 mb-2">
                <span className="w-5 h-5 rounded-full border border-zinc-200" style={{ background: preset.theme.background }} />
                <span className="w-5 h-5 rounded-full" style={{ background: preset.theme.ink }} />
                <span className="w-5 h-5 rounded-full" style={{ background: preset.theme.accent }} />
                <span className="w-5 h-5 rounded-full" style={{ background: preset.theme.dark }} />
              </div>
              <div className="font-semibold text-zinc-900">{preset.name}</div>
              <div className="text-[10px] text-zinc-500 mt-0.5">{preset.theme.headingFont} + {preset.theme.uiFont}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Typography */}
        <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
          <h3 className="text-sm font-semibold not-italic font-sans flex items-center gap-2">
            <Type size={15} /> Custom Fonts &amp; Scale
          </h3>

          <FontSelect
            label="Heading Font"
            value={t.headingFont || "Suranna"}
            options={allHeadingOptions}
            onChange={(val) => patchTheme({ headingFont: val })}
          />
          <FontSelect
            label="Body Copy Font"
            value={t.bodyFont || "Suranna"}
            options={allHeadingOptions}
            onChange={(val) => patchTheme({ bodyFont: val })}
          />
          <FontSelect
            label="Navigation / Labels / Buttons Font"
            value={t.uiFont || "Michroma"}
            options={allUiOptions}
            onChange={(val) => patchTheme({ uiFont: val })}
          />

          {/* Any Google Font by Name */}
          <div className="pt-2 border-t border-zinc-100">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Load Any Google Font by Name
            </label>
            <div className="flex gap-2">
              <input
                value={customGFont}
                onChange={(e) => setCustomGFont(e.target.value)}
                placeholder="e.g. Marcellus, Outfit, Italiana"
                className="flex-1 border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
              />
              <button
                type="button"
                onClick={handleLoadGoogleFont}
                className="px-3.5 py-2 bg-zinc-900 text-white rounded hover:bg-zinc-700"
              >
                <Plus size={13} className="inline -mt-0.5 mr-1" />Load
              </button>
            </div>
          </div>

          {/* Upload Custom Font File */}
          <div className="pt-2 border-t border-zinc-100">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
              Upload Custom Font File (.ttf / .otf / .woff / .woff2)
            </label>
            <button
              type="button"
              onClick={() => fontFileRef.current?.click()}
              className="w-full border border-dashed border-zinc-300 rounded py-3 px-4 flex items-center justify-center gap-2 hover:border-zinc-900 hover:bg-zinc-50"
            >
              <Upload size={14} />
              <span>{uploadingFont ? "Importing font..." : "Upload Local Font File"}</span>
            </button>
            <input
              ref={fontFileRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              className="hidden"
              onChange={(e) => handleFontUpload(e.target.files?.[0])}
            />
            {customFonts.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                {customFonts.map((cf) => (
                  <div key={cf.id} className="flex items-center justify-between bg-zinc-50 border border-zinc-200 rounded px-3 py-1.5">
                    <span className="truncate font-medium">{cf.family}</span>
                    <button
                      type="button"
                      onClick={() => updateSite((p) => ({ ...p, customFonts: p.customFonts.filter((x) => x.id !== cf.id) }))}
                      className="text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-100">
            <Slider label="Body Size" value={t.bodySize || 18} min={14} max={24} unit="px" onChange={(v) => patchTheme({ bodySize: v })} />
            <Slider label="Line Height" value={t.lineHeight || 28} min={20} max={40} unit="px" onChange={(v) => patchTheme({ lineHeight: v })} />
            <Slider label="Nav Letter Spacing" value={t.uiLetterSpacing ?? 1.5} min={0} max={5} step={0.5} unit="px" onChange={(v) => patchTheme({ uiLetterSpacing: v })} />
            <Slider label="Container Width" value={t.containerWidth || 1050} min={900} max={1400} step={10} unit="px" onChange={(v) => patchTheme({ containerWidth: v })} />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={t.italicHeadings !== false}
              onChange={(e) => patchTheme({ italicHeadings: e.target.checked })}
              className="accent-zinc-900"
            />
            Italic editorial headings (Urban Diaries signature style)
          </label>
        </div>

        {/* Colors & Background Texture */}
        <div className="bg-white border border-zinc-200 rounded p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold not-italic font-sans mb-3">Background Texture</h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                  Texture Pattern (Moodboard)
                </label>
                <select
                  value={t.backgroundTexture || "blush-silk"}
                  onChange={(e) => patchTheme({ backgroundTexture: e.target.value })}
                  className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                >
                  {BACKGROUND_TEXTURES.map((bt) => (
                    <option key={bt.id} value={bt.id}>{bt.label}</option>
                  ))}
                </select>
              </div>
              <Slider
                label="Texture Opacity"
                value={Math.round((t.textureOpacity ?? 0.08) * 100)}
                min={2}
                max={35}
                unit="%"
                onChange={(v) => patchTheme({ textureOpacity: v / 100 })}
              />
              <div className="pt-2 border-t border-zinc-100">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                  Left &amp; Right Side Borders
                </label>
                <select
                  value={t.sideBorder || "pink-leopard"}
                  onChange={(e) => patchTheme({ sideBorder: e.target.value })}
                  className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                >
                  {SIDE_BORDERS.map((sb) => (
                    <option key={sb.id} value={sb.id}>{sb.label}</option>
                  ))}
                </select>
              </div>
              {t.sideBorder !== "none" && (
                <Slider
                  label="Side Border Width"
                  value={t.sideBorderWidth ?? 52}
                  min={16}
                  max={120}
                  unit="px"
                  onChange={(v) => patchTheme({ sideBorderWidth: v })}
                />
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100">
            <h3 className="text-sm font-semibold not-italic font-sans mb-3">Color Palette</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["background", "Page Background"],
                ["surface", "Subtle Section Tint"],
                ["ink", "Primary Text Ink"],
                ["muted", "Muted / Caption Text"],
                ["border", "Hairline Borders"],
                ["accent", "Blush Pink Accent"],
                ["accentDeep", "Shimmer Rose Accent"],
                ["gold", "Antique Script Gold"],
                ["plum", "Deep Plum Buttons"],
                ["dark", "Dropdown Surface"],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-3 border border-zinc-200 rounded p-2">
                  <div>
                    <div className="font-medium text-zinc-900 text-[11px]">{label}</div>
                    <div className="text-[10px] text-zinc-400 uppercase">{t[key] || ""}</div>
                  </div>
                  <input
                    type="color"
                    value={t[key] || "#000000"}
                    onChange={(e) => patchTheme({ [key]: e.target.value })}
                    className="w-8 h-8 rounded border border-zinc-200 cursor-pointer p-0.5 bg-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100">
            <FontSelect
              label="Calligraphic Script Font (About, Menu)"
              value={t.scriptFont || "Great Vibes"}
              options={[
                ...CURATED_FONTS.script,
                ...customFonts.map((f) => ({ name: f.family, label: `${f.family} (Custom Upload)` })),
              ]}
              onChange={(val) => patchTheme({ scriptFont: val })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function FontSelect({ label, value, options, onChange }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
      >
        {!options.some((o) => o.name === value) && <option value={value}>{value} (Custom)</option>}
        {options.map((o) => (
          <option key={o.name} value={o.name}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Slider({ label, value, min, max, step = 1, unit = "", onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</label>
        <span className="text-zinc-600">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-zinc-900" />
    </div>
  );
}
