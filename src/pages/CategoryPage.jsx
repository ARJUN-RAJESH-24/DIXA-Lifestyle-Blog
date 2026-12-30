import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import PostCard from "../components/PostCard";
import NewsletterBox from "../components/NewsletterBox";

export default function CategoryPage() {
  const { slug } = useParams();
  const { site } = useSite();

  const category = (site.categories || []).find((c) => c.slug === slug);
  const categoryMap = useMemo(() => {
    const m = {};
    for (const c of site.categories || []) m[c.slug] = c.name;
    return m;
  }, [site.categories]);

  const posts = (site.posts || []).filter((p) => p.category === slug);

  return (
    <div>
      <section className="py-12 border-b border-[#efefef] text-center bg-[var(--color-surface)]">
        <div className="editorial-wrapper max-w-[700px]">
          <div className="ui-label text-[9px] text-[var(--color-muted)] mb-2">Category Archive</div>
          <h1 className="font-heading italic text-[46px] md:text-[54px] leading-tight">
            {category?.name || slug?.replace(/-/g, " ")}
          </h1>
          {category?.description && (
            <p className="text-[17px] text-[var(--color-muted)] mt-3">{category.description}</p>
          )}
        </div>
      </section>

      <section className="py-14">
        <div className="editorial-wrapper">
          {posts.length === 0 ? (
            <div className="text-center py-16">
              <p className="font-heading italic text-[26px] text-[var(--color-muted)]">
                No stories published in this category yet.
              </p>
              <Link
                to="/posts"
                className="inline-block mt-5 px-6 py-2.5 bg-[var(--color-dark)] text-white ui-label text-[9px]"
              >
                Explore All Posts
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
              {posts.map((post) => (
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
