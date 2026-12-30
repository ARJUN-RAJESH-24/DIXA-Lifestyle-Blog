import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useSite } from "../context/SiteContext";
import EditorialImage from "../components/EditorialImage";
import PostCard from "../components/PostCard";
import NewsletterBox from "../components/NewsletterBox";
import { formatDisplayDate } from "../lib/types";

export default function PostPage() {
  const { slug } = useParams();
  const { site } = useSite();

  const post = (site.posts || []).find((p) => p.slug === slug);

  const categoryMap = useMemo(() => {
    const m = {};
    for (const c of site.categories || []) m[c.slug] = c.name;
    return m;
  }, [site.categories]);

  const related = useMemo(() => {
    if (!post) return [];
    const sameCat = (site.posts || []).filter((p) => p.id !== post.id && p.category === post.category);
    const others = (site.posts || []).filter((p) => p.id !== post.id && p.category !== post.category);
    return [...sameCat, ...others].slice(0, 3);
  }, [post, site.posts]);

  if (!post) {
    return (
      <div className="editorial-wrapper py-24 text-center">
        <h1 className="font-heading italic text-[42px] mb-3">Story Not Found</h1>
        <p className="text-[var(--color-muted)] mb-6">This article may have been renamed or deleted.</p>
        <Link to="/" className="px-6 py-3 bg-[var(--color-dark)] text-white ui-label text-[9px]">
          Back to Home
        </Link>
      </div>
    );
  }

  let firstParagraphSeen = false;

  return (
    <article>
      {/* Header */}
      <header className="editorial-wrapper max-w-[820px] pt-10 pb-8 text-center">
        <div className="flex items-center justify-center gap-3 ui-label text-[9px] text-[var(--color-muted)] mb-4">
          <Link to={`/category/${post.category}`} className="text-[var(--color-ink)] hover:text-[var(--color-accent)]">
            {categoryMap[post.category] || post.category}
          </Link>
          <span>•</span>
          <span>{formatDisplayDate(post.date)}</span>
          {post.readTime && (
            <>
              <span>•</span>
              <span>{post.readTime}</span>
            </>
          )}
        </div>
        <h1 className="font-heading italic text-[38px] sm:text-[48px] md:text-[54px] leading-[1.12] text-[var(--color-ink)]">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-4 text-[18px] leading-[1.65] text-[var(--color-muted)] max-w-[660px] mx-auto">
            {post.excerpt}
          </p>
        )}
        <div className="mt-5 flex items-center justify-center gap-4 ui-label text-[9px] text-[var(--color-muted)]">
          <span>By {post.author || site.brand?.ownerName}</span>
        </div>
      </header>

      {/* Hero Cover Image */}
      <div className="editorial-wrapper max-w-[920px] mb-10">
        <EditorialImage image={{ ...post.coverImage, aspect: "16/9" }} defaultAspect="16 / 9" showCaption />
      </div>

      {/* Article Blocks */}
      <div className="editorial-wrapper max-w-[740px] pb-12 space-y-6">
        {(post.blocks || []).map((block) => {
          if (block.type === "paragraph") {
            const isFirst = !firstParagraphSeen;
            firstParagraphSeen = true;
            return (
              <p
                key={block.id}
                className={`text-[18.5px] leading-[1.85] text-[var(--color-ink)] whitespace-pre-line ${
                  isFirst ? "editorial-dropcap" : ""
                }`}
              >
                {block.text}
              </p>
            );
          }
          if (block.type === "heading") {
            return (
              <h2 key={block.id} className="font-heading italic text-[30px] leading-[1.25] pt-3">
                {block.text}
              </h2>
            );
          }
          if (block.type === "quote") {
            return (
              <blockquote
                key={block.id}
                className="my-8 py-6 px-6 border-l-2 border-[var(--color-accent)] bg-[var(--color-surface)]"
              >
                <p className="font-heading italic text-[24px] leading-[1.4]">&ldquo;{block.text}&rdquo;</p>
                {block.attribution && (
                  <cite className="block not-italic ui-label text-[9px] text-[var(--color-muted)] mt-3">
                    — {block.attribution}
                  </cite>
                )}
              </blockquote>
            );
          }
          if (block.type === "list") {
            return (
              <ul key={block.id} className="list-disc pl-6 space-y-2 text-[17.5px] leading-[1.75]">
                {(block.items || []).map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            );
          }
          if (block.type === "image") {
            return (
              <div key={block.id} className="my-6">
                <EditorialImage image={block.image} showCaption />
              </div>
            );
          }
          if (block.type === "divider") {
            return <hr key={block.id} className="border-[#e5e5e5] my-8" />;
          }
          return null;
        })}

        {/* Back & Author Box */}
        <div className="pt-8 mt-10 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center gap-6 bg-[var(--color-surface)] p-6">
          {site.aboutPage?.portrait?.src && (
            <div className="w-20 h-20 rounded-full overflow-hidden shrink-0">
              <EditorialImage image={site.aboutPage.portrait} fillParent />
            </div>
          )}
          <div className="text-center sm:text-left">
            <div className="ui-label text-[8.5px] text-[var(--color-muted)]">Written By</div>
            <div className="font-heading italic text-[24px]">{post.author || site.brand?.ownerName}</div>
            <p className="text-[14.5px] text-[var(--color-muted)] mt-1">{site.brand?.bio}</p>
          </div>
        </div>

        <div className="pt-4">
          <Link to="/" className="inline-flex items-center gap-2 ui-label text-[9px] hover:text-[var(--color-accent)]">
            <ArrowLeft size={12} />
            <span>Back to All Stories</span>
          </Link>
        </div>
      </div>

      {/* Related Stories */}
      {related.length > 0 && (
        <section className="py-14 border-t border-[#efefef]">
          <div className="editorial-wrapper">
            <h3 className="font-heading italic text-[30px] text-center mb-8">You May Also Love</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {related.map((r) => (
                <PostCard
                  key={r.id}
                  post={r}
                  categoryName={categoryMap[r.category] || r.category}
                  showExcerpt={false}
                  showShare={false}
                />
              ))}
            </div>
          </div>
        </section>
      )}
      <NewsletterBox />
    </article>
  );
}
