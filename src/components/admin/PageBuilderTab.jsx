import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { SECTION_TYPE_LABELS, makeImage, moveItem, uid } from "../../lib/types";
import EditorialImage from "../EditorialImage";
import ImageEditorModal from "../ImageEditorModal";

function createDefaultSection(type) {
  switch (type) {
    case "hero":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: {
          eyebrow: "New Feature",
          title: "Your Editorial Headline",
          subtitle: "A short, graceful introduction to this issue.",
          ctaLabel: "Read More",
          ctaLink: "/about",
          overlayOpacity: 28,
          showTextOverlay: true,
          height: 440,
          image: makeImage("https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1400&q=80", "Hero banner", { aspect: "banner" }),
        },
      };
    case "menu-showcase":
      return { id: uid("sec"), type, enabled: true, data: { scriptHeading: "Menu" } };
    case "post-grid":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: { heading: "Latest Stories", subheading: "", columns: 3, postsPerPage: 6, categoryFilter: "all", showExcerpt: true, showMeta: true, showShare: true, showPagination: true },
      };
    case "spotlight":
      return { id: uid("sec"), type, enabled: true, data: { heading: "Spotlight", visibleCount: 3 } };
    case "instagram":
      return { id: uid("sec"), type, enabled: true, data: { heading: "Instagram", columns: 6, showHandle: true } };
    case "promo-strip":
      return { id: uid("sec"), type, enabled: true, data: { columns: 3 } };
    case "newsletter":
      return { id: uid("sec"), type, enabled: true, data: {} };
    case "split":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: {
          eyebrow: "Editorial Note",
          heading: "Stories Told With Quiet Grace",
          body: "Share a personal note, feature a favorite destination, or highlight a collaboration. Drag or replace the picture anytime.",
          imagePosition: "left",
          ctaLabel: "Explore More",
          ctaLink: "/about",
          image: makeImage("https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80", "Split photo", { aspect: "4/5" }),
        },
      };
    case "banner":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: {
          heading: "Curated Seasonal Edit",
          subtitle: "Replace this image, adjust alignment, or add a link.",
          ctaLabel: "View Edit",
          ctaLink: "/category/style",
          overlayOpacity: 32,
          height: 340,
          fullBleed: false,
          image: makeImage("https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80", "Editorial banner", { aspect: "21/9" }),
        },
      };
    case "quote":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: { text: "Elegance is the only beauty that never fades.", attribution: "Audrey Hepburn" },
      };
    case "rich-text":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: { heading: "A Note From the Editor", body: "Write your essay or story note here.", image: makeImage("", "Optional inline image", { align: "center", widthPct: 80, aspect: "16/9" }) },
      };
    case "gallery":
      return {
        id: uid("sec"),
        type,
        enabled: true,
        data: {
          heading: "Photo Diary",
          columns: 3,
          images: [
            makeImage("https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80", "Gallery 1", { id: uid("gimg"), aspect: "4/5" }),
            makeImage("https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80", "Gallery 2", { id: uid("gimg"), aspect: "4/5" }),
            makeImage("https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80", "Gallery 3", { id: uid("gimg"), aspect: "4/5" }),
          ],
        },
      };
    default:
      return { id: uid("sec"), type: "quote", enabled: true, data: { text: "New quote", attribution: "" } };
  }
}

export default function PageBuilderTab() {
  const { site, updateSite, reorderSections, updateSection, addSection, removeSection, duplicateSection } = useSite();
  const [target, setTarget] = useState("home");
  const [selectedId, setSelectedId] = useState(site.homeSections?.[0]?.id || null);
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [imageEdit, setImageEdit] = useState(null); // { title, image, onSave }

  const sections =
    target === "home"
      ? site.homeSections || []
      : (site.customPages || []).find((p) => p.id === target)?.sections || [];

  const selected = sections.find((s) => s.id === selectedId) || sections[0] || null;

  const patchData = (patch) => {
    if (!selected) return;
    updateSection(target, selected.id, { data: patch });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 font-sans">
      {/* Left: Section list with Drag & Drop */}
      <div className="xl:col-span-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Editing Page
            </label>
            <select
              value={target}
              onChange={(e) => {
                setTarget(e.target.value);
                const nextList =
                  e.target.value === "home"
                    ? site.homeSections || []
                    : (site.customPages || []).find((p) => p.id === e.target.value)?.sections || [];
                setSelectedId(nextList[0]?.id || null);
              }}
              className="border border-zinc-300 bg-white rounded px-3 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
            >
              <option value="home">Home Page (/)</option>
              {(site.customPages || []).map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.title} (/page/{cp.slug})
                </option>
              ))}
            </select>
          </div>
          <div className="relative pt-4">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 text-white rounded text-xs font-medium hover:bg-amber-400 hover:text-black transition-colors"
            >
              <Plus size={13} /> Add Section
            </button>
            {showAddMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-zinc-200 rounded shadow-xl z-30 p-1.5 max-h-80 overflow-y-auto">
                {Object.entries(SECTION_TYPE_LABELS).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      const sec = createDefaultSection(type);
                      addSection(target, sec);
                      setSelectedId(sec.id);
                      setShowAddMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs rounded hover:bg-zinc-100 flex items-center justify-between"
                  >
                    <span>{label}</span>
                    <Plus size={11} className="text-zinc-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] text-zinc-500">
          Drag and drop sections below to reorder the live page layout. Click a section to edit its text, pictures, and layout.
        </p>

        <div className="space-y-2">
          {sections.map((sec, idx) => {
            const isSelected = selected?.id === sec.id;
            return (
              <div
                key={sec.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (overIdx !== idx) setOverIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    reorderSections(target, dragIdx, idx);
                  }
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onClick={() => setSelectedId(sec.id)}
                className={`p-3 rounded border bg-white flex items-center gap-2.5 cursor-pointer transition-all ${
                  isSelected ? "border-zinc-900 ring-1 ring-zinc-900 shadow-sm" : "border-zinc-200 hover:border-zinc-400"
                } ${overIdx === idx && dragIdx !== idx ? "border-amber-400 ring-2 ring-amber-200" : ""} ${
                  sec.enabled === false ? "opacity-55" : ""
                }`}
              >
                <GripVertical size={15} className="text-zinc-400 cursor-grab shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 truncate">
                    {SECTION_TYPE_LABELS[sec.type] || sec.type}
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate">
                    {sec.data?.title || sec.data?.heading || (sec.type === "promo-strip" ? "About / Contact / Subscribe" : sec.type === "newsletter" ? site.newsletter?.heading : sec.data?.text || "Click to configure")}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderSections(target, idx, idx - 1)}
                    className="p-1 text-zinc-400 hover:text-zinc-900 disabled:opacity-25"
                    title="Move up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sections.length - 1}
                    onClick={() => reorderSections(target, idx, idx + 1)}
                    className="p-1 text-zinc-400 hover:text-zinc-900 disabled:opacity-25"
                    title="Move down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSection(target, sec.id, { enabled: sec.enabled === false })}
                    className="p-1 text-zinc-400 hover:text-zinc-900"
                    title={sec.enabled === false ? "Show section" : "Hide section"}
                  >
                    {sec.enabled === false ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSection(target, sec.id)}
                    className="p-1 text-zinc-400 hover:text-zinc-900"
                    title="Duplicate"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeSection(target, sec.id);
                      if (selectedId === sec.id) setSelectedId(null);
                    }}
                    className="p-1 text-zinc-400 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
          {sections.length === 0 && (
            <div className="p-8 text-center border-2 border-dashed border-zinc-200 rounded text-xs text-zinc-500">
              No sections yet. Click &ldquo;Add Section&rdquo; to start building!
            </div>
          )}
        </div>
      </div>

      {/* Right: Inspector Panel */}
      <div className="xl:col-span-7">
        {!selected ? (
          <div className="bg-white border border-zinc-200 rounded p-10 text-center text-xs text-zinc-500">
            Select a section on the left to customize it.
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                  Section Inspector
                </div>
                <h3 className="text-base font-semibold text-zinc-900 not-italic font-sans">
                  {SECTION_TYPE_LABELS[selected.type]}
                </h3>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected.enabled !== false}
                  onChange={(e) => updateSection(target, selected.id, { enabled: e.target.checked })}
                  className="accent-zinc-900"
                />
                Visible
              </label>
            </div>

            {/* HERO */}
            {selected.type === "hero" && (
              <div className="space-y-4 text-xs">
                <ImagePreviewButton
                  label="Hero Banner Picture"
                  image={selected.data.image}
                  aspect="banner"
                  onClick={() =>
                    setImageEdit({
                      title: "Edit Hero Banner",
                      image: selected.data.image,
                      onSave: (img) => patchData({ image: img }),
                    })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Eyebrow Label" value={selected.data.eyebrow} onChange={(v) => patchData({ eyebrow: v })} />
                  <Field label="CTA Button Label" value={selected.data.ctaLabel} onChange={(v) => patchData({ ctaLabel: v })} />
                </div>
                <Field label="Headline" value={selected.data.title} onChange={(v) => patchData({ title: v })} />
                <TextArea label="Subtitle" value={selected.data.subtitle} onChange={(v) => patchData({ subtitle: v })} rows={2} />
                <Field label="CTA Link (e.g. /post/slug or /about)" value={selected.data.ctaLink} onChange={(v) => patchData({ ctaLink: v })} />
                <div className="grid grid-cols-2 gap-4">
                  <RangeField label="Height" value={selected.data.height || 460} min={260} max={720} unit="px" onChange={(v) => patchData({ height: v })} />
                  <RangeField label="Dark Overlay" value={selected.data.overlayOpacity ?? 28} min={0} max={80} unit="%" onChange={(v) => patchData({ overlayOpacity: v })} />
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.data.showTextOverlay !== false}
                      onChange={(e) => patchData({ showTextOverlay: e.target.checked })}
                      className="accent-zinc-900"
                    />
                    Show text &amp; button overlay
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Text Align:</span>
                    <select
                      value={selected.data.textAlign || "center"}
                      onChange={(e) => patchData({ textAlign: e.target.value })}
                      className="border border-zinc-200 rounded px-2 py-1 text-xs"
                    >
                      <option value="left">Left (Blush Leopard)</option>
                      <option value="center">Center</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* MENU SHOWCASE */}
            {selected.type === "menu-showcase" && (
              <div className="space-y-3 text-xs">
                <Field label="Gold Script Heading" value={selected.data.scriptHeading} onChange={(v) => patchData({ scriptHeading: v })} />
                <p className="text-[11px] text-zinc-500">
                  Automatically renders your staggered menu links from <strong>Pages &amp; Nav → Navigation Menus</strong> (HOME, ABOUT, LIFESTYLE, POSTS, CONTACT, SUBSCRIPTION).
                </p>
              </div>
            )}

            {/* POST GRID */}
            {selected.type === "post-grid" && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Section Heading (optional)" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                  <Field label="Subheading (optional)" value={selected.data.subheading} onChange={(v) => patchData({ subheading: v })} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Columns</label>
                    <select value={selected.data.columns || 3} onChange={(e) => patchData({ columns: Number(e.target.value) })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value={2}>2 Columns</option>
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Posts / Page</label>
                    <input type="number" min={1} max={30} value={selected.data.postsPerPage || 9} onChange={(e) => patchData({ postsPerPage: Number(e.target.value) || 9 })} className="w-full border border-zinc-200 rounded px-2.5 py-2" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Category</label>
                    <select value={selected.data.categoryFilter || "all"} onChange={(e) => patchData({ categoryFilter: e.target.value })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value="all">All Posts</option>
                      {(site.categories || []).map((c) => (
                        <option key={c.id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1">
                  {[
                    ["showMeta", "Show Category & Date"],
                    ["showExcerpt", "Show Excerpt"],
                    ["showShare", "Show Read More & Share"],
                    ["showPagination", "Show Pagination"],
                  ].map(([key, lbl]) => (
                    <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={selected.data[key] !== false} onChange={(e) => patchData({ [key]: e.target.checked })} className="accent-zinc-900" />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* SPOTLIGHT */}
            {selected.type === "spotlight" && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Visible Slides</label>
                    <select value={selected.data.visibleCount || 3} onChange={(e) => patchData({ visibleCount: Number(e.target.value) })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value={2}>2 Slides</option>
                      <option value={3}>3 Slides</option>
                      <option value={4}>4 Slides</option>
                    </select>
                  </div>
                </div>
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded space-y-2.5">
                  <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.data.showExclusiveBar !== false}
                      onChange={(e) => patchData({ showExclusiveBar: e.target.checked })}
                      className="accent-zinc-900"
                    />
                    Show Subscription Exclusivity Banner below Spotlight
                  </label>
                  {selected.data.showExclusiveBar !== false && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <Field label="Badge Label" value={selected.data.exclusiveEyebrow ?? "Subscription Exclusive"} onChange={(v) => patchData({ exclusiveEyebrow: v })} />
                      <Field label="Button Label" value={selected.data.exclusiveCtaLabel ?? "View Subscription Plans"} onChange={(v) => patchData({ exclusiveCtaLabel: v })} />
                      <div className="sm:col-span-2">
                        <Field label="Banner Headline" value={selected.data.exclusiveTitle ?? "Unlock Members-Only Spotlight Posts"} onChange={(v) => patchData({ exclusiveTitle: v })} />
                      </div>
                      <div className="sm:col-span-2">
                        <Field label="Banner Subtitle" value={selected.data.exclusiveSubtitle ?? "Get full access to private style edits, beauty notes & early releases with a DIXA subscription."} onChange={(v) => patchData({ exclusiveSubtitle: v })} />
                      </div>
                    </div>
                  )}
                </div>
                <div className="pt-2 border-t border-zinc-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Spotlight Slides (Drag/Reorder)</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSite((prev) => ({
                          ...prev,
                          spotlight: [
                            ...(prev.spotlight || []),
                            { id: uid("sp"), title: "New Spotlight Feature", category: "Style", exclusive: true, link: "/", image: makeImage("https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80", "Spotlight", { aspect: "3/2" }) },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 text-white rounded text-[11px]"
                    >
                      <Plus size={11} /> Add Slide
                    </button>
                  </div>
                  {(site.spotlight || []).map((sp, i) => (
                    <div key={sp.id} className="border border-zinc-200 rounded p-2.5 flex gap-3 items-start bg-zinc-50/60">
                      <button
                        type="button"
                        onClick={() =>
                          setImageEdit({
                            title: "Edit Spotlight Picture",
                            image: sp.image,
                            onSave: (img) =>
                              updateSite((prev) => ({
                                ...prev,
                                spotlight: prev.spotlight.map((x) => (x.id === sp.id ? { ...x, image: img } : x)),
                              })),
                          })
                        }
                        className="w-24 h-16 shrink-0 rounded overflow-hidden border border-zinc-300 relative group"
                      >
                        <EditorialImage image={sp.image} fillParent />
                        <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 text-white text-[9px] flex items-center justify-center">Edit</span>
                      </button>
                      <div className="flex-1 space-y-1.5 min-w-0">
                        <input
                          value={sp.title}
                          onChange={(e) => updateSite((prev) => ({ ...prev, spotlight: prev.spotlight.map((x) => (x.id === sp.id ? { ...x, title: e.target.value } : x)) }))}
                          className="w-full border border-zinc-200 bg-white rounded px-2 py-1 text-xs font-medium"
                          placeholder="Slide title"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={sp.category || ""}
                            onChange={(e) => updateSite((prev) => ({ ...prev, spotlight: prev.spotlight.map((x) => (x.id === sp.id ? { ...x, category: e.target.value } : x)) }))}
                            className="border border-zinc-200 bg-white rounded px-2 py-1 text-[11px]"
                            placeholder="Category"
                          />
                          <input
                            value={sp.link || ""}
                            onChange={(e) => updateSite((prev) => ({ ...prev, spotlight: prev.spotlight.map((x) => (x.id === sp.id ? { ...x, link: e.target.value } : x)) }))}
                            className="border border-zinc-200 bg-white rounded px-2 py-1 text-[11px]"
                            placeholder="Link URL"
                          />
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-[10.5px] text-zinc-600 cursor-pointer pt-0.5">
                          <input
                            type="checkbox"
                            checked={sp.exclusive !== false}
                            onChange={(e) =>
                              updateSite((prev) => ({
                                ...prev,
                                spotlight: prev.spotlight.map((x) => (x.id === sp.id ? { ...x, exclusive: e.target.checked } : x)),
                              }))
                            }
                            className="accent-zinc-900"
                          />
                          Subscription Exclusive (links to /subscription)
                        </label>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button type="button" disabled={i === 0} onClick={() => updateSite((p) => ({ ...p, spotlight: moveItem(p.spotlight, i, i - 1) }))} className="p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowUp size={12} /></button>
                        <button type="button" disabled={i === site.spotlight.length - 1} onClick={() => updateSite((p) => ({ ...p, spotlight: moveItem(p.spotlight, i, i + 1) }))} className="p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowDown size={12} /></button>
                        <button type="button" onClick={() => updateSite((p) => ({ ...p, spotlight: p.spotlight.filter((x) => x.id !== sp.id) }))} className="p-0.5 text-zinc-400 hover:text-red-600"><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* INSTAGRAM */}
            {selected.type === "instagram" && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Columns</label>
                    <select value={selected.data.columns || 6} onChange={(e) => patchData({ columns: Number(e.target.value) })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                      <option value={6}>6 Columns</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Instagram Photos</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSite((prev) => ({
                        ...prev,
                        instagram: [
                          ...(prev.instagram || []),
                          { id: uid("ig"), caption: "New snapshot", link: prev.brand?.instagramUrl || "https://instagram.com", image: makeImage("https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=80", "Instagram photo", { aspect: "1/1" }) },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 text-white rounded text-[11px]"
                  >
                    <Plus size={11} /> Add Photo
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(site.instagram || []).map((ig, i) => (
                    <div key={ig.id} className="border border-zinc-200 rounded p-2 space-y-2 bg-zinc-50/50">
                      <button
                        type="button"
                        onClick={() =>
                          setImageEdit({
                            title: "Edit Instagram Picture",
                            image: ig.image,
                            onSave: (img) => updateSite((prev) => ({ ...prev, instagram: prev.instagram.map((x) => (x.id === ig.id ? { ...x, image: img } : x)) })),
                          })
                        }
                        className="w-full aspect-square overflow-hidden rounded relative group"
                      >
                        <EditorialImage image={ig.image} fillParent />
                        <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 text-white text-[10px] flex items-center justify-center">Replace / Align</span>
                      </button>
                      <input
                        value={ig.caption || ""}
                        onChange={(e) => updateSite((prev) => ({ ...prev, instagram: prev.instagram.map((x) => (x.id === ig.id ? { ...x, caption: e.target.value } : x)) }))}
                        placeholder="Caption"
                        className="w-full border border-zinc-200 bg-white rounded px-2 py-1 text-[11px]"
                      />
                      <div className="flex justify-between">
                        <div className="flex gap-1">
                          <button type="button" disabled={i === 0} onClick={() => updateSite((p) => ({ ...p, instagram: moveItem(p.instagram, i, i - 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowUp size={12} /></button>
                          <button type="button" disabled={i === site.instagram.length - 1} onClick={() => updateSite((p) => ({ ...p, instagram: moveItem(p.instagram, i, i + 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowDown size={12} /></button>
                        </div>
                        <button type="button" onClick={() => updateSite((p) => ({ ...p, instagram: p.instagram.filter((x) => x.id !== ig.id) }))} className="text-zinc-400 hover:text-red-600"><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PROMO STRIP */}
            {selected.type === "promo-strip" && (
              <div className="space-y-3 text-xs">
                <p className="text-[11px] text-zinc-500">Edit the 3 featured promo banners (About / Contact / Subscribe).</p>
                {(site.promoCards || []).map((card) => (
                  <div key={card.id} className="border border-zinc-200 rounded p-3 flex gap-3 items-start bg-zinc-50/50">
                    <button
                      type="button"
                      onClick={() =>
                        setImageEdit({
                          title: `Edit ${card.title} Card Image`,
                          image: card.image,
                          onSave: (img) => updateSite((prev) => ({ ...prev, promoCards: prev.promoCards.map((x) => (x.id === card.id ? { ...x, image: img } : x)) })),
                        })
                      }
                      className="w-28 h-16 shrink-0 overflow-hidden rounded relative group border border-zinc-300"
                    >
                      <EditorialImage image={card.image} fillParent />
                      <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 text-white text-[9px] flex items-center justify-center">Edit</span>
                    </button>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input value={card.title} onChange={(e) => updateSite((p) => ({ ...p, promoCards: p.promoCards.map((x) => (x.id === card.id ? { ...x, title: e.target.value } : x)) }))} className="border border-zinc-200 bg-white rounded px-2 py-1.5" placeholder="Title" />
                      <input value={card.subtitle || ""} onChange={(e) => updateSite((p) => ({ ...p, promoCards: p.promoCards.map((x) => (x.id === card.id ? { ...x, subtitle: e.target.value } : x)) }))} className="border border-zinc-200 bg-white rounded px-2 py-1.5" placeholder="Subtitle" />
                      <input value={card.link || ""} onChange={(e) => updateSite((p) => ({ ...p, promoCards: p.promoCards.map((x) => (x.id === card.id ? { ...x, link: e.target.value } : x)) }))} className="border border-zinc-200 bg-white rounded px-2 py-1.5" placeholder="/about" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* NEWSLETTER */}
            {selected.type === "newsletter" && (
              <div className="space-y-3 text-xs">
                <Field label="Heading" value={site.newsletter?.heading} onChange={(v) => updateSite((p) => ({ ...p, newsletter: { ...p.newsletter, heading: v } }))} />
                <TextArea label="Subheading" value={site.newsletter?.subheading} onChange={(v) => updateSite((p) => ({ ...p, newsletter: { ...p.newsletter, subheading: v } }))} rows={2} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Button Label" value={site.newsletter?.buttonLabel} onChange={(v) => updateSite((p) => ({ ...p, newsletter: { ...p.newsletter, buttonLabel: v } }))} />
                  <Field label="Input Placeholder" value={site.newsletter?.placeholder} onChange={(v) => updateSite((p) => ({ ...p, newsletter: { ...p.newsletter, placeholder: v } }))} />
                </div>
              </div>
            )}

            {/* SPLIT */}
            {selected.type === "split" && (
              <div className="space-y-4 text-xs">
                <ImagePreviewButton
                  label="Split Section Picture"
                  image={selected.data.image}
                  aspect="4/5"
                  onClick={() => setImageEdit({ title: "Edit Split Picture", image: selected.data.image, onSave: (img) => patchData({ image: img }) })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Eyebrow" value={selected.data.eyebrow} onChange={(v) => patchData({ eyebrow: v })} />
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Image Side</label>
                    <select value={selected.data.imagePosition || "left"} onChange={(e) => patchData({ imagePosition: e.target.value })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>
                <Field label="Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                <TextArea label="Body Copy" value={selected.data.body} onChange={(v) => patchData({ body: v })} rows={4} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="CTA Label" value={selected.data.ctaLabel} onChange={(v) => patchData({ ctaLabel: v })} />
                  <Field label="CTA Link" value={selected.data.ctaLink} onChange={(v) => patchData({ ctaLink: v })} />
                </div>
              </div>
            )}

            {/* BANNER */}
            {selected.type === "banner" && (
              <div className="space-y-4 text-xs">
                <ImagePreviewButton
                  label="Banner Image"
                  image={selected.data.image}
                  aspect="21/9"
                  onClick={() => setImageEdit({ title: "Edit Banner Image", image: selected.data.image, onSave: (img) => patchData({ image: img }) })}
                />
                <Field label="Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                <Field label="Subtitle" value={selected.data.subtitle} onChange={(v) => patchData({ subtitle: v })} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="CTA Label" value={selected.data.ctaLabel} onChange={(v) => patchData({ ctaLabel: v })} />
                  <Field label="CTA Link" value={selected.data.ctaLink} onChange={(v) => patchData({ ctaLink: v })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <RangeField label="Height" value={selected.data.height || 360} min={180} max={620} unit="px" onChange={(v) => patchData({ height: v })} />
                  <RangeField label="Overlay" value={selected.data.overlayOpacity ?? 30} min={0} max={85} unit="%" onChange={(v) => patchData({ overlayOpacity: v })} />
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={!!selected.data.fullBleed} onChange={(e) => patchData({ fullBleed: e.target.checked })} className="accent-zinc-900" />
                  Full edge-to-edge bleed width
                </label>
              </div>
            )}

            {/* QUOTE */}
            {selected.type === "quote" && (
              <div className="space-y-3 text-xs">
                <TextArea label="Quote Text" value={selected.data.text} onChange={(v) => patchData({ text: v })} rows={3} />
                <Field label="Attribution" value={selected.data.attribution} onChange={(v) => patchData({ attribution: v })} />
              </div>
            )}

            {/* RICH TEXT */}
            {selected.type === "rich-text" && (
              <div className="space-y-4 text-xs">
                <Field label="Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                <TextArea label="Body Text" value={selected.data.body} onChange={(v) => patchData({ body: v })} rows={6} />
                <ImagePreviewButton
                  label="Optional Inline Image (align Left / Center / Right / Full)"
                  image={selected.data.image}
                  aspect="16/9"
                  onClick={() => setImageEdit({ title: "Edit Inline Section Image", image: selected.data.image, onSave: (img) => patchData({ image: img }) })}
                />
              </div>
            )}

            {/* GALLERY */}
            {selected.type === "gallery" && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Gallery Heading" value={selected.data.heading} onChange={(v) => patchData({ heading: v })} />
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Columns</label>
                    <select value={selected.data.columns || 3} onChange={(e) => patchData({ columns: Number(e.target.value) })} className="w-full border border-zinc-200 rounded px-2.5 py-2">
                      <option value={2}>2 Columns</option>
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Gallery Images</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchData({
                        images: [
                          ...(selected.data.images || []),
                          makeImage("", "New gallery photo", { id: uid("gimg"), aspect: "4/5" }),
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 text-white rounded text-[11px]"
                  >
                    <Plus size={11} /> Add Image
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(selected.data.images || []).map((img, i) => (
                    <div key={img.id || i} className="border border-zinc-200 rounded p-2 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImageEdit({
                            title: "Edit Gallery Image",
                            image: img,
                            onSave: (next) =>
                              patchData({
                                images: selected.data.images.map((item, j) => (j === i ? { ...next, id: item.id || uid("gimg") } : item)),
                              }),
                          })
                        }
                        className="w-full aspect-[4/5] overflow-hidden rounded relative group bg-zinc-100"
                      >
                        <EditorialImage image={img} fillParent />
                        <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 text-white text-[10px] flex items-center justify-center">Edit</span>
                      </button>
                      <div className="flex justify-between">
                        <div className="flex gap-1">
                          <button type="button" disabled={i === 0} onClick={() => patchData({ images: moveItem(selected.data.images, i, i - 1) })} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowUp size={12} /></button>
                          <button type="button" disabled={i === selected.data.images.length - 1} onClick={() => patchData({ images: moveItem(selected.data.images, i, i + 1) })} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowDown size={12} /></button>
                        </div>
                        <button type="button" onClick={() => patchData({ images: selected.data.images.filter((_, j) => j !== i) })} className="text-zinc-400 hover:text-red-600"><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {imageEdit && (
        <ImageEditorModal
          title={imageEdit.title}
          image={imageEdit.image}
          onSave={imageEdit.onSave}
          onClose={() => setImageEdit(null)}
        />
      )}
    </div>
  );
}

function ImagePreviewButton({ label, image, aspect = "16/9", onClick }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
        {label}
      </label>
      <button
        type="button"
        onClick={onClick}
        className="w-full border border-zinc-200 rounded overflow-hidden relative group text-left hover:border-zinc-900 transition-colors"
      >
        <EditorialImage image={{ ...image, aspect }} defaultAspect="16 / 9" />
        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 bg-white text-black px-3.5 py-2 rounded text-[11px] font-medium shadow">
            <ImageIcon size={13} /> Select, Replace &amp; Align Picture
          </span>
        </div>
      </button>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">{label}</label>
      <input
        type="text"
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-zinc-200 rounded px-3 py-2 text-xs outline-none focus:border-zinc-900"
      />
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 3 }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">{label}</label>
      <textarea
        rows={rows}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-zinc-200 rounded px-3 py-2 text-xs outline-none focus:border-zinc-900 resize-y"
      />
    </div>
  );
}

function RangeField({ label, value, min, max, unit = "", onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</label>
        <span className="text-zinc-600">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-zinc-900" />
    </div>
  );
}
