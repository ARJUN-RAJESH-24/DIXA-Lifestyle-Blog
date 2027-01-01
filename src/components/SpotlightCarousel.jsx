import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Lock, Sparkles, Unlock } from "lucide-react";
import { useSite } from "../context/SiteContext";
import EditorialImage from "./EditorialImage";
import { safeHref } from "../lib/types";

export default function SpotlightCarousel({
  items = [],
  heading = "Spotlight",
  visibleCount = 3,
  showExclusiveBar = true,
  exclusiveEyebrow = "Subscription Exclusive",
  exclusiveTitle = "Unlock Members-Only Spotlight Posts",
  exclusiveSubtitle = "Get full access to private style edits, beauty notes, moodboards & early releases with a DIXA subscription.",
  exclusiveCtaLabel = "View Subscription Plans",
}) {
  const { member } = useSite();
  const isMember =
    Boolean(member?.active) && member?.info?.planId !== "plan-newsletter";
  const [index, setIndex] = useState(0);
  if (!items.length) return null;

  const count = Math.min(visibleCount || 3, items.length);
  const maxIndex = Math.max(0, items.length - count);
  const current = Math.min(index, maxIndex);
  const visible = items.slice(current, current + count);

  const prev = () => setIndex((i) => (i <= 0 ? maxIndex : i - 1));
  const next = () => setIndex((i) => (i >= maxIndex ? 0 : i + 1));

  return (
    <section className="py-12 border-t border-[var(--color-border)]">
      <div className="editorial-wrapper">
        <div className="flex items-center justify-center relative mb-3">
          <div className="w-full h-[1px] bg-[var(--color-border)]" />
          <h3 className="px-6 font-heading text-[28px] bg-[var(--color-bg)] whitespace-nowrap text-[var(--color-ink)]">
            {heading}
          </h3>
          <div className="w-full h-[1px] bg-[var(--color-border)]" />
        </div>

        {showExclusiveBar && (
          <p className="text-center ui-label text-[9px] text-[var(--color-plum)] mb-8 flex items-center justify-center gap-1.5">
            <Lock size={10} />
            <span>{exclusiveEyebrow}</span>
          </p>
        )}

        <div className="relative">
          {items.length > count && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous spotlight"
                className="hidden sm:flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 bg-white/95 border border-[var(--color-border)] shadow-sm text-[var(--color-ink)] hover:border-[var(--color-ink)] transition-colors absolute left-1 lg:-left-3 xl:-left-5 top-[38%] -translate-y-1/2 z-10"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next spotlight"
                className="hidden sm:flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 bg-white/95 border border-[var(--color-border)] shadow-sm text-[var(--color-ink)] hover:border-[var(--color-ink)] transition-colors absolute right-1 lg:-right-3 xl:-right-5 top-[38%] -translate-y-1/2 z-10"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}

          <div
            key={current}
            className={`fade-up grid grid-cols-1 gap-6 ${
              count === 2
                ? "sm:grid-cols-2"
                : count === 4
                  ? "sm:grid-cols-2 lg:grid-cols-4"
                  : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {visible.map((item) => {
              const isExclusive = item.exclusive !== false;
              const locked = isExclusive && !isMember;
              const targetLink = locked ? "/subscription" : item.link || "/";
              const isExternal = /^https?:\/\//i.test(targetLink);
              const cardContent = (
                <div className="group cursor-pointer text-center min-w-0">
                  <div className="img-pop-frame relative overflow-hidden border border-[var(--color-border)]">
                    <EditorialImage
                      image={item.image}
                      defaultAspect="3 / 2"
                      imgClassName="group-hover:scale-[1.04]"
                    />
                    {isExclusive && (
                      <span
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white ui-label text-[8px] shadow-sm ${
                          locked ? "bg-[var(--color-plum)]/90" : "bg-emerald-600/90"
                        }`}
                      >
                        {locked ? <Lock size={9} /> : <Unlock size={9} />}
                        <span>{locked ? "Exclusive" : "Unlocked"}</span>
                      </span>
                    )}
                  </div>
                  {item.category && (
                    <div className="ui-label text-[8.5px] text-[var(--color-muted)] mt-3">
                      {item.category}
                    </div>
                  )}
                  <h4 className="font-heading text-[20px] leading-snug mt-1 group-hover:text-[var(--color-accent-deep)] transition-colors">
                    {item.title}
                  </h4>
                  {isExclusive && (
                    <span
                      className={`inline-flex items-center gap-1 mt-1.5 ui-label text-[8px] ${
                        locked ? "text-[var(--color-accent-deep)]" : "text-emerald-700"
                      }`}
                    >
                      <Sparkles size={9} />
                      <span>{locked ? "Subscribers Only" : "Member Access"}</span>
                    </span>
                  )}
                </div>
              );
              return isExternal ? (
                <a key={item.id} href={safeHref(targetLink)} target="_blank" rel="noopener noreferrer">
                  {cardContent}
                </a>
              ) : (
                <Link key={item.id} to={targetLink}>
                  {cardContent}
                </Link>
              );
            })}
          </div>

          {items.length > count && (
            <div className="flex sm:hidden items-center justify-center gap-4 mt-5">
              <button type="button" onClick={prev} className="p-2 border border-[var(--color-border)]">
                <ChevronLeft size={16} />
              </button>
              <button type="button" onClick={next} className="p-2 border border-[var(--color-border)]">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Subscription Exclusivity Callout directly below Spotlight */}
        {showExclusiveBar && (
          <div className="mt-10 rounded-xl glitter-band text-white px-5 py-7 sm:px-10 sm:py-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm overflow-hidden">
            <div className="text-center md:text-left max-w-[600px] min-w-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm ui-label text-[8.5px] mb-2.5">
                <Lock size={10} />
                <span>{exclusiveEyebrow}</span>
              </div>
              <h4 className="font-heading text-[26px] sm:text-[30px] leading-tight">
                {exclusiveTitle}
              </h4>
              <p className="text-white/90 text-[15.5px] leading-relaxed mt-1.5">
                {exclusiveSubtitle}
              </p>
            </div>
            <Link
              to="/subscription"
              className="shrink-0 px-7 py-3.5 rounded-full bg-white text-[var(--color-plum)] ui-label text-[9.5px] font-semibold hover:bg-[var(--color-blush)] transition-colors shadow-sm"
            >
              {exclusiveCtaLabel}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
