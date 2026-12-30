import React, { useState } from "react";
import { useSite } from "../context/SiteContext";
import { submitNewsletter } from "../lib/api";

export default function NewsletterBox({ compact = false }) {
  const { site } = useSite();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const nl = site.newsletter || {};

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setErrMsg("");
    try {
      await submitNewsletter(email.trim());
      setSubmitted(true);
      setEmail("");
    } catch (err) {
      setErrMsg(err.message || "Could not subscribe right now.");
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <div>
        <h3 className="font-heading italic text-[20px] mb-2">{nl.heading || "Subscribe To Our Newsletter"}</h3>
        {submitted ? (
          <p className="text-[14px] italic text-[var(--color-muted)] py-2">
            {nl.successMessage || "Thank you for subscribing."}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 mt-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={nl.placeholder || "Your email address"}
              className="w-full border border-[var(--color-border)] px-3 py-2 text-[11px] ui-label normal-case tracking-[0.5px] bg-transparent outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-[var(--color-dark)] text-white ui-label text-[9px] hover:bg-[var(--color-accent)] hover:text-black disabled:opacity-60 transition-colors"
            >
              {busy ? "Saving..." : nl.buttonLabel || "Subscribe"}
            </button>
            {errMsg && <p className="text-[11px] text-red-600">{errMsg}</p>}
          </form>
        )}
      </div>
    );
  }

  return (
    <section id="newsletter" className="py-12 bg-[var(--color-surface)] border-t border-[#efefef]">
      <div className="editorial-wrapper max-w-[680px] text-center">
        <h3 className="font-heading italic text-[32px] text-[var(--color-ink)] mb-2">
          {nl.heading || "Subscribe To Our Newsletter"}
        </h3>
        {nl.subheading && (
          <p className="text-[16px] text-[var(--color-muted)] mb-6">{nl.subheading}</p>
        )}
        {submitted ? (
          <p className="py-3 px-5 inline-block border border-[var(--color-accent)] bg-white ui-label text-[10px] text-[var(--color-ink)]">
            {nl.successMessage || "Thank you for subscribing."}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={nl.placeholder || "Your email address"}
              className="flex-1 min-w-[220px] border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[12px] outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-7 py-3 bg-[var(--color-dark)] text-white ui-label text-[9.5px] hover:bg-[var(--color-accent)] hover:text-black disabled:opacity-60 transition-colors"
            >
              {busy ? "Saving..." : nl.buttonLabel || "Subscribe"}
            </button>
          </form>
        )}
        {errMsg && <p className="mt-3 text-[12px] text-red-600">{errMsg}</p>}
      </div>
    </section>
  );
}
