import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Image as ImageIcon,
  List,
  Minus,
  Plus,
  Quote,
  Trash2,
  Type,
  Heading2,
} from "lucide-react";
import { makeImage, moveItem, uid } from "../lib/types";
import EditorialImage from "./EditorialImage";
import ImageEditorModal from "./ImageEditorModal";

const BLOCK_TYPES = [
  { type: "paragraph", label: "Paragraph", icon: Type },
  { type: "heading", label: "Heading", icon: Heading2 },
  { type: "quote", label: "Quote", icon: Quote },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "list", label: "List", icon: List },
  { type: "divider", label: "Divider", icon: Minus },
];

export default function RichContentEditor({ blocks = [], onChange }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [editingImageBlockId, setEditingImageBlockId] = useState(null);

  const addBlock = (type) => {
    let block;
    if (type === "paragraph") block = { id: uid("blk"), type, text: "" };
    else if (type === "heading") block = { id: uid("blk"), type, text: "Section Heading" };
    else if (type === "quote") block = { id: uid("blk"), type, text: "", attribution: "" };
    else if (type === "list") block = { id: uid("blk"), type, items: ["First point", "Second point"] };
    else if (type === "image") block = { id: uid("blk"), type, image: makeImage("", "Article photo", { align: "center", widthPct: 90, aspect: "16/9" }) };
    else block = { id: uid("blk"), type: "divider" };
    onChange([...(blocks || []), block]);
    if (type === "image") setEditingImageBlockId(block.id);
  };

  const updateBlock = (id, patch) => {
    onChange((blocks || []).map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id) => {
    onChange((blocks || []).filter((b) => b.id !== id));
  };

  const editingImageBlock = (blocks || []).find((b) => b.id === editingImageBlockId);

  return (
    <div className="space-y-3 font-sans">
      {(blocks || []).map((block, idx) => (
        <div
          key={block.id}
          draggable
          onDragStart={() => setDragIdx(idx)}
          onDragOver={(e) => {
            e.preventDefault();
            if (overIdx !== idx) setOverIdx(idx);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (dragIdx !== null && dragIdx !== idx) {
              onChange(moveItem(blocks, dragIdx, idx));
            }
            setDragIdx(null);
            setOverIdx(null);
          }}
          onDragEnd={() => {
            setDragIdx(null);
            setOverIdx(null);
          }}
          className={`border rounded bg-white p-3 transition-all ${
            overIdx === idx && dragIdx !== idx ? "border-amber-400 ring-2 ring-amber-200" : "border-zinc-200"
          }`}
        >
          {/* Block header bar */}
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-100">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-zinc-500">
              <GripVertical size={13} className="cursor-grab text-zinc-400" />
              <span>{block.type}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onChange(moveItem(blocks, idx, idx - 1))}
                className="p-1 text-zinc-400 hover:text-zinc-900 disabled:opacity-30"
              >
                <ArrowUp size={12} />
              </button>
              <button
                type="button"
                disabled={idx === blocks.length - 1}
                onClick={() => onChange(moveItem(blocks, idx, idx + 1))}
                className="p-1 text-zinc-400 hover:text-zinc-900 disabled:opacity-30"
              >
                <ArrowDown size={12} />
              </button>
              <button
                type="button"
                onClick={() => removeBlock(block.id)}
                className="p-1 text-zinc-400 hover:text-red-600"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>

          {block.type === "paragraph" && (
            <textarea
              rows={3}
              value={block.text || ""}
              onChange={(e) => updateBlock(block.id, { text: e.target.value })}
              placeholder="Write your paragraph..."
              className="w-full text-[13px] leading-relaxed outline-none resize-y text-zinc-800"
            />
          )}

          {block.type === "heading" && (
            <input
              type="text"
              value={block.text || ""}
              onChange={(e) => updateBlock(block.id, { text: e.target.value })}
              placeholder="Subheading text"
              className="w-full font-serif italic text-xl outline-none text-zinc-900"
            />
          )}

          {block.type === "quote" && (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={block.text || ""}
                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                placeholder="Quote text..."
                className="w-full italic text-[14px] border-l-2 border-amber-400 pl-3 outline-none resize-y"
              />
              <input
                type="text"
                value={block.attribution || ""}
                onChange={(e) => updateBlock(block.id, { attribution: e.target.value })}
                placeholder="Attribution (optional)"
                className="w-full text-[11px] text-zinc-600 border border-zinc-200 rounded px-2 py-1 outline-none"
              />
            </div>
          )}

          {block.type === "list" && (
            <textarea
              rows={4}
              value={(block.items || []).join("\n")}
              onChange={(e) =>
                updateBlock(block.id, { items: e.target.value.split("\n") })
              }
              placeholder="One bullet point per line..."
              className="w-full text-[13px] outline-none resize-y leading-relaxed"
            />
          )}

          {block.type === "image" && (
            <div className="space-y-2">
              <div
                onClick={() => setEditingImageBlockId(block.id)}
                className="cursor-pointer group relative border border-dashed border-zinc-200 rounded p-2 hover:border-zinc-500"
              >
                <EditorialImage image={block.image} defaultAspect="16 / 9" showCaption />
                <div className="mt-2 text-center">
                  <span className="inline-flex items-center gap-1.5 text-[11px] bg-zinc-900 text-white px-3 py-1 rounded">
                    <ImageIcon size={12} /> Click to Replace, Align &amp; Style Picture
                  </span>
                </div>
              </div>
            </div>
          )}

          {block.type === "divider" && (
            <hr className="border-zinc-300 my-2" />
          )}
        </div>
      ))}

      {/* Add block toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mr-1">
          <Plus size={11} className="inline -mt-0.5" /> Add Block:
        </span>
        {BLOCK_TYPES.map((bt) => (
          <button
            key={bt.type}
            type="button"
            onClick={() => addBlock(bt.type)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] border border-zinc-200 rounded bg-white hover:border-zinc-900 hover:bg-zinc-50 transition-colors"
          >
            <bt.icon size={12} />
            <span>{bt.label}</span>
          </button>
        ))}
      </div>

      {editingImageBlock && (
        <ImageEditorModal
          title="Edit Article Image"
          image={editingImageBlock.image}
          onSave={(nextImg) => updateBlock(editingImageBlock.id, { image: nextImg })}
          onClose={() => setEditingImageBlockId(null)}
        />
      )}
    </div>
  );
}
