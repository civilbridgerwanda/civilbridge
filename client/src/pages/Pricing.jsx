import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Sparkles, Clock, Calculator, Ruler, FileCheck, Loader2 } from "lucide-react";
import Seo from "../components/Seo";
import { PricingCardSkeleton } from "../components/Skeleton";
import PageHero from "../components/PageHero";
import Skyline from "../components/Skyline";
import BillingToggle from "../components/BillingToggle";
import { useAuth } from "../lib/AuthContext";
import PaymentRequestModal from "../components/PaymentRequestModal";
import { rwf, usePricing } from "../lib/usePricing";

// Where each plan's button leads for someone who isn't upgrading in-app.
const CTA = {
  starter: { label: "Get Started Free", to: "/get-started" },
  professional: { label: "Get Started", to: "/get-started" },
  business: { label: "Contact Sales", to: "/contact" },
};

const PAYG_ICONS = { estimate: Calculator, estimate_drawings: Ruler, drawings_addon: Ruler, plan_estimate: FileCheck };

function formatPrice(amount) {
  if (amount === null) return "Custom";
  if (amount === 0) return "Free";
  return rwf(amount);
}

export default function Pricing() {
  const { user, token } = useAuth();
  // Everything on this page - plan features, limits, prices - comes from the
  // server's pricing config, the same numbers it enforces. Nothing is typed
  // here, so the page can't promise more (or less) than the system allows.
  const catalog = usePricing();
  const [billing, setBilling] = useState("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState(null); // the tier being paid for
  const [requestedPlan, setRequestedPlan] = useState(user?.requested_plan ?? null);

  return (
    <>
      <Seo
        title="Pricing"
        description="CivilBridge pricing plans for clients, experts, and businesses in Rwanda."
        path="/pricing"
      />

      <PageHero
        variant={2}
        eyebrow="Pricing"
        title="Plans for every stage of building"
        actions={<BillingToggle value={billing} onChange={setBilling} />}
      >
        Start free, upgrade when you need more - or just pay for what you use. Every estimate is verified by a real expert.
      </PageHero>

      <div className="relative isolate overflow-hidden bg-white">
      <Skyline variant={4} className="-z-10 text-slate-300/45" />
      <div className="relative mx-auto max-w-6xl px-6 py-16">

      {!catalog ? (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <PricingCardSkeleton key={i} />)}</div>
      ) : (
        <>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.tiers.map((plan) => {
              const price = billing === "monthly" ? plan.monthly : plan.annual;
              const cta = CTA[plan.key];
              return (
                <div
                  key={plan.key}
                  className={`relative flex flex-col rounded-sm border p-8 ${
                    plan.highlighted
                      ? "border-accent-500 border-t-4 shadow-card-featured"
                      : "border-slate-200 shadow-card-rest"
                  }`}
                >
                  {plan.highlighted && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-ink-900">
                      Most Popular
                    </span>
                  )}

                  <h2 className="text-lg font-bold text-ink-900">{plan.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>

                  <div className="mt-6">
                    {price !== null && price > 0 ? (
                      <span className="text-3xl font-semibold text-ink-900">
                        <span className="mr-1 align-top text-lg font-bold text-slate-500">RWF</span>
                        {price.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-3xl font-semibold text-ink-900">{formatPrice(price)}</span>
                    )}
                    {price !== null && price > 0 && (
                      <span className="text-sm text-slate-500"> / {billing === "monthly" ? "month" : "year"}</span>
                    )}
                  </div>

                  <ul className="mt-6 flex-1 space-y-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {plan.planValue && token && user?.plan === plan.planValue ? (
                    <span className="mt-8 block rounded-sm border border-emerald-200 bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-700">
                      Current Plan
                    </span>
                  ) : plan.planValue && token && requestedPlan === plan.planValue ? (
                    <span className="mt-8 flex items-center justify-center gap-2 rounded-sm border border-slate-200 bg-concrete-100 py-2.5 text-center text-sm font-semibold text-slate-500">
                      <Clock className="h-4 w-4" /> Request Pending
                    </span>
                  ) : plan.planValue && token ? (
                    <button
                      type="button"
                      onClick={() => setCheckoutPlan(plan)}
                      className="mt-8 block w-full rounded-sm bg-ink-900 py-2.5 text-center text-sm font-semibold text-white transition-[background-color,opacity,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-ink-700 hover:shadow-md active:translate-y-0"
                    >
                      Upgrade to {plan.name}
                    </button>
                  ) : (
                    <Link
                      to={cta.to}
                      className={`mt-8 block rounded-sm py-2.5 text-center text-sm font-semibold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
                        plan.highlighted
                          ? "bg-accent-500 font-bold text-ink-900 transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-accent-400 hover:shadow-md active:translate-y-0"
                          : "border border-slate-300 bg-concrete-100 text-ink-900 hover:bg-slate-100"
                      }`}
                    >
                      {cta.label}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pay as you go - for anyone who's used their allowance or would
              rather not subscribe. Drawings are an extra on any estimate. */}
          <section className="mt-16">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-ink-900">Or pay as you go</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
                No subscription needed. Buy exactly what you need, when you need it.
              </p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {catalog.payAsYouGo.map((item) => {
                const Icon = PAYG_ICONS[item.key] || Calculator;
                return (
                  <div key={item.key} className="flex flex-col rounded-sm border border-slate-200 bg-white p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-accent-500 text-ink-900">
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="mt-4 font-bold text-ink-900">{item.label}</p>
                    <p className="mt-2 flex-1 text-sm text-slate-500">{item.description}</p>
                    <p className="mt-4 text-2xl font-semibold text-ink-900">
                      {item.price != null ? rwf(item.price) : `+ ${rwf(item.addOn)}`}
                    </p>
                    {item.price == null && <p className="text-xs text-slate-400">on top of the plan's own price</p>}
                  </div>
                );
              })}
            </div>
            <div className="mt-6 text-center">
              <Link
                to="/estimator"
                className="inline-block rounded-sm bg-accent-500 px-6 py-2.5 text-sm font-bold text-ink-900 transition-colors hover:bg-accent-400"
              >
                Get an estimate
              </Link>
              <Link to="/plans" className="ml-4 text-sm font-semibold text-ink-900 hover:underline">
                Browse building plans →
              </Link>
            </div>
          </section>
        </>
      )}

      <div className="mt-12 rounded-sm bg-amber-50 px-5 py-4 text-center text-sm text-amber-800">
        <strong>How payment works:</strong> choose Mobile Money, bank transfer, or card, and submit
        your request. Our team confirms the payment, and what you bought unlocks automatically.
        Prices shown are not final and may change before launch.
      </div>

      {checkoutPlan && (
        <PaymentRequestModal
          title={`Upgrade to ${checkoutPlan.name}`}
          summary={`${checkoutPlan.name} plan - billed ${billing === "monthly" ? "monthly" : "annually"}`}
          amount={billing === "monthly" ? checkoutPlan.monthly : checkoutPlan.annual}
          payload={{ purpose: "plan_upgrade", target_plan: checkoutPlan.planValue, billing_period: billing }}
          onSubmitted={() => setRequestedPlan(checkoutPlan.planValue)}
          onClose={() => setCheckoutPlan(null)}
        />
      )}

      <div className="mt-16 text-center">
        <p className="text-slate-500">Have questions about which plan fits your project?</p>
        <Link to="/contact" className="mt-2 inline-block font-semibold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">
          Talk to our team →
        </Link>
      </div>
      </div>
      </div>
    </>
  );
}
