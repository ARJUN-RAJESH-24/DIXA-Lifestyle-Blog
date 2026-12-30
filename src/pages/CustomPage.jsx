import React from "react";
import { Link, useParams } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import SectionRenderer from "../components/SectionRenderer";

export default function CustomPage() {
  const { slug } = useParams();
  const { site } = useSite();

  const page = (site.customPages || []).find((p) => p.slug === slug);

  if (!page) {
    return (
      <div className="editorial-wrapper py-24 text-center">
        <h1 className="font-heading italic text-[42px] mb-3">Page Not Found</h1>
        <p className="text-[var(--color-muted)] mb-6">
          This page could not be found or has been moved.
        </p>
        <Link to="/" className="px-6 py-3 bg-[var(--color-dark)] text-white ui-label text-[9px]">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div>
      {page.showHeader !== false && (
        <section className="py-12 bg-[var(--color-surface)] border-b border-[#efefef] text-center">
          <div className="editorial-wrapper max-w-[700px]">
            <h1 className="font-heading italic text-[44px] md:text-[52px]">{page.title}</h1>
            {page.description && (
              <p className="text-[17px] text-[var(--color-muted)] mt-2">{page.description}</p>
            )}
          </div>
        </section>
      )}
      {(page.sections || []).map((sec) => (
        <SectionRenderer key={sec.id} section={sec} />
      ))}
    </div>
  );
}
