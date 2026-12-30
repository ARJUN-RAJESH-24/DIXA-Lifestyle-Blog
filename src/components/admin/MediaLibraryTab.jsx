import React, { useRef, useState } from "react";
import { Copy, Edit3, Plus, Trash2, Upload, Check } from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { compressImageFile } from "../../lib/storage";
import { uploadFileRemote } from "../../lib/api";
import { makeImage, uid } from "../../lib/types";
import EditorialImage from "../EditorialImage";
import ImageEditorModal from "../ImageEditorModal";

export default function MediaLibraryTab() {
  const { site, updateSite, addMediaItem, adminAuth } = useSite();
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [editingIdx, setEditingIdx] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const fileRef = useRef(null);

  const items = site.mediaLibrary || [];

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        let imageSrc = "";
        if (adminAuth?.isAuthenticated && adminAuth?.token) {
          try {
            const uploaded = await uploadFileRemote(file, adminAuth.token);
            if (uploaded?.url) imageSrc = uploaded.url;
          } catch {
            // fallback
          }
        }
        if (!imageSrc) imageSrc = await compressImageFile(file, 1800, 0.85);
        addMediaItem({ id: uid("media"), ...makeImage(imageSrc, file.name.replace(/\.[^.]+$/, "")) });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5 font-sans text-xs">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer?.files);
        }}
        className="border-2 border-dashed border-zinc-300 bg-white rounded-md p-8 text-center hover:border-zinc-900 transition-colors"
      >
        <Upload size={26} className="mx-auto text-zinc-400 mb-2" />
        <p className="text-sm font-medium text-zinc-900">
          {uploading ? "Processing & saving images..." : "Drag & drop pictures here, or click to upload"}
        </p>
        <p className="text-[11px] text-zinc-500 mt-1 mb-4">
          Stored safely in IndexedDB. Reuse any picture anywhere across posts, banners, galleries &amp; pages.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2 bg-zinc-900 text-white rounded text-xs font-medium hover:bg-amber-400 hover:text-black transition-colors"
          >
            Choose Files
          </button>
          <input ref={fileRef} type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          <div className="flex gap-1.5">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste image URL..."
              className="border border-zinc-300 rounded px-3 py-1.5 w-60 outline-none focus:border-zinc-900"
            />
            <button
              type="button"
              onClick={() => {
                if (!urlInput.trim()) return;
                addMediaItem({ id: uid("media"), ...makeImage(urlInput.trim(), "Saved image") });
                setUrlInput("");
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-300 rounded bg-white hover:bg-zinc-100"
            >
              <Plus size={12} /> Add URL
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {items.map((img, idx) => (
          <div key={img.id || idx} className="bg-white border border-zinc-200 rounded overflow-hidden flex flex-col">
            <button
              type="button"
              onClick={() => setEditingIdx(idx)}
              className="aspect-square overflow-hidden relative group bg-zinc-100"
            >
              <EditorialImage image={img} fillParent />
              <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white gap-1 text-[11px]">
                <Edit3 size={12} /> Edit
              </span>
            </button>
            <div className="p-2 flex items-center justify-between gap-1">
              <span className="text-[11px] text-zinc-600 truncate">{img.alt || "Untitled"}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(img.src || "");
                    setCopiedIdx(idx);
                    setTimeout(() => setCopiedIdx(null), 1500);
                  }}
                  title="Copy image source"
                  className="p-1 text-zinc-400 hover:text-zinc-900"
                >
                  {copiedIdx === idx ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() => updateSite((p) => ({ ...p, mediaLibrary: p.mediaLibrary.filter((_, i) => i !== idx) }))}
                  title="Delete from library"
                  className="p-1 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editingIdx !== null && items[editingIdx] && (
        <ImageEditorModal
          title="Edit Library Picture"
          image={items[editingIdx]}
          onSave={(next) =>
            updateSite((p) => ({
              ...p,
              mediaLibrary: p.mediaLibrary.map((m, i) => (i === editingIdx ? { ...next, id: m.id } : m)),
            }))
          }
          onClose={() => setEditingIdx(null)}
        />
      )}
    </div>
  );
}
