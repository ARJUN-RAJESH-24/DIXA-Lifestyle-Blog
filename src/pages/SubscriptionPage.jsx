import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Gift,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
  AlertCircle,
} from "lucide-react";
import { useSite } from "../context/SiteContext";
import {
  createPaymentOrder,
  fetchPaymentConfig,
  loadRazorpayScript,
  verifyPayment,
} from "../lib/api";

export default function SubscriptionPage() {
  const { site, member, setMemberSession } = useSite();
  const [searchParams] = useSearchParams();
  const sub = site.subscriptionPage || {};
  const plans = sub.plans || [];
  const [yearly, setYearly] = useState(false);
  const [sliderStep, setSliderStep] = useState({});
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [form, setForm] = useState(() => ({
    name: "",
    email: searchParams.get("email") || "",
    phone: "",
  }));
  const [payConfig, setPayConfig] = useState({ configured: false, mode: "unconfigured" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  useEffect(() => {
    const presetEmail = searchParams.get("email");
    if (presetEmail) {
      setForm((prev) => (prev.email ? prev : { ...prev, email: presetEmail }));
    }
  }, [searchParams]);

  useEffect(() => {
    fetchPaymentConfig()
      .then((cfg) => setPayConfig(cfg))
      .catch(() => setPayConfig({ configured: false, mode: "offline" }));
  }, []);

  const hasSpotlightAccess =
    Boolean(member?.active) && member?.info?.planId !== "plan-newsletter";
  const currency = sub.currency || "₹";
  const discountPct = sub.yearlyDiscountPct ?? 17;
  const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

  const getPrice = (plan) => {
    const baseMonthly = Number(plan.monthlyPrice) || 0;
    if (baseMonthly === 0) return { display: 0, totalCharge: 0, annualNote: plan.billingNote || "Free forever" };
    const step = sliderStep[plan.id] ?? 0;
    const multiplier = plan.sliderTiers?.[step]?.multiplier ?? 1;
    const adjustedMonthly = Math.round(baseMonthly * multiplier);
    if (!yearly) {
      return {
        display: adjustedMonthly,
        totalCharge: adjustedMonthly,
        annualNote: "Billed monthly · Cancel anytime",
      };
    }
    const yearlyMonthly = Math.round(adjustedMonthly * (1 - discountPct / 100));
    const totalYearly = yearlyMonthly * 12;
    const savings = (adjustedMonthly - yearlyMonthly) * 12;
    return {
      display: yearlyMonthly,
      totalCharge: totalYearly,
      annualNote: `${currency}${fmt(totalYearly)} billed yearly — Save ${currency}${fmt(savings)}/year`,
    };
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!selectedPlan || !form.name.trim() || !form.email.trim()) return;
    setBusy(true);
    setError("");

    try {
      const step = sliderStep[selectedPlan.id] ?? 0;
      const orderRes = await createPaymentOrder({
        planId: selectedPlan.id,
        billing: yearly ? "yearly" : "monthly",
        tierIndex: step,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });

      // Free tier activates immediately
      if (orderRes.free) {
        setMemberSession(orderRes.memberToken, orderRes.subscriber);
        setSuccessInfo({
          planName: selectedPlan.name,
          amountText: "Free Plan",
          paymentId: orderRes.orderId,
          method: "Free Signup",
        });
        setBusy(false);
        return;
      }

      // Load Razorpay Checkout SDK (UPI, GPay, PhonePe, Paytm, QR, Cards, Netbanking, Wallets)
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        throw new Error("Could not load Razorpay checkout. Please check your internet connection.");
      }

      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || "INR",
        name: site.brand?.name || "DIXA",
        description: `${orderRes.planName} (${orderRes.billing === "yearly" ? "Yearly" : "Monthly"})`,
        order_id: orderRes.razorpayOrderId,
        prefill: {
          name: form.name.trim(),
          email: form.email.trim(),
          contact: form.phone.trim() || undefined,
        },
        notes: {
          plan: orderRes.planName,
          tier: orderRes.tierLabel || "",
        },
        theme: {
          color: site.theme?.plum || "#64384f",
        },
        // Show UPI & auto-generated exact-amount QR code first (locked to server order_id!)
        config: {
          display: {
            blocks: {
              upi_block: {
                name: "Pay Exact Amount via UPI / QR",
                instruments: [
                  { method: "upi", flows: ["qr", "intent", "collect"] },
                ],
              },
              other_block: {
                name: "Cards, Netbanking & Wallets",
                instruments: [
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                ],
              },
            },
            sequence: ["block.upi_block", "block.other_block"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
        handler: async (response) => {
          try {
            const verified = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setMemberSession(verified.memberToken, verified.subscriber);
            setSuccessInfo({
              planName: verified.subscriber.planName,
              amountText: `${currency}${fmt(orderRes.amountInr)}`,
              paymentId: verified.paymentId,
              method: (verified.method || "UPI").toUpperCase(),
            });
          } catch (verErr) {
            setError(verErr.message || "Payment verification failed. Contact support with your payment ID.");
          } finally {
            setBusy(false);
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setError(resp?.error?.description || "Payment failed or was cancelled.");
        setBusy(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.message || "Could not start payment.");
      setBusy(false);
    }
  };

  return (
    <div className="py-12 md:py-16">
      <div className="editorial-wrapper">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="script-gold text-[42px] leading-none mb-1">
              {sub.scriptEyebrow || "Membership"}
            </div>
            <h1 className="font-heading text-[40px] sm:text-[48px] leading-[1.08] text-[var(--color-ink)]">
              {sub.heading || "Pricing and plans"}
            </h1>
            {sub.subheading && (
              <p className="text-[17px] text-[var(--color-muted)] mt-2 max-w-[560px]">
                {sub.subheading}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-ui normal-case tracking-[0.3px] text-[var(--color-muted)]">
              {(sub.trustBadges || ["UPI, Cards & Netbanking", "Instant access", "Cancel anytime"]).map((badge, i) => {
                const Icon = i === 0 ? Smartphone : i === 1 ? Gift : ShieldCheck;
                return (
                  <span key={i} className="inline-flex items-center gap-1.5">
                    <Icon size={14} className="text-[var(--color-plum)]" />
                    <span>{badge}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Monthly / Yearly Toggle */}
          <button
            type="button"
            onClick={() => setYearly((v) => !v)}
            className="inline-flex items-center gap-3 self-start md:self-auto px-4 py-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] shadow-sm hover:border-[var(--color-accent-deep)] transition-colors"
          >
            <span className="font-ui text-[11px] font-medium tracking-[0.5px] normal-case text-[var(--color-ink)]">
              Pay yearly — <span className="text-[var(--color-accent-deep)] font-semibold">save {discountPct}%</span>
            </span>
            <span
              className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                yearly ? "bg-[var(--color-accent-deep)] justify-end" : "bg-[#d6ccd8] justify-start"
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow" />
            </span>
          </button>
        </div>

        {/* Active member badge */}
        {member?.active && member.info && (
          <div className="mb-8 rounded-xl border border-emerald-200 bg-emerald-50/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[13px] font-ui normal-case text-emerald-900">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              Active subscription: <strong>{member.info.planName}</strong> ({member.info.email})
            </span>
            <span className="text-[11px] text-emerald-700">
              {hasSpotlightAccess
                ? "Exclusive Spotlight posts are unlocked!"
                : "Newsletters active — upgrade to unlock Spotlight."}
            </span>
          </div>
        )}

        {/* 3-Tier Cards (roomy 2-col on tablet portrait, 3-col on desktop/ultrawide) */}
        <div
          className={`grid grid-cols-1 gap-5 sm:gap-6 items-stretch ${
            plans.length === 2
              ? "md:grid-cols-2 max-w-[820px] mx-auto"
              : plans.length >= 4
                ? "md:grid-cols-2 xl:grid-cols-4"
                : "md:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {plans.map((plan, idx) => {
            const isPopular = !!plan.popular;
            const tone = plan.tone || (isPopular ? "pink" : "blush");
            const cardBg =
              tone === "lilac"
                ? "bg-[#ece6ef] border-[#c3b5c7]"
                : tone === "pink"
                  ? "bg-gradient-to-b from-[#fcd7e8] via-[#f6bdd7] to-[#f4cde0] border-[#db5c9d] shadow-lg ring-1 ring-[#db5c9d]/40"
                  : "bg-[#fdf3f8] border-[#ead4df]";

            const { display, totalCharge, annualNote } = getPrice(plan);
            const tiers = plan.sliderTiers || [];
            const currentStep = sliderStep[plan.id] ?? 0;
            const currentTierLabel = tiers[currentStep]?.label || plan.audienceLabel || "";

            return (
              <div
                key={plan.id}
                style={{ animationDelay: `${idx * 90}ms` }}
                className={`fade-up relative min-w-0 rounded-xl border p-5 sm:p-7 flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${cardBg}`}
              >
                {plan.badge && (
                  <div className="absolute -top-3.5 right-5 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[9px] ui-label font-semibold bg-[var(--color-plum)] text-white shadow-sm">
                    <Sparkles size={10} />
                    <span>{plan.badge}</span>
                  </div>
                )}

                <div>
                  <h2 className="font-heading text-[25px] sm:text-[28px] leading-tight text-[var(--color-ink)] break-words">
                    {plan.name}
                  </h2>
                  <p className="text-[15px] text-[var(--color-muted)] mt-0.5">{plan.tagline}</p>
                </div>

                {/* Price */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1">
                    <span className="font-heading text-[48px] leading-none text-[var(--color-ink)]">
                      {currency}{fmt(display)}
                    </span>
                    <span className="font-ui text-[11px] text-[var(--color-muted)] normal-case tracking-[0.3px]">
                      /mo
                    </span>
                  </div>
                  <p className="text-[12px] font-ui normal-case tracking-[0.2px] text-[var(--color-plum)] mt-1.5 min-h-[18px]">
                    {annualNote}
                  </p>
                </div>

                {/* Optional Tier Slider */}
                {(tiers.length > 1 || currentTierLabel) && (
                  <div className="mt-5 p-3.5 rounded-lg bg-white/65 border border-white/80">
                    <div className="text-[11px] font-ui normal-case tracking-[0.2px] text-[var(--color-ink)] mb-2">
                      {currentTierLabel}
                    </div>
                    {tiers.length > 1 && (
                      <input
                        type="range"
                        min={0}
                        max={tiers.length - 1}
                        step={1}
                        value={currentStep}
                        onChange={(e) =>
                          setSliderStep((prev) => ({
                            ...prev,
                            [plan.id]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#db5c9d] cursor-pointer"
                      />
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan({ ...plan, computedPrice: display, totalCharge });
                    setSuccessInfo(null);
                    setError("");
                  }}
                  className={`mt-5 w-full py-3.5 px-4 rounded-lg ui-label text-[10px] font-semibold transition-all ${
                    isPopular
                      ? "bg-[var(--color-plum)] text-white hover:bg-[#15070c] shadow-sm"
                      : "bg-white text-[var(--color-ink)] border border-[var(--color-border)] hover:bg-[var(--color-plum)] hover:text-white hover:border-[var(--color-plum)]"
                  }`}
                >
                  {plan.ctaLabel || (display === 0 ? "Join Free" : "Subscribe with UPI / Card")}
                </button>
                {plan.ctaSubnote && (
                  <p className="text-center text-[11px] text-[var(--color-muted)] mt-2 font-ui normal-case tracking-normal">
                    {plan.ctaSubnote}
                  </p>
                )}

                {/* Features */}
                <div className="mt-6 pt-5 border-t border-black/10 flex-1">
                  <div className="font-ui text-[10px] font-semibold uppercase tracking-[1px] text-[var(--color-plum)] mb-3">
                    {plan.featuresHeading || "Key features"}
                  </div>
                  <ul className="space-y-2.5 text-[15.5px] leading-[1.45] text-[var(--color-ink)]">
                    {(plan.features || []).map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check size={15} className="mt-1 shrink-0 text-[var(--color-accent-deep)]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        {/* Accepted Payment Methods Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-ui normal-case tracking-[0.4px] text-[var(--color-muted)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-plum)]">
            <ShieldCheck size={14} /> Secured by Razorpay:
          </span>
          <span>UPI (GPay · PhonePe · Paytm · BHIM · QR)</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1"><CreditCard size={12} /> Cards</span>
          <span>•</span>
          <span>Netbanking</span>
          <span>•</span>
          <span>Wallets</span>
        </div>

        {/* Bottom Glitter Banner */}
        <div className="mt-10 rounded-xl overflow-hidden glitter-band text-white p-8 text-center shadow-sm">
          <div className="text-[42px] leading-none mb-1" style={{ fontFamily: "var(--font-script), cursive" }}>
            Welcome Inside
          </div>
          <h3 className="font-heading text-[28px] md:text-[34px]">
            {sub.bannerTitle || "Curated beauty, style & lifestyle posts every Sunday"}
          </h3>
          <p className="text-white/90 text-[16px] mt-2 max-w-[560px] mx-auto">
            {sub.bannerSubtitle || "Switch plans or cancel anytime with a single click."}
          </p>
        </div>
      </div>

      {/* Checkout Modal */}
      {selectedPlan && (
        <div
          className="modal-backdrop fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !busy && setSelectedPlan(null)}
        >
          <div
            className="modal-panel bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl max-w-[460px] w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={busy}
              onClick={() => setSelectedPlan(null)}
              className="absolute top-4 right-4 text-[var(--color-muted)] hover:text-[var(--color-ink)]"
            >
              <X size={18} />
            </button>

            {successInfo ? (
              <div className="py-5 text-center space-y-3">
                <CheckCircle2 size={42} className="mx-auto text-emerald-600" />
                <h3 className="font-heading text-[30px]">Payment Confirmed!</h3>
                <p className="text-[16px] text-[var(--color-muted)]">
                  Welcome to <strong>{successInfo.planName}</strong> ({successInfo.amountText}).{" "}
                  {selectedPlan.id === "plan-newsletter"
                    ? "Your newsletter subscription is now active."
                    : "Exclusive Spotlight posts are now unlocked!"}
                </p>
                <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-3 text-[11px] font-ui normal-case text-[var(--color-plum)] space-y-1">
                  <div>Method: <strong>{successInfo.method}</strong></div>
                  <div className="font-mono text-[10px]">Ref: {successInfo.paymentId}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="mt-3 px-8 py-2.5 bg-[var(--color-plum)] text-white rounded-full ui-label text-[9.5px]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-4">
                <div>
                  <div className="script-gold text-[34px] leading-none">Subscribe</div>
                  <h3 className="font-heading text-[28px] leading-tight">{selectedPlan.name}</h3>
                  <p className="text-[15px] text-[var(--color-plum)] mt-0.5">
                    {selectedPlan.totalCharge === 0
                      ? "Free forever — instant access"
                      : `${currency}${fmt(selectedPlan.totalCharge)} total (${yearly ? "billed yearly" : "billed monthly"})`}
                  </p>
                </div>

                {selectedPlan.totalCharge > 0 && !payConfig.configured && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-[11.5px] font-ui normal-case text-amber-900 flex gap-2">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>
                      Razorpay keys are not set yet in the server <code>.env</code>. Add <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> to enable live UPI, Cards &amp; Netbanking checkout.
                    </span>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-[11.5px] font-ui normal-case text-red-700">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full border border-[var(--color-border)] bg-white px-4 py-2.5 rounded-lg text-[15px] outline-none focus:border-[var(--color-accent-deep)]"
                  />
                </div>
                <div>
                  <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full border border-[var(--color-border)] bg-white px-4 py-2.5 rounded-lg text-[15px] outline-none focus:border-[var(--color-accent-deep)]"
                  />
                </div>
                {selectedPlan.totalCharge > 0 && (
                  <div>
                    <label className="block ui-label text-[8.5px] text-[var(--color-muted)] mb-1">
                      Mobile Number (for UPI / receipt)
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full border border-[var(--color-border)] bg-white px-4 py-2.5 rounded-lg text-[15px] outline-none focus:border-[var(--color-accent-deep)]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-lg bg-[var(--color-plum)] text-white ui-label text-[10px] font-semibold hover:bg-[var(--color-accent-deep)] disabled:opacity-60 transition-colors"
                >
                  {busy
                    ? "Opening Secure Checkout..."
                    : selectedPlan.totalCharge === 0
                      ? "Activate Free Plan"
                      : `Pay ${currency}${fmt(selectedPlan.totalCharge)} via UPI / Card`}
                </button>

                {selectedPlan.totalCharge > 0 && (
                  <p className="text-center text-[10.5px] font-ui normal-case text-[var(--color-muted)]">
                    Exact amount (<strong>{currency}{fmt(selectedPlan.totalCharge)}</strong>) is locked automatically — scan the auto-generated UPI QR or pay via GPay, PhonePe, Paytm, Card or Netbanking without typing any amount.
                    {payConfig.mode === "test" && " · Test Mode"}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
