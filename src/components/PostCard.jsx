import React from "react";
import { Link } from "react-router-dom";
import { Facebook, Instagram, Share2 } from "lucide-react";
import EditorialImage from "./EditorialImage";
import { formatDisplayDate } from "../lib/types";

export default function PostCard({
  post,
  categoryName,
  showExcerpt = true,
  showMeta = true,
  showShare = true,
}) {
  const catLabel = categoryName || post.category;

  return (
    <article className="editorial-card-lift flex flex-col h-full min-w-0 group">
      <Link to={`/post/${post.slug}`} className="block overflow-hidden">
        <EditorialImage
          image={post.coverImage}
          defaultAspect="370 / 256"
          imgClassName="group-hover:scale-[1.03]"
        />
      </Link>

      <div className="pt-4 pb-3 flex flex-col flex-1 text-center">
        {showMeta && (
          <div className="flex items-center justify-center gap-2.5 ui-label text-[9px] text-[var(--color-ink)] mb-2">
            <Link
              to={`/category/${post.category}`}
              className="hover:text-[var(--color-accent)] transition-colors"
            >
              {catLabel}
            </Link>
            {post.date && (
              <>
                <span className="text-[var(--color-border)]">•</span>
                <span className="text-[var(--color-muted)]">{formatDisplayDate(post.date)}</span>
              </>
            )}
          </div>
        )}

        <h2 className="font-heading italic text-[22px] sm:text-[23px] leading-[1.3] text-[var(--color-ink)] mb-2.5 break-words">
          <Link
            to={`/post/${post.slug}`}
            className="hover:opacity-70 transition-opacity"
          >
            {post.title}
          </Link>
        </h2>

        {showExcerpt && post.excerpt && (
          <p className="text-[15.5px] leading-[1.6] text-[var(--color-muted)] line-clamp-3 mb-4">
            {post.excerpt}
          </p>
        )}

        {showShare && (
          <div className="mt-auto pt-3 border-t border-[#efefef] flex items-center justify-center gap-4 text-[#8c919b]">
            <Link
              to={`/post/${post.slug}`}
              className="ui-label text-[8.5px] text-[var(--color-ink)] hover:text-[var(--color-accent-deep)] transition-all mr-2 inline-flex items-center gap-1"
            >
              <span>Read More</span>
              <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin + "/post/" + post.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              className="hover:text-[var(--color-ink)] transition-colors"
            >
              <Facebook size={12} />
            </a>
            <a
              href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(window.location.origin + "/post/" + post.slug)}&description=${encodeURIComponent(post.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Pin story"
              className="hover:text-[var(--color-ink)] transition-colors"
            >
              <Share2 size={12} />
            </a>
            <Link
              to={`/post/${post.slug}`}
              aria-label="View story"
              className="hover:text-[var(--color-ink)] transition-colors"
            >
              <Instagram size={12} />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
