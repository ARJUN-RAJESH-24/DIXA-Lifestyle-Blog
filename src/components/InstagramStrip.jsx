import React, { useState } from "react";
import { Instagram, X } from "lucide-react";
import EditorialImage from "./EditorialImage";
import { useSite } from "../context/SiteContext";
import { safeHref } from "../lib/types";

export default function InstagramStrip({ items = [], heading = "Instagram", columns = 6, showHandle = true }) {
  const { site } = useSite();
  const [active, setActive] = useState(null);
  if (!items.length) return null;

  const colsClass =
    columns <= 3
      ? "grid-cols-2 sm:grid-cols-3"
      : columns === 4
        ? "grid-cols-2 sm:grid-cols-4"
        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-6";

  return (
    <section className="py-12 border-t border-[#efefef]">
      <div className="editorial-wrapper">
        <div className="text-center mb-7">
          <h3 className="font-heading italic text-[28px] text-[var(--color-ink)]">{heading}</h3>
          {showHandle && site.brand?.instagramHandle && (
            <a
              href={safeHref(site.brand.instagramUrl || site.brand?.socials?.instagram)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-1 ui-label text-[9px] text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors"
            >
              <Instagram size={11} />
              <span>{site.brand.instagramHandle}</span>
            </a>
          )}
        </div>

        <div className={`grid ${colsClass} gap-3`}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(item)}
              className="img-pop-frame relative group overflow-hidden text-left"
            >
              <EditorialImage
                image={item.image}
                defaultAspect="1 / 1"
                imgClassName="group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 text-center text-white">
                <Instagram size={16} className="mb-1.5" />
                {item.caption && (
                  <span className="text-[11px] leading-snug line-clamp-2">{item.caption}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {active && (
        <div
          className="modal-backdrop fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setActive(null)}
        >
          <div
            className="modal-panel bg-[var(--color-bg)] max-w-[540px] w-full max-h-[92vh] overflow-y-auto shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActive(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-black hover:bg-white"
            >
              <X size={16} />
            </button>
            <EditorialImage image={active.image} defaultAspect="1 / 1" />
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <div className="ui-label text-[9px] text-[var(--color-muted)]">
                  {site.brand?.instagramHandle}
                </div>
                <p className="text-[16px] mt-1">{active.caption || "From our latest posts."}</p>
              </div>
              {active.link && (
                <a
                  href={safeHref(active.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-label text-[9px] px-4 py-2 bg-[var(--color-dark)] text-white shrink-0 hover:opacity-85"
                >
                  View
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
