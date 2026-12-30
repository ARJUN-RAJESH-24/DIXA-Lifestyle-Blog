import React, { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Image as ImageIcon,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
  X,
  FolderOpen,
  Link2,
  Sliders,
} from "lucide-react";
import { compressImageFile } from "../lib/storage";
import { uploadFileRemote, resolveApiUrl } from "../lib/api";
import { getAspectStyle, getImageFilter, normalizeImage } from "../lib/types";
import { useSite } from "../context/SiteContext";

const FILTER_PRESETS = [
  { id: "orig", label: "Original", brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0 },
  { id: "warm", label: "Warm Film", brightness: 104, contrast: 96, saturate: 92, grayscale: 0, sepia: 18 },
  { id: "noir", label: "Noir", brightness: 102, contrast: 118, saturate: 0, grayscale: 100, sepia: 0 },
  { id: "crisp", label: "Crisp", brightness: 103, contrast: 112, saturate: 110, grayscale: 0, sepia: 0 },
  { id: "soft", label: "Soft Matte", brightness: 108, contrast: 88, saturate: 84, grayscale: 0, sepia: 6 },
];

export default function ImageEditorModal({
  image,
  onSave,
  onClose,
  title = "Picture Studio",
  showLayoutControls = true,
}) {
  const { site, addMediaItem, adminAuth } = useSite();
  const [draft, setDraft] = useState(() => normalizeImage(image));
  const [tab, setTab] = useState("frame"); // "frame" | "replace" | "library" | "filters"
  const [urlInput, setUrlInput] = useState(draft.src?.startsWith("data:") ? "" : draft.src || "");
  const [uploading, setUploading] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const canvasRef = useRef(null);
  const panStartRef = useRef(null);
  const fileInputRef = useRef(null);

  const patch = (obj) => setDraft((prev) => ({ ...prev, ...obj }));

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUploading(true);
    try {
      let imageSrc = "";
      if (adminAuth?.isAuthenticated && adminAuth?.token) {
        try {
          const uploaded = await uploadFileRemote(file, adminAuth.token);
          if (uploaded?.url) imageSrc = uploaded.url;
        } catch {
          // fallback to compressed data URL
        }
      }
      if (!imageSrc) {
        imageSrc = await compressImageFile(file, 1800, 0.85);
      }
      const next = { ...draft, src: imageSrc, alt: draft.alt || file.name.replace(/\.[^.]+$/, ""), x: 50, y: 50, zoom: 100 };
      setDraft(next);
      setUrlInput("");
      addMediaItem({ src: imageSrc, alt: next.alt });
      setTab("frame");
    } finally {
      setUploading(false);
    }
  };

  // Drag focal point directly on preview canvas
  const handlePointerDown = (e) => {
    if (!draft.src) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      px: e.clientX,
      py: e.clientY,
      startX: draft.x ?? 50,
      startY: draft.y ?? 50,
    };
  };

  const handlePointerMove = (e) => {
    if (!isPanning || !panStartRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dx = e.clientX - panStartRef.current.px;
    const dy = e.clientY - panStartRef.current.py;
    // Move focal point opposite to drag for natural "move the photo" feel
    const nx = Math.max(0, Math.min(100, panStartRef.current.startX - (dx / rect.width) * 100));
    const ny = Math.max(0, Math.min(100, panStartRef.current.startY - (dy / rect.height) * 100));
    patch({ x: Math.round(nx), y: Math.round(ny) });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const previewAspect = getAspectStyle(draft.aspect, "16 / 10");

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-[1040px] max-h-[92vh] flex flex-col rounded-sm shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#e5e5e5] flex items-center justify-between bg-[#fafafa]">
          <div className="flex items-center gap-2.5">
            <ImageIcon size={16} />
            <h3 className="font-sans text-[13px] font-semibold tracking-wide uppercase text-zinc-900 not-italic">
              {title}
            </h3>
            <span className="hidden sm:inline text-[11px] text-zinc-500">
              Drag directly on the image to reposition focal point
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left: Live Interactive Canvas */}
          <div
            className={`lg:col-span-7 bg-[#f2f1ee] p-5 sm:p-7 flex flex-col items-center justify-center overflow-auto ${
              isDraggingFile ? "ring-4 ring-inset ring-amber-400" : ""
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) handleFile(f);
            }}
          >
            <div
              className="w-full transition-all"
              style={{
                maxWidth: draft.align === "full" ? "100%" : `${Math.min(100, Math.max(25, draft.widthPct || 100))}%`,
              }}
            >
              <div
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative w-full overflow-hidden bg-zinc-200 shadow-md select-none ${
                  draft.src ? (isPanning ? "cursor-grabbing" : "cursor-grab") : ""
                }`}
                style={{
                  aspectRatio: previewAspect || "16 / 10",
                  borderRadius: draft.radius ? `${draft.radius}px` : undefined,
                  touchAction: "none",
                }}
              >
                {draft.src ? (
                  <>
                    <img
                      src={resolveApiUrl(draft.src)}
                      alt={draft.alt || ""}
                      draggable={false}
                      className="w-full h-full pointer-events-none"
                      style={{
                        objectFit: draft.fit || "cover",
                        objectPosition: `${draft.x ?? 50}% ${draft.y ?? 50}%`,
                        transform: `scale(${(draft.zoom ?? 100) / 100}) rotate(${draft.rotate ?? 0}deg)`,
                        transformOrigin: `${draft.x ?? 50}% ${draft.y ?? 50}%`,
                        filter: getImageFilter(draft),
                      }}
                    />
                    {/* Rule of thirds guide overlay */}
                    <div className="pointer-events-none absolute inset-0 opacity-35">
                      <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/80" />
                      <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/80" />
                      <div className="absolute top-1/3 left-0 right-0 h-px bg-white/80" />
                      <div className="absolute top-2/3 left-0 right-0 h-px bg-white/80" />
                    </div>
                    {/* Focal point pin */}
                    <div
                      className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white bg-amber-400/90 shadow"
                      style={{ left: `${draft.x ?? 50}%`, top: `${draft.y ?? 50}%` }}
                    />
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 p-6 text-center">
                    <Upload size={28} className="mb-2 opacity-60" />
                    <p className="text-sm font-medium">Drop a picture here or click Replace</p>
                  </div>
                )}
              </div>
              {draft.caption && (
                <p className="mt-2.5 text-center text-[13px] italic text-zinc-600">{draft.caption}</p>
              )}
            </div>

            {/* Quick bar under canvas */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[11px] font-sans text-zinc-600">
              <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded border border-zinc-200">
                <Move size={12} /> X: {draft.x ?? 50}% · Y: {draft.y ?? 50}%
              </span>
              <span className="bg-white px-2.5 py-1 rounded border border-zinc-200">
                Zoom: {draft.zoom ?? 100}%
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 bg-zinc-900 text-white px-3 py-1 rounded hover:bg-zinc-700"
              >
                <Upload size={12} /> {uploading ? "Processing..." : "Upload Picture"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
          </div>

          {/* Right: Controls Panel */}
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#e5e5e5] flex flex-col min-h-0 font-sans">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-[#e5e5e5] bg-[#fafafa] text-[11px] font-medium">
              {[
                { id: "frame", label: "Align", icon: Move },
                { id: "replace", label: "Replace", icon: Link2 },
                { id: "library", label: "Library", icon: FolderOpen },
                { id: "filters", label: "Tone", icon: Sliders },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
                    tab === t.id
                      ? "border-zinc-900 text-zinc-900 bg-white"
                      : "border-transparent text-zinc-500 hover:text-zinc-900"
                  }`}
                >
                  <t.icon size={12} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-5 text-[12px]">
              {tab === "frame" && (
                <>
                  {/* Fit */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                      Image Fit
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {["cover", "contain"].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => patch({ fit: f })}
                          className={`py-2 border rounded text-xs capitalize ${
                            draft.fit === f
                              ? "bg-zinc-900 text-white border-zinc-900"
                              : "border-zinc-200 hover:border-zinc-400"
                          }`}
                        >
                          {f === "cover" ? "Cover (Fill Frame)" : "Contain (Show All)"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect Ratio */}
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                      Frame Aspect Ratio
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        ["auto", "Auto"],
                        ["banner", "Banner"],
                        ["card", "Card"],
                        ["16/9", "16:9"],
                        ["3/2", "3:2"],
                        ["4/3", "4:3"],
                        ["4/5", "4:5"],
                        ["1/1", "1:1"],
                      ].map(([val, lbl]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => patch({ aspect: val })}
                          className={`py-1.5 border rounded text-[11px] ${
                            draft.aspect === val
                              ? "bg-zinc-900 text-white border-zinc-900"
                              : "border-zinc-200 hover:border-zinc-400"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {showLayoutControls && (
                    <>
                      {/* Horizontal Alignment */}
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                          Alignment on Page
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[
                            { id: "left", label: "Left", icon: AlignLeft },
                            { id: "center", label: "Center", icon: AlignCenter },
                            { id: "right", label: "Right", icon: AlignRight },
                            { id: "full", label: "Full", icon: Maximize2 },
                          ].map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => patch({ align: a.id, widthPct: a.id === "full" ? 100 : draft.widthPct })}
                              className={`py-2 border rounded flex items-center justify-center gap-1 text-[11px] ${
                                draft.align === a.id
                                  ? "bg-zinc-900 text-white border-zinc-900"
                                  : "border-zinc-200 hover:border-zinc-400"
                              }`}
                            >
                              <a.icon size={12} />
                              <span>{a.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Width % */}
                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                            Width
                          </label>
                          <span className="text-zinc-600">{draft.align === "full" ? 100 : draft.widthPct ?? 100}%</span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={100}
                          value={draft.align === "full" ? 100 : draft.widthPct ?? 100}
                          onChange={(e) => patch({ widthPct: Number(e.target.value), align: draft.align === "full" ? "center" : draft.align })}
                          className="w-full accent-zinc-900"
                        />
                      </div>
                    </>
                  )}

                  {/* Zoom */}
                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Zoom
                      </label>
                      <span className="text-zinc-600">{draft.zoom ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={250}
                      value={draft.zoom ?? 100}
                      onChange={(e) => patch({ zoom: Number(e.target.value) })}
                      className="w-full accent-zinc-900"
                    />
                  </div>

                  {/* Position X / Y */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Focal X</label>
                        <span>{draft.x ?? 50}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.x ?? 50}
                        onChange={(e) => patch({ x: Number(e.target.value) })}
                        className="w-full accent-zinc-900"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Focal Y</label>
                        <span>{draft.y ?? 50}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.y ?? 50}
                        onChange={(e) => patch({ y: Number(e.target.value) })}
                        className="w-full accent-zinc-900"
                      />
                    </div>
                  </div>

                  {/* Rotate */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Rotate ({draft.rotate ?? 0}°)
                      </label>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => patch({ rotate: (draft.rotate ?? 0) - 90 })}
                          className="p-1 border border-zinc-200 rounded hover:bg-zinc-100"
                          title="Rotate left 90°"
                        >
                          <RotateCcw size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => patch({ rotate: 0 })}
                          className="px-2 py-0.5 text-[10px] border border-zinc-200 rounded hover:bg-zinc-100"
                        >
                          0°
                        </button>
                        <button
                          type="button"
                          onClick={() => patch({ rotate: (draft.rotate ?? 0) + 90 })}
                          className="p-1 border border-zinc-200 rounded hover:bg-zinc-100"
                          title="Rotate right 90°"
                        >
                          <RotateCw size={12} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={draft.rotate ?? 0}
                      onChange={(e) => patch({ rotate: Number(e.target.value) })}
                      className="w-full accent-zinc-900"
                    />
                  </div>

                  {/* Corner Radius */}
                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Corner Radius
                      </label>
                      <span>{draft.radius ?? 0}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      value={draft.radius ?? 0}
                      onChange={(e) => patch({ radius: Number(e.target.value) })}
                      className="w-full accent-zinc-900"
                    />
                  </div>

                  {/* Alt & Caption */}
                  <div className="space-y-3 pt-2 border-t border-zinc-100">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Alt Text
                      </label>
                      <input
                        type="text"
                        value={draft.alt || ""}
                        onChange={(e) => patch({ alt: e.target.value })}
                        placeholder="Describe this photo"
                        className="w-full border border-zinc-200 rounded px-3 py-2 text-xs outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Caption (optional)
                      </label>
                      <input
                        type="text"
                        value={draft.caption || ""}
                        onChange={(e) => patch({ caption: e.target.value })}
                        placeholder="Subtle editorial caption below image"
                        className="w-full border border-zinc-200 rounded px-3 py-2 text-xs outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>
                </>
              )}

              {tab === "replace" && (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-zinc-300 rounded-md p-8 text-center hover:border-zinc-900 hover:bg-zinc-50 transition-colors"
                  >
                    <Upload size={26} className="mx-auto text-zinc-500 mb-2" />
                    <p className="text-sm font-medium text-zinc-900">
                      {uploading ? "Uploading & optimizing..." : "Click to upload from your computer"}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      JPG, PNG, WebP, SVG · Auto-saved to IndexedDB
                    </p>
                  </button>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Or Paste Image URL
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="flex-1 border border-zinc-200 rounded px-3 py-2 text-xs outline-none focus:border-zinc-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (urlInput.trim()) {
                            patch({ src: urlInput.trim(), x: 50, y: 50, zoom: 100 });
                            addMediaItem({ src: urlInput.trim(), alt: draft.alt || "External image" });
                          }
                        }}
                        className="px-4 py-2 bg-zinc-900 text-white rounded text-xs hover:bg-zinc-700"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => patch({ src: "" })}
                    className="inline-flex items-center gap-1.5 text-red-600 text-xs hover:underline"
                  >
                    <Trash2 size={13} /> Remove current image
                  </button>
                </div>
              )}

              {tab === "library" && (
                <div>
                  <p className="text-[11px] text-zinc-500 mb-3">
                    Select any previously uploaded or saved picture to replace this slot.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(site.mediaLibrary || []).map((m, idx) => (
                      <button
                        key={m.id || idx}
                        type="button"
                        onClick={() => patch({ src: m.src, alt: m.alt || draft.alt, x: 50, y: 50, zoom: 100 })}
                        className={`relative aspect-square overflow-hidden rounded border-2 ${
                          draft.src === m.src ? "border-amber-400" : "border-transparent hover:border-zinc-400"
                        }`}
                      >
                        <img src={resolveApiUrl(m.src)} alt={m.alt || ""} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                  {(site.mediaLibrary || []).length === 0 && (
                    <p className="text-zinc-400 text-center py-8 text-xs">No saved media yet.</p>
                  )}
                </div>
              )}

              {tab === "filters" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                      Editorial Presets
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {FILTER_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            patch({
                              brightness: p.brightness,
                              contrast: p.contrast,
                              saturate: p.saturate,
                              grayscale: p.grayscale,
                              sepia: p.sepia,
                            })
                          }
                          className="py-2 border border-zinc-200 rounded text-[11px] hover:border-zinc-900"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {[
                    ["brightness", "Brightness", 50, 150],
                    ["contrast", "Contrast", 50, 150],
                    ["saturate", "Saturation", 0, 200],
                    ["grayscale", "Black & White", 0, 100],
                    ["sepia", "Warmth (Sepia)", 0, 100],
                  ].map(([key, label, min, max]) => (
                    <div key={key}>
                      <div className="flex justify-between mb-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          {label}
                        </label>
                        <span>{draft[key] ?? (key === "grayscale" || key === "sepia" ? 0 : 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={draft[key] ?? (key === "grayscale" || key === "sepia" ? 0 : 100)}
                        onChange={(e) => patch({ [key]: Number(e.target.value) })}
                        className="w-full accent-zinc-900"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-3.5 border-t border-[#e5e5e5] bg-[#fafafa] flex items-center justify-between gap-2 font-sans">
              <button
                type="button"
                onClick={() =>
                  patch({
                    x: 50,
                    y: 50,
                    zoom: 100,
                    rotate: 0,
                    brightness: 100,
                    contrast: 100,
                    saturate: 100,
                    grayscale: 0,
                    sepia: 0,
                  })
                }
                className="text-xs text-zinc-600 hover:text-zinc-900"
              >
                Reset Adjustments
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-zinc-300 rounded text-xs hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    onClose();
                  }}
                  className="px-5 py-2 bg-zinc-900 text-white rounded text-xs font-medium hover:bg-amber-400 hover:text-black transition-colors"
                >
                  Save Picture
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
