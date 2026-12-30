import React, { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { makeImage, moveItem, slugify, uid } from "../../lib/types";
import EditorialImage from "../EditorialImage";
import ImageEditorModal from "../ImageEditorModal";

export default function PagesNavTab() {
  const { site, updateSite } = useSite();
  const [subTab, setSubTab] = useState("nav"); // "nav" | "categories" | "pages" | "about" | "contact"
  const [dragIdx, setDragIdx] = useState(null);
  const [imageEdit, setImageEdit] = useState(null);

  return (
    <div className="space-y-5 font-sans text-xs">
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
        {[
          ["nav", "Navigation Menus"],
          ["categories", "Categories"],
          ["pages", "Custom Pages"],
          ["about", "About Me"],
          ["subscription", "Subscription Plans"],
          ["contact", "Contact Page"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
              subTab === id ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Navigation Menus */}
      {subTab === "nav" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Main Menu */}
          <div className="bg-white border border-zinc-200 rounded p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold not-italic font-sans">Main Category Menu</h3>
              <button
                type="button"
                onClick={() =>
                  updateSite((p) => ({
                    ...p,
                    mainNav: [...(p.mainNav || []), { id: uid("nav"), label: "New Link", to: "/", children: [] }],
                  }))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 text-white rounded text-[11px]"
              >
                <Plus size={11} /> Add Link
              </button>
            </div>
            <p className="text-[11px] text-zinc-500">Drag rows to reorder navigation items. Add sub-links for dark dropdown menus.</p>

            {(site.mainNav || []).map((item, idx) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null && dragIdx !== idx) {
                    updateSite((p) => ({ ...p, mainNav: moveItem(p.mainNav, dragIdx, idx) }));
                  }
                  setDragIdx(null);
                }}
                className="border border-zinc-200 rounded p-3 space-y-2 bg-zinc-50/40"
              >
                <div className="flex items-center gap-2">
                  <GripVertical size={13} className="text-zinc-400 cursor-grab shrink-0" />
                  <input
                    value={item.label}
                    onChange={(e) => updateSite((p) => ({ ...p, mainNav: p.mainNav.map((n) => (n.id === item.id ? { ...n, label: e.target.value } : n)) }))}
                    placeholder="Label"
                    className="flex-1 border border-zinc-200 bg-white rounded px-2 py-1.5 font-medium"
                  />
                  <input
                    value={item.to}
                    onChange={(e) => updateSite((p) => ({ ...p, mainNav: p.mainNav.map((n) => (n.id === item.id ? { ...n, to: e.target.value } : n)) }))}
                    placeholder="/category/style"
                    className="flex-1 border border-zinc-200 bg-white rounded px-2 py-1.5"
                  />
                  <button type="button" disabled={idx === 0} onClick={() => updateSite((p) => ({ ...p, mainNav: moveItem(p.mainNav, idx, idx - 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowUp size={12} /></button>
                  <button type="button" disabled={idx === site.mainNav.length - 1} onClick={() => updateSite((p) => ({ ...p, mainNav: moveItem(p.mainNav, idx, idx + 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30"><ArrowDown size={12} /></button>
                  <button type="button" onClick={() => updateSite((p) => ({ ...p, mainNav: p.mainNav.filter((n) => n.id !== item.id) }))} className="text-zinc-400 hover:text-red-600"><Trash2 size={12} /></button>
                </div>

                {/* Dropdown sub-links */}
                <div className="pl-6 space-y-1.5">
                  {(item.children || []).map((sub) => (
                    <div key={sub.id} className="flex items-center gap-1.5">
                      <input
                        value={sub.label}
                        onChange={(e) =>
                          updateSite((p) => ({
                            ...p,
                            mainNav: p.mainNav.map((n) =>
                              n.id === item.id ? { ...n, children: n.children.map((s) => (s.id === sub.id ? { ...s, label: e.target.value } : s)) } : n
                            ),
                          }))
                        }
                        className="flex-1 border border-zinc-200 bg-white rounded px-2 py-1 text-[11px]"
                        placeholder="Dropdown label"
                      />
                      <input
                        value={sub.to}
                        onChange={(e) =>
                          updateSite((p) => ({
                            ...p,
                            mainNav: p.mainNav.map((n) =>
                              n.id === item.id ? { ...n, children: n.children.map((s) => (s.id === sub.id ? { ...s, to: e.target.value } : s)) } : n
                            ),
                          }))
                        }
                        className="flex-1 border border-zinc-200 bg-white rounded px-2 py-1 text-[11px]"
                        placeholder="/path"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSite((p) => ({
                            ...p,
                            mainNav: p.mainNav.map((n) =>
                              n.id === item.id ? { ...n, children: n.children.filter((s) => s.id !== sub.id) } : n
                            ),
                          }))
                        }
                        className="text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateSite((p) => ({
                        ...p,
                        mainNav: p.mainNav.map((n) =>
                          n.id === item.id ? { ...n, children: [...(n.children || []), { id: uid("sub"), label: "Sub-link", to: item.to }] } : n
                        ),
                      }))
                    }
                    className="text-[10px] text-zinc-500 hover:text-zinc-900"
                  >
                    + Add dropdown sub-link
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Top Utility Strip */}
          <div className="bg-white border border-zinc-200 rounded p-5 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold not-italic font-sans">Top Utility Links</h3>
              <button
                type="button"
                onClick={() => updateSite((p) => ({ ...p, topNav: [...(p.topNav || []), { id: uid("tnav"), label: "Link", to: "/" }] }))}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 text-white rounded text-[11px]"
              >
                <Plus size={11} /> Add
              </button>
            </div>
            {(site.topNav || []).map((t) => (
              <div key={t.id} className="flex items-center gap-2">
                <input value={t.label} onChange={(e) => updateSite((p) => ({ ...p, topNav: p.topNav.map((x) => (x.id === t.id ? { ...x, label: e.target.value } : x)) }))} className="flex-1 border border-zinc-200 rounded px-2.5 py-1.5" />
                <input value={t.to} onChange={(e) => updateSite((p) => ({ ...p, topNav: p.topNav.map((x) => (x.id === t.id ? { ...x, to: e.target.value } : x)) }))} className="flex-1 border border-zinc-200 rounded px-2.5 py-1.5" />
                <button type="button" onClick={() => updateSite((p) => ({ ...p, topNav: p.topNav.filter((x) => x.id !== t.id) }))} className="text-zinc-400 hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      {subTab === "categories" && (
        <div className="bg-white border border-zinc-200 rounded p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold not-italic font-sans">Categories</h3>
            <button
              type="button"
              onClick={() =>
                updateSite((p) => ({
                  ...p,
                  categories: [...(p.categories || []), { id: uid("cat"), name: "New Category", slug: `cat-${Date.now().toString(36).slice(-4)}`, description: "" }],
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 text-white rounded text-[11px]"
            >
              <Plus size={12} /> Add Category
            </button>
          </div>
          {(site.categories || []).map((c) => (
            <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-zinc-200 rounded p-3 bg-zinc-50/40">
              <input value={c.name} onChange={(e) => updateSite((p) => ({ ...p, categories: p.categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) }))} className="sm:col-span-3 border border-zinc-200 bg-white rounded px-2.5 py-1.5 font-medium" placeholder="Name" />
              <input value={c.slug} onChange={(e) => updateSite((p) => ({ ...p, categories: p.categories.map((x) => (x.id === c.id ? { ...x, slug: slugify(e.target.value) } : x)) }))} className="sm:col-span-3 border border-zinc-200 bg-white rounded px-2.5 py-1.5" placeholder="slug" />
              <input value={c.description || ""} onChange={(e) => updateSite((p) => ({ ...p, categories: p.categories.map((x) => (x.id === c.id ? { ...x, description: e.target.value } : x)) }))} className="sm:col-span-5 border border-zinc-200 bg-white rounded px-2.5 py-1.5" placeholder="Short archive description" />
              <button type="button" onClick={() => updateSite((p) => ({ ...p, categories: p.categories.filter((x) => x.id !== c.id) }))} className="sm:col-span-1 justify-self-end text-zinc-400 hover:text-red-600"><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}

      {/* Custom Pages */}
      {subTab === "pages" && (
        <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold not-italic font-sans">Custom Pages</h3>
              <p className="text-[11px] text-zinc-500">Create unlimited pages (e.g. Lookbook, Shop, Press Kit). Edit their drag-and-drop sections in the Page Builder tab!</p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSite((p) => ({
                  ...p,
                  customPages: [
                    ...(p.customPages || []),
                    {
                      id: uid("page"),
                      slug: `page-${Date.now().toString(36).slice(-4)}`,
                      title: "New Custom Page",
                      description: "Customize sections in Page Builder.",
                      showHeader: true,
                      sections: [
                        { id: uid("sec"), type: "rich-text", enabled: true, data: { heading: "Welcome", body: "Edit this page in Admin Studio → Page Builder." } },
                      ],
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 text-white rounded text-[11px]"
            >
              <Plus size={12} /> Create Page
            </button>
          </div>
          {(site.customPages || []).length === 0 ? (
            <p className="text-zinc-400 py-8 text-center border border-dashed border-zinc-200 rounded">
              No custom pages yet. Click &ldquo;Create Page&rdquo; to add one!
            </p>
          ) : (
            (site.customPages || []).map((cp) => (
              <div key={cp.id} className="border border-zinc-200 rounded p-3 space-y-2 bg-zinc-50/40">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input value={cp.title} onChange={(e) => updateSite((p) => ({ ...p, customPages: p.customPages.map((x) => (x.id === cp.id ? { ...x, title: e.target.value } : x)) }))} className="sm:col-span-4 border border-zinc-200 bg-white rounded px-2.5 py-1.5 font-medium" placeholder="Page title" />
                  <input value={cp.slug} onChange={(e) => updateSite((p) => ({ ...p, customPages: p.customPages.map((x) => (x.id === cp.id ? { ...x, slug: slugify(e.target.value) } : x)) }))} className="sm:col-span-3 border border-zinc-200 bg-white rounded px-2.5 py-1.5" placeholder="url-slug" />
                  <span className="sm:col-span-3 text-[11px] text-zinc-500">URL: <code>/page/{cp.slug}</code></span>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => updateSite((p) => ({ ...p, mainNav: [...p.mainNav, { id: uid("nav"), label: cp.title, to: `/page/${cp.slug}`, children: [] }] }))}
                      className="text-[10px] px-2 py-1 border border-zinc-300 bg-white rounded hover:bg-zinc-100"
                    >
                      +Nav
                    </button>
                    <button type="button" onClick={() => updateSite((p) => ({ ...p, customPages: p.customPages.filter((x) => x.id !== cp.id) }))} className="text-zinc-400 hover:text-red-600"><Trash2 size={13} /></button>
                  </div>
                </div>
                <input value={cp.description || ""} onChange={(e) => updateSite((p) => ({ ...p, customPages: p.customPages.map((x) => (x.id === cp.id ? { ...x, description: e.target.value } : x)) }))} className="w-full border border-zinc-200 bg-white rounded px-2.5 py-1.5 text-[11px]" placeholder="Page subtitle / description" />
              </div>
            ))
          )}
        </div>
      )}

      {/* About Page */}
      {subTab === "about" && (
        <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-4">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Portrait Picture</label>
              <button
                type="button"
                onClick={() =>
                  setImageEdit({
                    title: "Edit About Portrait",
                    image: site.aboutPage?.portrait,
                    onSave: (img) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, portrait: img } })),
                  })
                }
                className="w-full rounded overflow-hidden border border-zinc-200 relative group"
              >
                <EditorialImage image={site.aboutPage?.portrait} defaultAspect="4 / 5" />
                <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] gap-1.5">
                  <ImageIcon size={13} /> Replace / Align
                </span>
              </button>
            </div>
            <div className="md:col-span-8 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Gold Script Word</label>
                  <input value={site.aboutPage?.scriptTitle || ""} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, scriptTitle: e.target.value } }))} placeholder="About" className="w-full border border-zinc-200 rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Serif Word</label>
                  <input value={site.aboutPage?.serifTitle || ""} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, serifTitle: e.target.value } }))} placeholder="Me" className="w-full border border-zinc-200 rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Eyebrow</label>
                  <input value={site.aboutPage?.eyebrow || ""} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, eyebrow: e.target.value } }))} className="w-full border border-zinc-200 rounded px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Lead Paragraph</label>
                <textarea rows={2} value={site.aboutPage?.lead || ""} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, lead: e.target.value } }))} className="w-full border border-zinc-200 rounded px-3 py-2" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Body Paragraphs (one per line)</label>
                <textarea rows={4} value={(site.aboutPage?.paragraphs || []).join("\n")} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, paragraphs: e.target.value.split("\n") } }))} className="w-full border border-zinc-200 rounded px-3 py-2" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Signature Quote</label>
                <input value={site.aboutPage?.quote || ""} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, quote: e.target.value } }))} className="w-full border border-zinc-200 rounded px-3 py-2" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Featured In / Press Names (comma-separated)</label>
                <input value={(site.aboutPage?.pressNames || []).join(", ")} onChange={(e) => updateSite((p) => ({ ...p, aboutPage: { ...p.aboutPage, pressNames: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } }))} className="w-full border border-zinc-200 rounded px-3 py-2" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Plans */}
      {subTab === "subscription" && (() => {
        const sub = site.subscriptionPage || {};
        const plans = sub.plans || [];
        const patchSub = (patch) => updateSite((p) => ({ ...p, subscriptionPage: { ...(p.subscriptionPage || {}), ...patch } }));
        const patchPlan = (id, patch) =>
          patchSub({ plans: plans.map((pl) => (pl.id === id ? { ...pl, ...patch } : pl)) });
        return (
          <div className="space-y-5">
            <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold not-italic font-sans">Subscription Page Header &amp; Settings</h3>
                <button
                  type="button"
                  onClick={() =>
                    patchSub({
                      plans: [
                        ...plans,
                        {
                          id: uid("plan"),
                          name: "New Tier",
                          tagline: "Short tier tagline",
                          tone: "blush",
                          popular: false,
                          badge: "",
                          monthlyPrice: 29,
                          audienceLabel: "For readers",
                          sliderTiers: [],
                          ctaLabel: "Start free trial",
                          ctaSubnote: "Cancel anytime.",
                          featuresHeading: "Key features",
                          features: ["First benefit", "Second benefit"],
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 text-white rounded text-[11px]"
                >
                  <Plus size={12} /> Add Plan
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input value={sub.scriptEyebrow || ""} onChange={(e) => patchSub({ scriptEyebrow: e.target.value })} placeholder="Script eyebrow" className="border border-zinc-200 rounded px-3 py-2" />
                <input value={sub.heading || ""} onChange={(e) => patchSub({ heading: e.target.value })} placeholder="Pricing and plans" className="sm:col-span-2 border border-zinc-200 rounded px-3 py-2 font-medium" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={sub.currency || "$"} onChange={(e) => patchSub({ currency: e.target.value })} placeholder="$" className="border border-zinc-200 rounded px-3 py-2 text-center" title="Currency symbol" />
                  <input type="number" value={sub.yearlyDiscountPct ?? 17} onChange={(e) => patchSub({ yearlyDiscountPct: Number(e.target.value) })} placeholder="17" className="border border-zinc-200 rounded px-3 py-2 text-center" title="Yearly save %" />
                </div>
              </div>
              <input value={sub.subheading || ""} onChange={(e) => patchSub({ subheading: e.target.value })} placeholder="Subheading description" className="w-full border border-zinc-200 rounded px-3 py-2" />
              <input value={(sub.trustBadges || []).join(", ")} onChange={(e) => patchSub({ trustBadges: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Trust badges (comma separated)" className="w-full border border-zinc-200 rounded px-3 py-2" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {plans.map((pl) => (
                <div key={pl.id} className="bg-white border border-zinc-200 rounded p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <input value={pl.name} onChange={(e) => patchPlan(pl.id, { name: e.target.value })} className="font-semibold border border-zinc-200 rounded px-2.5 py-1.5 flex-1" placeholder="Plan name" />
                    <button type="button" onClick={() => patchSub({ plans: plans.filter((x) => x.id !== pl.id) })} className="text-zinc-400 hover:text-red-600"><Trash2 size={13} /></button>
                  </div>
                  <input value={pl.tagline || ""} onChange={(e) => patchPlan(pl.id, { tagline: e.target.value })} className="w-full border border-zinc-200 rounded px-2.5 py-1.5" placeholder="Tagline" />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[9px] uppercase text-zinc-400 mb-0.5">Price/mo</label>
                      <input type="number" value={pl.monthlyPrice ?? 0} onChange={(e) => patchPlan(pl.id, { monthlyPrice: Number(e.target.value) })} className="w-full border border-zinc-200 rounded px-2 py-1.5" />
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase text-zinc-400 mb-0.5">Card Tone</label>
                      <select value={pl.tone || "blush"} onChange={(e) => patchPlan(pl.id, { tone: e.target.value })} className="w-full border border-zinc-200 rounded px-1.5 py-1.5">
                        <option value="blush">Blush</option>
                        <option value="pink">Pink Glam</option>
                        <option value="lilac">Lilac</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase text-zinc-400 mb-0.5">Badge</label>
                      <input value={pl.badge || ""} onChange={(e) => patchPlan(pl.id, { badge: e.target.value })} placeholder="Popular" className="w-full border border-zinc-200 rounded px-2 py-1.5" />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input type="checkbox" checked={!!pl.popular} onChange={(e) => patchPlan(pl.id, { popular: e.target.checked })} className="accent-zinc-900" />
                    Highlight as Most Popular
                  </label>
                  <input value={pl.ctaLabel || ""} onChange={(e) => patchPlan(pl.id, { ctaLabel: e.target.value })} placeholder="Button label" className="w-full border border-zinc-200 rounded px-2.5 py-1.5" />
                  <input value={pl.featuresHeading || ""} onChange={(e) => patchPlan(pl.id, { featuresHeading: e.target.value })} placeholder="Features heading" className="w-full border border-zinc-200 rounded px-2.5 py-1.5" />
                  <div>
                    <label className="block text-[9px] uppercase text-zinc-400 mb-0.5">Features (one per line)</label>
                    <textarea rows={5} value={(pl.features || []).join("\n")} onChange={(e) => patchPlan(pl.id, { features: e.target.value.split("\n") })} className="w-full border border-zinc-200 rounded px-2.5 py-1.5 text-[11px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Contact Page */}
      {subTab === "contact" && (
        <div className="bg-white border border-zinc-200 rounded p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Contact Photo</label>
            <button
              type="button"
              onClick={() =>
                setImageEdit({
                  title: "Edit Contact Page Picture",
                  image: site.contactPage?.image,
                  onSave: (img) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, image: img } })),
                })
              }
              className="w-full rounded overflow-hidden border border-zinc-200 relative group"
            >
              <EditorialImage image={site.contactPage?.image} defaultAspect="4 / 3" />
              <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] gap-1.5">
                <ImageIcon size={13} /> Replace / Align
              </span>
            </button>
          </div>
          <div className="md:col-span-7 space-y-3">
            <input value={site.contactPage?.eyebrow || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, eyebrow: e.target.value } }))} placeholder="Eyebrow" className="w-full border border-zinc-200 rounded px-3 py-2" />
            <input value={site.contactPage?.title || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, title: e.target.value } }))} placeholder="Title" className="w-full border border-zinc-200 rounded px-3 py-2" />
            <textarea rows={2} value={site.contactPage?.lead || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, lead: e.target.value } }))} placeholder="Lead text" className="w-full border border-zinc-200 rounded px-3 py-2" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input value={site.contactPage?.email || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, email: e.target.value } }))} placeholder="Email" className="border border-zinc-200 rounded px-3 py-2" />
              <input value={site.contactPage?.location || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, location: e.target.value } }))} placeholder="Location" className="border border-zinc-200 rounded px-3 py-2" />
              <input value={site.contactPage?.responseTime || ""} onChange={(e) => updateSite((p) => ({ ...p, contactPage: { ...p.contactPage, responseTime: e.target.value } }))} placeholder="Response time" className="border border-zinc-200 rounded px-3 py-2" />
            </div>
          </div>
        </div>
      )}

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
