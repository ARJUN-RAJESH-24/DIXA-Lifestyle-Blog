import React from "react";
import { Link } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import EditorialImage from "../components/EditorialImage";

export default function AboutPage() {
  const { site } = useSite();
  const about = site.aboutPage || {};

  return (
    <div>
      {/* Signature Page 2 "About Me" Antique Gold Script + Serif Layout */}
      <section className="py-12 md:py-16">
        <div className="editorial-wrapper max-w-[920px]">
          <div className="fade-up text-center mb-8 md:mb-10">
            <h1 className="inline-flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-5 md:gap-x-6 leading-none">
              <span className="script-gold text-[54px] sm:text-[78px] md:text-[94px] 2xl:text-[110px]">
                {about.scriptTitle || "About"}
              </span>
              <span
                className="font-heading text-[40px] sm:text-[60px] md:text-[72px] 2xl:text-[82px] tracking-[0.04em]"
                style={{
                  color: "var(--color-gold)",
                  textShadow: "0 2px 10px rgba(166, 146, 78, 0.16)",
                }}
              >
                {about.serifTitle || "Me"}
              </span>
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-center">
            <div className="md:col-span-6 fade-up fade-up-d1">
              <div className="p-2.5 bg-white border border-[var(--color-border)] shadow-sm editorial-card-lift">
                <EditorialImage image={about.portrait} defaultAspect="4 / 5" />
              </div>
            </div>
            <div className="md:col-span-6 text-center md:text-left fade-up fade-up-d2">
              {about.eyebrow && (
                <div className="ui-label text-[9px] text-[var(--color-plum)] mb-3">
                  {about.eyebrow}
                </div>
              )}
              {about.lead && (
                <p className="text-[20px] leading-[1.65] text-[var(--color-ink)] mb-5">
                  {about.lead}
                </p>
              )}
              <div className="space-y-4 text-[18px] leading-[1.75] text-[var(--color-muted)]">
                {(about.paragraphs || []).map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap justify-center md:justify-start gap-3">
                <Link
                  to="/subscription"
                  className="px-7 py-3 bg-[var(--color-plum)] text-white ui-label text-[9px] hover:bg-[var(--color-accent-deep)] transition-colors"
                >
                  Join Subscription
                </Link>
                <Link
                  to="/contact"
                  className="px-7 py-3 border border-[var(--color-ink)] ui-label text-[9px] hover:bg-[var(--color-surface)] transition-colors"
                >
                  Say Hello
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {about.quote && (
        <section className="py-14 bg-[var(--color-surface)]/80 border-y border-[var(--color-border)]">
          <div className="editorial-wrapper max-w-[760px] text-center">
            <blockquote className="font-heading italic text-[28px] md:text-[34px] leading-[1.35] text-[var(--color-ink)]">
              &ldquo;{about.quote}&rdquo;
            </blockquote>
          </div>
        </section>
      )}

      {(about.highlights || []).length > 0 && (
        <section className="py-14">
          <div className="editorial-wrapper">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {about.highlights.map((h) => (
                <div key={h.id} className="p-4 sm:p-5 bg-white/80 border border-[var(--color-border)] min-w-0">
                  <div className="font-heading text-[24px] sm:text-[32px] leading-tight text-[var(--color-plum)] break-words">
                    {h.value}
                  </div>
                  <div className="ui-label text-[8.5px] sm:text-[9px] text-[var(--color-muted)] mt-2.5 break-words">
                    {h.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {(about.pressNames || []).length > 0 && (
        <section className="py-10 border-t border-[var(--color-border)] text-center">
          <div className="editorial-wrapper">
            <div className="ui-label text-[9px] text-[var(--color-muted)] mb-5">
              {about.pressLabel || "Signature Themes"}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-8 md:gap-14">
              {about.pressNames.map((name, i) => (
                <span key={i} className="font-heading text-[24px] text-[var(--color-plum)]/85">
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
