import React from "react";
import { Link } from "react-router-dom";
import { Facebook, Github, Instagram, Share2, Youtube } from "lucide-react";
import { useSite } from "../context/SiteContext";
import { safeHref } from "../lib/types";
import NewsletterBox from "./NewsletterBox";

export default function Footer() {
  const { site } = useSite();
  const socials = site.brand?.socials || {};

  return (
    <footer className="bg-[var(--color-bg)] border-t border-[var(--color-border)] mt-4">
      <div className="editorial-wrapper py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Column 1: Brand Bio */}
          <div>
            <h3 className="font-heading italic text-[24px] mb-3">{site.brand?.name}</h3>
            <p className="text-[15.5px] leading-[1.65] text-[var(--color-muted)]">
              {site.brand?.bio}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {(site.topNav || []).map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="ui-label text-[9px] text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Column 2: Newsletter */}
          <div>
            <NewsletterBox compact />
          </div>

          {/* Column 3: Socials */}
          <div>
            <h3 className="font-heading italic text-[20px] mb-3">Let&rsquo;s Get Social</h3>
            <p className="text-[14.5px] text-[var(--color-muted)] mb-4">
              Follow daily notes, styling snapshots &amp; behind-the-scenes stories.
            </p>
            <div className="flex items-center gap-3">
              {socials.instagram && (
                <a
                  href={safeHref(socials.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors"
                >
                  <Instagram size={14} />
                </a>
              )}
              {socials.facebook && (
                <a
                  href={safeHref(socials.facebook)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors"
                >
                  <Facebook size={14} />
                </a>
              )}
              {socials.pinterest && (
                <a
                  href={safeHref(socials.pinterest)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Pinterest"
                  className="w-9 h-9 border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors"
                >
                  <Share2 size={14} />
                </a>
              )}
              {socials.youtube && (
                <a
                  href={safeHref(socials.youtube)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 border border-[var(--color-border)] flex items-center justify-center hover:border-[var(--color-ink)] hover:bg-[var(--color-accent)] transition-colors"
                >
                  <Youtube size={14} />
                </a>
              )}
            </div>
            {site.brand?.email && (
              <p className="mt-4 ui-label text-[9px] text-[var(--color-muted)] normal-case tracking-[0.4px] break-all">
                {site.brand.email}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Copyright & Creator Watermark */}
      <div className="border-t border-[#efefef] py-5">
        <div className="editorial-wrapper flex flex-col sm:flex-row items-center justify-between gap-2 text-center">
          <p className="ui-label text-[8.5px] text-[var(--color-muted)]">
            {site.brand?.copyright || `© ${new Date().getFullYear()} ${site.brand?.name}`}
          </p>
          <a
            href="https://github.com/ARJUN-RAJESH-24"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 ui-label text-[8.5px] text-[var(--color-muted)] hover:text-[var(--color-accent-deep)] transition-colors"
          >
            <span>Made by Arjun Rajesh</span>
            <Github size={11} />
          </a>
        </div>
      </div>
    </footer>
  );
}
