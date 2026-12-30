import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useSite } from "../context/SiteContext";
import PostCard from "../components/PostCard";
import NewsletterBox from "../components/NewsletterBox";

export default function PostsPage() {
  const { site } = useSite();
  const [activeCat, setActiveCat] = useState("all");
  const [query, setQuery] = useState("");

  const categoryMap = useMemo(() => {
    const m = {};
    for (const c of site.categories || []) m[c.slug] = c.name;
    return m;
  }, [site.categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (site.posts || []).filter((p) => {
      const catOk = activeCat === "all" || p.category === activeCat;
      const qOk =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.excerpt?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [site.posts, activeCat, query]);

  return (
    <div>
      <section className="py-12 md:py-16 border-b border-[var(--color-border)] bg-[var(--color-surface)]/75 text-center">
        <div className="editorial-wrapper max-w-[760px]">
          <div className="script-gold text-[46px] leading-none mb-1">All</div>
          <h1 className="font-heading text-[40px] md:text-[52px] tracking-[0.06em] uppercase leading-none text-[var(--color-ink)]">
            Posts
          </h1>
          <p className="text-[18px] text-[var(--color-muted)] mt-3">
            Explore every diary entry, style note, wellness ritual, and travel guide.
          </p>

          {/* Search */}
          <div className="mt-7 max-w-[420px] mx-auto relative">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories..."
              className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] pl-10 pr-4 py-2.5 text-[14px] outline-none focus:border-[var(--color-accent-deep)] rounded-full"
            />
          </div>

          {/* Category Pills */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCat("all")}
              className={`px-4 py-1.5 rounded-full ui-label text-[9px] border transition-colors ${
                activeCat === "all"
                  ? "bg-[var(--color-plum)] text-white border-[var(--color-plum)]"
                  : "bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-accent-deep)]"
              }`}
            >
              All ({(site.posts || []).length})
            </button>
            {(site.categories || []).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCat(c.slug)}
                className={`px-4 py-1.5 rounded-full ui-label text-[9px] border transition-colors ${
                  activeCat === c.slug
                    ? "bg-[var(--color-plum)] text-white border-[var(--color-plum)]"
                    : "bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-accent-deep)]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="editorial-wrapper">
          {filtered.length === 0 ? (
            <p className="text-center py-16 text-[var(--color-muted)] italic text-xl">
              No stories match your filter right now.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
              {filtered.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  categoryName={categoryMap[post.category] || post.category}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <NewsletterBox />
    </div>
  );
}
