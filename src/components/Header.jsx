import React, { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Instagram,
  Menu,
  Search,
  X,
  Youtube,
  Facebook,
  Share2,
} from "lucide-react";
import { useSite } from "../context/SiteContext";
import { resolveApiUrl } from "../lib/api";
import { safeHref } from "../lib/types";
import DixaWordmark from "./DixaWordmark";

export default function Header() {
  const { site } = useSite();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState(null);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return (site.posts || [])
      .filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.excerpt?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, site.posts]);

  const socials = site.brand?.socials || {};

  const renderSocialLinks = (iconSize = 13) => (
    <div className="flex items-center gap-3.5 text-[var(--color-ink)]">
      {socials.instagram && (
        <a href={safeHref(socials.instagram)} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[var(--color-accent)] transition-colors">
          <Instagram size={iconSize} />
        </a>
      )}
      {socials.facebook && (
        <a href={safeHref(socials.facebook)} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-[var(--color-accent)] transition-colors">
          <Facebook size={iconSize} />
        </a>
      )}
      {socials.pinterest && (
        <a href={safeHref(socials.pinterest)} target="_blank" rel="noopener noreferrer" aria-label="Pinterest" className="hover:text-[var(--color-accent)] transition-colors">
          <Share2 size={iconSize} />
        </a>
      )}
      {socials.youtube && (
        <a href={safeHref(socials.youtube)} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-[var(--color-accent)] transition-colors">
          <Youtube size={iconSize} />
        </a>
      )}
    </div>
  );

  return (
    <header
      id="masthead"
      className="w-full bg-[var(--color-bg)] border-b border-[var(--color-border)] relative z-40"
    >
      {/* Top Utility Strip */}
      <div className="border-b border-[#efefef]">
        <div className="editorial-wrapper h-10 flex items-center justify-between gap-4">
          {/* Left: Top nav (About / Contact) */}
          <nav className="hidden sm:flex items-center gap-6">
            {(site.topNav || []).map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className={`ui-label text-[9px] transition-colors ${
                    active ? "text-[var(--color-accent)]" : "text-[var(--color-ink)] hover:text-[var(--color-accent)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="sm:hidden flex items-center gap-1.5 ui-label text-[9px] text-[var(--color-ink)]"
            aria-label="Open menu"
          >
            <Menu size={16} />
            <span>Menu</span>
          </button>

          {/* Right: Socials + Search */}
          <div className="flex items-center gap-5">
            <div className="hidden md:flex items-center">{renderSocialLinks(12)}</div>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex items-center gap-1.5 ui-label text-[9px] text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
              aria-label="Search stories"
            >
              <Search size={12} />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Search Overlay */}
      {searchOpen && (
        <div className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="editorial-wrapper py-4">
            <div className="flex items-center gap-3 border-b border-[var(--color-ink)] pb-2">
              <Search size={15} className="text-[var(--color-muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stories, categories, travel notes..."
                className="w-full bg-transparent outline-none ui-label text-[11px] tracking-[1px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] normal-case"
              />
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
                className="text-[var(--color-muted)] hover:text-[var(--color-ink)]"
              >
                <X size={16} />
              </button>
            </div>
            {query.trim() && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {searchResults.length === 0 ? (
                  <p className="text-sm italic text-[var(--color-muted)] col-span-full py-2">
                    No stories matched &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  searchResults.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery("");
                        navigate(`/post/${post.slug}`);
                      }}
                      className="flex items-center gap-3 text-left p-2 hover:bg-[var(--color-bg)] transition-colors"
                    >
                      <img
                        src={resolveApiUrl(post.coverImage?.src)}
                        alt={post.title}
                        className="w-16 h-12 object-cover shrink-0 bg-[#eee]"
                      />
                      <div className="min-w-0">
                        <div className="ui-label text-[8px] text-[var(--color-muted)]">{post.category}</div>
                        <div className="font-heading italic text-[15px] leading-snug line-clamp-2">{post.title}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Centered Masthead / Logo */}
      <div className="editorial-wrapper py-5 sm:py-7 md:py-9 text-center">
        <Link to="/" className="inline-block group max-w-full">
          {site.brand?.logoMode === "image" && site.brand?.logoImage?.src ? (
            <img
              src={resolveApiUrl(site.brand.logoImage.src)}
              alt={site.brand.name}
              className="max-h-20 sm:max-h-24 md:max-h-28 w-auto mx-auto object-contain"
              style={{ width: `${site.brand.logoImage.widthPct || 100}%`, maxWidth: 480 }}
            />
          ) : site.brand?.logoMode === "dixa" ? (
            <div className="transition-transform duration-300 group-hover:scale-[1.02]">
              <DixaWordmark
                text={site.brand?.name || "DIXA"}
                pink={site.theme?.accent || "#ee91b9"}
                deepPink={site.theme?.accentDeep || "#db5c9d"}
              />
              {site.brand?.tagline && (
                <p className="ui-label text-[8px] sm:text-[9px] text-[var(--color-muted)] -mt-0.5 sm:-mt-1 tracking-[2px] sm:tracking-[3.5px]">
                  {site.brand.tagline}
                </p>
              )}
            </div>
          ) : (
            <div>
              <h1 className="font-heading text-[36px] sm:text-[52px] md:text-[62px] 2xl:text-[72px] leading-none tracking-[0.04em] text-[var(--color-ink)] transition-opacity group-hover:opacity-80">
                {site.brand?.name}
              </h1>
              {site.brand?.tagline && (
                <p className="ui-label text-[8px] sm:text-[9px] text-[var(--color-muted)] mt-2.5 tracking-[2px] sm:tracking-[3px]">
                  {site.brand.tagline}
                </p>
              )}
            </div>
          )}
        </Link>
      </div>

      {/* Main Horizontal Category Menu */}
      <nav
        className="hidden md:block border-t border-[#f0f0f0] bg-[var(--color-bg)]"
        aria-label="Main navigation"
      >
        <div className="editorial-wrapper">
          <ul className="flex flex-wrap items-center justify-center">
            {(site.mainNav || []).map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const active = location.pathname === item.to;
              return (
                <li
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => hasChildren && setOpenDropdown(item.id)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <Link
                    to={item.to}
                    className={`nav-underline h-[48px] lg:h-[52px] px-3 md:px-3.5 lg:px-5 2xl:px-6 flex items-center gap-1 ui-label text-[8.5px] lg:text-[9.5px] whitespace-nowrap transition-colors ${
                      active
                        ? "is-active text-[var(--color-accent-deep)]"
                        : "text-[var(--color-ink)] hover:text-[var(--color-accent-deep)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {hasChildren && (
                      <ChevronDown
                        size={10}
                        className={`opacity-60 transition-transform duration-200 ${
                          openDropdown === item.id ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </Link>

                  {/* Dark dropdown with smooth entrance */}
                  {hasChildren && openDropdown === item.id && (
                    <div
                      className="dropdown-enter absolute left-0 top-full min-w-[210px] py-3 shadow-lg z-50"
                      style={{
                        backgroundColor: "var(--color-dark)",
                        color: "var(--color-dark-text)",
                      }}
                    >
                      <ul className="flex flex-col">
                        {item.children.map((sub) => (
                          <li key={sub.id}>
                            <Link
                              to={sub.to}
                              onClick={() => setOpenDropdown(null)}
                              className="block px-5 py-2.5 ui-label text-[9px] hover:bg-white/10 transition-colors"
                              style={{ color: "var(--color-dark-text)" }}
                            >
                              {sub.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="modal-backdrop fixed inset-0 z-50 bg-black/50 md:hidden" onClick={() => setMobileOpen(false)}>
          <div
            className="drawer-panel w-[82%] max-w-[320px] h-full bg-[var(--color-bg)] p-6 flex flex-col overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[var(--color-border)]">
              <span className="font-heading italic text-2xl">{site.brand?.name}</span>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="mt-5 flex flex-col gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="py-2.5 ui-label text-[10px] border-b border-[#f2f2f2]">
                Home
              </Link>
              {(site.mainNav || []).map((item) => (
                <div key={item.id} className="border-b border-[#f2f2f2]">
                  <Link
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="block py-2.5 ui-label text-[10px]"
                  >
                    {item.label}
                  </Link>
                  {item.children?.length > 0 && (
                    <div className="pl-4 pb-2 flex flex-col gap-1.5">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.id}
                          to={sub.to}
                          onClick={() => setMobileOpen(false)}
                          className="ui-label text-[8.5px] text-[var(--color-muted)]"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {(site.topNav || []).map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 ui-label text-[10px] border-b border-[#f2f2f2]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-auto pt-6">{renderSocialLinks(15)}</div>
          </div>
        </div>
      )}
    </header>
  );
}
