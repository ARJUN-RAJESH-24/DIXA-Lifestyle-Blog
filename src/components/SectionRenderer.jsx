import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSite } from "../context/SiteContext";
import EditorialImage from "./EditorialImage";
import PostCard from "./PostCard";
import SpotlightCarousel from "./SpotlightCarousel";
import InstagramStrip from "./InstagramStrip";
import NewsletterBox from "./NewsletterBox";
import ScrollReveal from "./ScrollReveal";
import { safeHref } from "../lib/types";

export default function SectionRenderer({ section }) {
  const { site } = useSite();
  const [page, setPage] = useState(1);

  const categoryMap = useMemo(() => {
    const m = {};
    for (const c of site.categories || []) m[c.slug] = c.name;
    return m;
  }, [site.categories]);

  if (!section || section.enabled === false) return null;
  const d = section.data || {};

  switch (section.type) {
    case "hero": {
      const isExternal = /^https?:\/\//i.test(d.ctaLink || "");
      const overlay = (d.overlayOpacity ?? 12) / 100;
      const heightPx = d.height || 480;
      const isLeft = d.textAlign === "left";
      return (
        <section className="py-5 md:py-7">
          <div className="editorial-wrapper">
            <div
              className="relative overflow-hidden border border-[var(--color-border)] shadow-sm flex items-center"
              style={{ minHeight: `clamp(300px, 44vw, ${Math.max(heightPx, 500)}px)` }}
            >
              <div className="hero-ken-burns absolute inset-0">
                <EditorialImage image={d.image} fillParent />
              </div>
              {d.showTextOverlay !== false && (
                <div
                  className={`relative z-10 w-full flex flex-col justify-center px-5 sm:px-10 md:px-16 py-10 sm:py-14 md:py-16 ${
                    isLeft ? "items-start text-left" : "items-center text-center"
                  }`}
                  style={{
                    minHeight: `clamp(300px, 44vw, ${Math.max(heightPx, 500)}px)`,
                    background: isLeft
                      ? `linear-gradient(90deg, rgba(253,232,242,0.88) 0%, rgba(253,232,242,${Math.max(overlay, 0.55)}) 52%, rgba(253,232,242,0.08) 100%)`
                      : `rgba(21,7,12,${overlay})`,
                  }}
                >
                  {d.eyebrow && (
                    <span
                      className={`fade-up fade-up-d1 ui-label text-[8.5px] sm:text-[9.5px] tracking-[2.2px] sm:tracking-[3px] mb-2.5 sm:mb-3 ${
                        isLeft ? "text-[var(--color-plum)]" : "text-white/90"
                      }`}
                    >
                      {d.eyebrow}
                    </span>
                  )}
                  {d.title && (
                    <h2
                      className={`fade-up fade-up-d2 font-heading text-[26px] sm:text-[38px] md:text-[48px] 2xl:text-[56px] leading-[1.08] max-w-[290px] sm:max-w-[480px] 2xl:max-w-[560px] ${
                        isLeft ? "text-[var(--color-ink)]" : "text-white drop-shadow-sm"
                      }`}
                    >
                      {d.title}
                    </h2>
                  )}
                  {d.subtitle && (
                    <p
                      className={`fade-up fade-up-d3 text-[15px] sm:text-[18px] leading-relaxed max-w-[280px] sm:max-w-[440px] mt-3 ${
                        isLeft ? "text-[var(--color-plum)]" : "text-white/95 drop-shadow-sm"
                      }`}
                    >
                      {d.subtitle}
                    </p>
                  )}
                  {d.ctaLabel &&
                    (isExternal ? (
                      <a
                        href={safeHref(d.ctaLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fade-up fade-up-d4 mt-5 sm:mt-6 px-6 sm:px-7 py-3 min-h-[42px] inline-flex items-center bg-[var(--color-plum)] text-white ui-label text-[9px] sm:text-[9.5px] hover:bg-[var(--color-accent-deep)] hover:-translate-y-0.5 transition-all shadow-sm"
                      >
                        {d.ctaLabel}
                      </a>
                    ) : (
                      <Link
                        to={d.ctaLink || "/"}
                        className="fade-up fade-up-d4 mt-5 sm:mt-6 px-6 sm:px-7 py-3 min-h-[42px] inline-flex items-center bg-[var(--color-plum)] text-white ui-label text-[9px] sm:text-[9.5px] hover:bg-[var(--color-accent-deep)] hover:-translate-y-0.5 transition-all shadow-sm"
                      >
                        {d.ctaLabel}
                      </Link>
                    ))}
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    case "menu-showcase": {
      const navItems = site.mainNav || [];
      return (
        <section className="py-10 md:py-12 border-b border-[var(--color-border)]">
          <ScrollReveal className="editorial-wrapper max-w-[680px] text-center">
            <div className="mb-6">
              <h2 className="script-gold text-[48px] md:text-[58px] leading-none">
                {d.scriptHeading || "Menu"}
              </h2>
            </div>
            <div className="flex flex-col items-center gap-2.5 sm:gap-3">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="font-heading text-[22px] sm:text-[26px] md:text-[28px] leading-[1.2] tracking-[0.12em] uppercase text-[var(--color-ink)] hover:text-[var(--color-accent-deep)] hover:tracking-[0.18em] transition-all duration-300"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </section>
      );
    }

    case "post-grid": {
      const cols = d.columns || 3;
      const perPage = d.postsPerPage || 9;
      const allPosts = (site.posts || []).filter((p) =>
        !d.categoryFilter || d.categoryFilter === "all" ? true : p.category === d.categoryFilter
      );
      const totalPages = Math.max(1, Math.ceil(allPosts.length / perPage));
      const safePage = Math.min(page, totalPages);
      const paged = allPosts.slice((safePage - 1) * perPage, safePage * perPage);

      const gridColsClass =
        cols === 2
          ? "grid-cols-1 sm:grid-cols-2"
          : cols === 4
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

      return (
        <section className="py-10 md:py-12">
          <div className="editorial-wrapper">
            {(d.heading || d.subheading) && (
              <div className="text-center mb-10">
                {d.heading && (
                  <h2 className="font-heading italic text-[36px] text-[var(--color-ink)]">
                    {d.heading}
                  </h2>
                )}
                {d.subheading && (
                  <p className="text-[16px] text-[var(--color-muted)] mt-1">{d.subheading}</p>
                )}
              </div>
            )}

            <div className={`grid ${gridColsClass} gap-x-7 gap-y-12`}>
              {paged.map((post, i) => (
                <ScrollReveal key={post.id} delay={Math.min(i, 5) * 65}>
                  <PostCard
                    post={post}
                    categoryName={categoryMap[post.category] || post.category}
                    showExcerpt={d.showExcerpt !== false}
                    showMeta={d.showMeta !== false}
                    showShare={d.showShare !== false}
                  />
                </ScrollReveal>
              ))}
            </div>

            {d.showPagination !== false && totalPages > 1 && (
              <nav
                aria-label="Posts pagination"
                className="mt-14 pt-6 border-t border-[#efefef] flex items-center justify-center gap-2"
              >
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-2 border border-[var(--color-border)] disabled:opacity-30 hover:border-[var(--color-ink)]"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`w-9 h-9 ui-label text-[9.5px] border transition-colors ${
                      num === safePage
                        ? "bg-[var(--color-dark)] text-white border-[var(--color-dark)]"
                        : "border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-ink)]"
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-2 border border-[var(--color-border)] disabled:opacity-30 hover:border-[var(--color-ink)]"
                >
                  <ChevronRight size={14} />
                </button>
              </nav>
            )}
          </div>
        </section>
      );
    }

    case "spotlight":
      return (
        <SpotlightCarousel
          items={site.spotlight || []}
          heading={d.heading || "Spotlight"}
          visibleCount={d.visibleCount || 3}
          showExclusiveBar={d.showExclusiveBar !== false}
          exclusiveEyebrow={d.exclusiveEyebrow}
          exclusiveTitle={d.exclusiveTitle}
          exclusiveSubtitle={d.exclusiveSubtitle}
          exclusiveCtaLabel={d.exclusiveCtaLabel}
        />
      );

    case "instagram":
      return (
        <InstagramStrip
          items={site.instagram || []}
          heading={d.heading || "Instagram"}
          columns={d.columns || 6}
          showHandle={d.showHandle !== false}
        />
      );

    case "promo-strip": {
      const cards = site.promoCards || [];
      if (!cards.length) return null;
      return (
        <section className="py-10 border-t border-[#efefef]">
          <div className="editorial-wrapper">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {cards.map((card) => {
                const isHash = card.link?.startsWith("#");
                const inner = (
                  <div className="img-pop-frame relative overflow-hidden group cursor-pointer flex items-center justify-center min-h-[175px] sm:aspect-[16/9]">
                    <div className="absolute inset-0">
                      <EditorialImage image={card.image} fillParent imgClassName="group-hover:scale-[1.06]" />
                    </div>
                    <div className="relative z-10 w-full h-full min-h-[175px] bg-black/35 group-hover:bg-black/45 transition-colors flex flex-col items-center justify-center text-white text-center p-4">
                      <span className="font-heading text-[26px] sm:text-[30px] leading-tight break-words max-w-full">{card.title}</span>
                      {card.subtitle && (
                        <span className="ui-label text-[8.5px] tracking-[2px] mt-2 text-white/90 break-words max-w-full line-clamp-2">
                          {card.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                );
                if (isHash) {
                  return (
                    <a key={card.id} href={safeHref(card.link)}>
                      {inner}
                    </a>
                  );
                }
                return (
                  <Link key={card.id} to={card.link || "/"}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "newsletter":
      return <NewsletterBox />;

    case "split": {
      const imgRight = d.imagePosition === "right";
      return (
        <section className="py-14 border-t border-[#efefef]">
          <div className="editorial-wrapper">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
              <div className={imgRight ? "md:order-2" : ""}>
                <EditorialImage image={d.image} defaultAspect="4 / 5" showCaption />
              </div>
              <div className={`${imgRight ? "md:order-1" : ""} text-center md:text-left`}>
                {d.eyebrow && (
                  <div className="ui-label text-[9px] text-[var(--color-muted)] mb-2">{d.eyebrow}</div>
                )}
                {d.heading && (
                  <h2 className="font-heading italic text-[36px] md:text-[42px] leading-[1.15] mb-4">
                    {d.heading}
                  </h2>
                )}
                {d.body && (
                  <p className="text-[17px] leading-[1.75] text-[var(--color-muted)] whitespace-pre-line">
                    {d.body}
                  </p>
                )}
                {d.ctaLabel && (
                  <Link
                    to={d.ctaLink || "/"}
                    className="inline-block mt-6 px-7 py-3 bg-[var(--color-dark)] text-white ui-label text-[9px] hover:bg-[var(--color-accent)] hover:text-black transition-colors"
                  >
                    {d.ctaLabel}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "banner": {
      const overlay = (d.overlayOpacity ?? 30) / 100;
      return (
        <section className="py-8">
          <div className={d.fullBleed ? "w-full" : "editorial-wrapper"}>
            <div
              className="relative overflow-hidden flex items-center justify-center"
              style={{ minHeight: `clamp(220px, 34vw, ${d.height || 360}px)` }}
            >
              <div className="hero-ken-burns absolute inset-0">
                <EditorialImage image={d.image} fillParent />
              </div>
              <div
                className="relative z-10 w-full flex flex-col items-center justify-center text-center px-5 sm:px-8 py-10 sm:py-14"
                style={{
                  minHeight: `clamp(220px, 34vw, ${d.height || 360}px)`,
                  backgroundColor: `rgba(0,0,0,${overlay})`,
                }}
              >
                {d.heading && (
                  <h2 className="font-heading italic text-white text-[34px] md:text-[46px] max-w-[760px]">
                    {d.heading}
                  </h2>
                )}
                {d.subtitle && (
                  <p className="text-white/90 mt-2 max-w-[560px] text-[16px]">{d.subtitle}</p>
                )}
                {d.ctaLabel && (
                  <Link
                    to={d.ctaLink || "/"}
                    className="mt-5 px-6 py-2.5 bg-white text-black ui-label text-[9px] hover:bg-[var(--color-accent)] transition-colors"
                  >
                    {d.ctaLabel}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "quote":
      return (
        <section className="py-14 bg-[var(--color-surface)] border-y border-[#efefef]">
          <div className="editorial-wrapper max-w-[760px] text-center">
            <blockquote className="font-heading italic text-[28px] md:text-[36px] leading-[1.35] text-[var(--color-ink)]">
              &ldquo;{d.text || "Elegance is the only beauty that never fades."}&rdquo;
            </blockquote>
            {d.attribution && (
              <cite className="block not-italic ui-label text-[9px] text-[var(--color-muted)] mt-5">
                — {d.attribution}
              </cite>
            )}
          </div>
        </section>
      );

    case "rich-text":
      return (
        <section className="py-12">
          <div className="editorial-wrapper max-w-[780px]">
            {d.heading && (
              <h2 className="font-heading italic text-[36px] text-center mb-5">{d.heading}</h2>
            )}
            {d.body && (
              <div className="text-[18px] leading-[1.85] text-[var(--color-ink)] whitespace-pre-line">
                {d.body}
              </div>
            )}
            {d.image?.src && (
              <div className="mt-8">
                <EditorialImage image={d.image} showCaption />
              </div>
            )}
          </div>
        </section>
      );

    case "gallery": {
      const imgs = d.images || [];
      const cols = d.columns || 3;
      const cls =
        cols === 2
          ? "grid-cols-1 sm:grid-cols-2"
          : cols === 4
            ? "grid-cols-2 md:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3";
      return (
        <section className="py-12 border-t border-[#efefef]">
          <div className="editorial-wrapper">
            {d.heading && (
              <h2 className="font-heading italic text-[32px] text-center mb-8">{d.heading}</h2>
            )}
            <div className={`grid ${cls} gap-5`}>
              {imgs.map((img, i) => (
                <EditorialImage key={img.id || i} image={img} defaultAspect="4 / 5" showCaption />
              ))}
            </div>
          </div>
        </section>
      );
    }

    default:
      return null;
  }
}
