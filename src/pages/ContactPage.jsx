import React, { useState } from "react";
import { Mail, MapPin, Clock, CheckCircle2 } from "lucide-react";
import { useSite } from "../context/SiteContext";
import { submitContact } from "../lib/api";
import EditorialImage from "../components/EditorialImage";

export default function ContactPage() {
  const { site } = useSite();
  const c = site.contactPage || {};
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setBusy(true);
    setErrMsg("");
    try {
      await submitContact(form);
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setErrMsg(err.message || "Could not send message. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-14 md:py-20">
      <div className="editorial-wrapper">
        <div className="text-center max-w-[680px] mx-auto mb-14">
          {c.eyebrow && (
            <div className="ui-label text-[9px] text-[var(--color-muted)] mb-3">{c.eyebrow}</div>
          )}
          <h1 className="font-heading italic text-[44px] md:text-[54px] leading-tight">{c.title}</h1>
          {c.lead && (
            <p className="text-[17.5px] leading-[1.7] text-[var(--color-muted)] mt-3">{c.lead}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          {/* Left info & editorial image */}
          <div className="md:col-span-5 space-y-6">
            <EditorialImage image={c.image} defaultAspect="4 / 3" />
            <div className="space-y-4 pt-2">
              {c.email && (
                <div className="flex items-start gap-3 min-w-0">
                  <Mail size={16} className="mt-1 text-[var(--color-muted)] shrink-0" />
                  <div className="min-w-0">
                    <div className="ui-label text-[8.5px] text-[var(--color-muted)]">Email</div>
                    <div className="text-[15px] sm:text-[16px] break-all">{c.email}</div>
                  </div>
                </div>
              )}
              {c.location && (
                <div className="flex items-start gap-3">
                  <MapPin size={16} className="mt-1 text-[var(--color-muted)]" />
                  <div>
                    <div className="ui-label text-[8.5px] text-[var(--color-muted)]">Based In</div>
                    <div className="text-[16px]">{c.location}</div>
                  </div>
                </div>
              )}
              {c.responseTime && (
                <div className="flex items-start gap-3">
                  <Clock size={16} className="mt-1 text-[var(--color-muted)]" />
                  <div>
                    <div className="ui-label text-[8.5px] text-[var(--color-muted)]">Response Time</div>
                    <div className="text-[16px]">{c.responseTime}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right form */}
          <div className="md:col-span-7 bg-[var(--color-surface)] p-7 md:p-10 border border-[#efefef]">
            {sent ? (
              <div className="py-12 text-center">
                <CheckCircle2 size={36} className="mx-auto text-[var(--color-ink)] mb-4" />
                <h2 className="font-heading italic text-[30px] mb-2">Message Sent</h2>
                <p className="text-[var(--color-muted)] mb-6">
                  Thank you for reaching out. We&rsquo;ll reply shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-6 py-2.5 border border-[var(--color-ink)] ui-label text-[9px]"
                >
                  Send Another Note
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-2">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[15px] outline-none focus:border-[var(--color-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[15px] outline-none focus:border-[var(--color-ink)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-2">
                    Subject / Inquiry Type
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Brand Collaboration, Editorial Feature, Press..."
                    className="w-full border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[15px] outline-none focus:border-[var(--color-ink)]"
                  />
                </div>
                <div>
                  <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-2">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={6}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-[15px] outline-none focus:border-[var(--color-ink)] resize-y"
                  />
                </div>
                {errMsg && (
                  <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded">
                    {errMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="px-9 py-3.5 bg-[var(--color-dark)] text-white ui-label text-[9.5px] hover:bg-[var(--color-accent)] hover:text-black disabled:opacity-60 transition-colors"
                >
                  {busy ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
