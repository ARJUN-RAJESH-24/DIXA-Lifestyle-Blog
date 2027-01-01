import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSite } from "../context/SiteContext";

export default function NewsletterBox({ compact = false }) {
  const { site } = useSite();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  const nl = site.newsletter || {};

  const handleGoToPlans = (e) => {
    e.preventDefault();
    const clean = email.trim();
    if (clean) {
      navigate(`/subscription?email=${encodeURIComponent(clean)}`);
    } else {
      navigate("/subscription");
    }
  };

  if (compact) {
    return (
      <div>
        <h3 className="font-heading text-[20px] mb-2">
          {nl.heading || "Subscribe To Our Newsletter"}
        </h3>
        <p className="text-[14.5px] text-[var(--color-muted)] mb-3">
          {nl.subheading || "Plans starting at ₹25/mo — choose your DIXA subscription."}
        </p>
        <form onSubmit={handleGoToPlans} className="flex flex-col gap-2.5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={nl.placeholder || "Your email address (optional)"}
            className="w-full border border-[var(--color-border)] px-3 py-2 text-[11px] ui-label normal-case tracking-[0.5px] bg-white/80 outline-none focus:border-[var(--color-accent-deep)]"
          />
          <button
            type="submit"
            className="w-full py-2.5 bg-[var(--color-dark)] text-white ui-label text-[9px] hover:bg-[var(--color-accent-deep)] transition-colors"
          >
            {nl.buttonLabel || "Subscribe"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <section id="newsletter" className="py-12 bg-[var(--color-surface)] border-t border-[var(--color-border)]">
      <div className="editorial-wrapper max-w-[680px] text-center">
        <h3 className="font-heading text-[32px] text-[var(--color-ink)] mb-2">
          {nl.heading || "Subscribe To Our Newsletter"}
        </h3>
        {nl.subheading && (
          <p className="text-[16px] text-[var(--color-muted)] mb-6">{nl.subheading}</p>
        )}
        <form onSubmit={handleGoToPlans} className="flex flex-col sm:flex-row gap-3 justify-center">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={nl.placeholder || "Your email address (optional)"}
            className="flex-1 min-w-[220px] border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[12px] outline-none focus:border-[var(--color-accent-deep)]"
          />
          <button
            type="submit"
            className="px-7 py-3 bg-[var(--color-dark)] text-white ui-label text-[9.5px] hover:bg-[var(--color-accent-deep)] transition-colors"
          >
            {nl.buttonLabel || "Subscribe"}
          </button>
        </form>
      </div>
    </section>
  );
}
