import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { makeImage, moveItem, slugify, uid } from "../../lib/types";
import EditorialImage from "../EditorialImage";
import ImageEditorModal from "../ImageEditorModal";
import RichContentEditor from "../RichContentEditor";

export default function PostsTab({ initialEditId }) {
  const { site, updateSite } = useSite();
  const [selectedId, setSelectedId] = useState(initialEditId || site.posts?.[0]?.id || null);
  const [query, setQuery] = useState("");
  const [dragIdx, setDragIdx] = useState(null);
  const [editingCover, setEditingCover] = useState(false);

  const posts = site.posts || [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) => p.title?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
    );
  }, [posts, query]);

  const selected = posts.find((p) => p.id === selectedId) || null;

  const createPost = () => {
    const id = uid("post");
    const newPost = {
      id,
      slug: `new-story-${Date.now().toString(36)}`,
      title: "Untitled Editorial Story",
      category: site.categories?.[0]?.slug || "lifestyle",
      date: new Date().toISOString().slice(0, 10),
      author: site.brand?.ownerName || "",
      readTime: "4 min read",
      featured: false,
      excerpt: "Write a graceful one-line teaser for the homepage card.",
      coverImage: makeImage(
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
        "New story cover",
        { aspect: "card" }
      ),
      blocks: [
        { id: uid("blk"), type: "paragraph", text: "Begin your story here..." },
      ],
    };
    updateSite((prev) => ({ ...prev, posts: [newPost, ...(prev.posts || [])] }));
    setSelectedId(id);
  };

  const patchPost = (patch) => {
    if (!selected) return;
    updateSite((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === selected.id ? { ...p, ...patch } : p)),
    }));
  };

  const duplicatePost = (post) => {
    const copy = JSON.parse(JSON.stringify(post));
    copy.id = uid("post");
    copy.slug = `${post.slug}-copy-${Date.now().toString(36).slice(-3)}`;
    copy.title = `${post.title} (Copy)`;
    updateSite((prev) => ({ ...prev, posts: [copy, ...(prev.posts || [])] }));
    setSelectedId(copy.id);
  };

  const deletePost = (id) => {
    updateSite((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== id) }));
    if (selectedId === id) setSelectedId(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 font-sans">
      {/* Left: Post List */}
      <div className="xl:col-span-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-zinc-900 not-italic font-sans">
            Stories ({posts.length})
          </h3>
          <button
            type="button"
            onClick={createPost}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 text-white rounded text-xs font-medium hover:bg-amber-400 hover:text-black transition-colors"
          >
            <Plus size={13} /> New Story
          </button>
        </div>

        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter stories..."
            className="w-full border border-zinc-200 bg-white rounded pl-8 pr-3 py-2 text-xs outline-none focus:border-zinc-900"
          />
        </div>

        <div className="space-y-2 max-h-[68vh] overflow-y-auto studio-scroll pr-1">
          {filtered.map((post, idx) => {
            const realIdx = posts.findIndex((p) => p.id === post.id);
            const active = selectedId === post.id;
            return (
              <div
                key={post.id}
                draggable={!query.trim()}
                onDragStart={() => setDragIdx(realIdx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!query.trim() && dragIdx !== null && dragIdx !== realIdx) {
                    updateSite((prev) => ({ ...prev, posts: moveItem(prev.posts, dragIdx, realIdx) }));
                  }
                  setDragIdx(null);
                }}
                onClick={() => setSelectedId(post.id)}
                className={`p-2.5 rounded border bg-white flex gap-2.5 items-center cursor-pointer transition-all ${
                  active ? "border-zinc-900 ring-1 ring-zinc-900" : "border-zinc-200 hover:border-zinc-400"
                }`}
              >
                {!query.trim() && <GripVertical size={13} className="text-zinc-300 cursor-grab shrink-0" />}
                <div className="w-14 h-11 rounded overflow-hidden shrink-0 bg-zinc-100">
                  <EditorialImage image={post.coverImage} fillParent />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400 truncate">
                    {post.category} · {post.date}
                  </div>
                  <div className="text-xs font-medium text-zinc-900 truncate">{post.title}</div>
                </div>
                <div className="flex flex-col gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {!query.trim() && (
                    <>
                      <button type="button" disabled={idx === 0} onClick={() => updateSite((p) => ({ ...p, posts: moveItem(p.posts, realIdx, realIdx - 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-25"><ArrowUp size={11} /></button>
                      <button type="button" disabled={idx === filtered.length - 1} onClick={() => updateSite((p) => ({ ...p, posts: moveItem(p.posts, realIdx, realIdx + 1) }))} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-25"><ArrowDown size={11} /></button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Story Editor */}
      <div className="xl:col-span-8">
        {!selected ? (
          <div className="bg-white border border-zinc-200 rounded p-12 text-center text-xs text-zinc-500">
            Select a story or click &ldquo;New Story&rdquo; to begin writing.
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded p-5 space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
              <h3 className="text-sm font-semibold text-zinc-900 not-italic font-sans truncate">
                Editing Story
              </h3>
              <div className="flex items-center gap-2">
                <Link
                  to={`/post/${selected.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-200 rounded hover:border-zinc-900"
                >
                  <ExternalLink size={12} /> View
                </Link>
                <button
                  type="button"
                  onClick={() => duplicatePost(selected)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-200 rounded hover:border-zinc-900"
                >
                  <Copy size={12} /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => deletePost(selected.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>

            {/* Cover Photo */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                Cover Picture
              </label>
              <button
                type="button"
                onClick={() => setEditingCover(true)}
                className="w-full max-w-[460px] rounded overflow-hidden border border-zinc-200 relative group hover:border-zinc-900"
              >
                <EditorialImage image={selected.coverImage} defaultAspect="370 / 256" />
                <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="inline-flex items-center gap-1.5 bg-white text-black px-3 py-1.5 rounded text-[11px] font-medium">
                    <ImageIcon size={12} /> Replace / Align Cover
                  </span>
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Title</label>
                <input
                  value={selected.title}
                  onChange={(e) => patchPost({ title: e.target.value })}
                  className="w-full border border-zinc-200 rounded px-3 py-2 text-sm font-medium outline-none focus:border-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">URL Slug</label>
                <div className="flex gap-1.5">
                  <input
                    value={selected.slug}
                    onChange={(e) => patchPost({ slug: slugify(e.target.value) })}
                    className="flex-1 border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => patchPost({ slug: slugify(selected.title) })}
                    className="px-2.5 border border-zinc-200 rounded text-[10px] hover:bg-zinc-50"
                  >
                    Auto
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Category</label>
                <select
                  value={selected.category}
                  onChange={(e) => patchPost({ category: e.target.value })}
                  className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                >
                  {(site.categories || []).map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Publish Date</label>
                <input
                  type="date"
                  value={selected.date || ""}
                  onChange={(e) => patchPost({ date: e.target.value })}
                  className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Author</label>
                  <input
                    value={selected.author || ""}
                    onChange={(e) => patchPost({ author: e.target.value })}
                    className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Read Time</label>
                  <input
                    value={selected.readTime || ""}
                    onChange={(e) => patchPost({ readTime: e.target.value })}
                    className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Short Excerpt (shown on cards)</label>
              <textarea
                rows={2}
                value={selected.excerpt || ""}
                onChange={(e) => patchPost({ excerpt: e.target.value })}
                className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900 resize-y"
              />
            </div>

            <div className="pt-3 border-t border-zinc-100">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Article Body Blocks (Drag &amp; Drop to Reorder)
              </label>
              <RichContentEditor
                blocks={selected.blocks || []}
                onChange={(nextBlocks) => patchPost({ blocks: nextBlocks })}
              />
            </div>
          </div>
        )}
      </div>

      {editingCover && selected && (
        <ImageEditorModal
          title="Edit Story Cover Picture"
          image={selected.coverImage}
          onSave={(img) => patchPost({ coverImage: img })}
          onClose={() => setEditingCover(false)}
        />
      )}
    </div>
  );
}
