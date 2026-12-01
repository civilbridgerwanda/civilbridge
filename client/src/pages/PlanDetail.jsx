import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  MapPin,
  Ruler,
  BedDouble,
  Bath,
  Eye,
  FileText,
  ArrowLeft,
  Loader2,
  Clock,
  Download,
  ShieldCheck,
  BadgeCheck,
  ChevronRight,
  Share2,
  Layers,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import Seo from "../components/Seo";
import PlanInquiryModal from "../components/PlanInquiryModal";
import PlanUnlockModal from "../components/PlanUnlockModal";
import ImageGallery from "../components/ImageGallery";
import RatingBadge from "../components/RatingBadge";
import ReviewSection from "../components/ReviewSection";
import OptionSelector from "../components/OptionSelector";
import { getPlanBadge } from "../lib/isNew";
import { formatLocation } from "../lib/locations";

function badgeStyle(badge) {
  if (badge === "new") return "bg-brand-500";
  if (badge === "hot") return "bg-orange-500";
  return null;
}

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "reviews", label: "Reviews" },
];

// A real pre-sale question (orientation affects sun exposure, drainage, and
// sometimes foundation engineering) - included with an inquiry below, not
// just decorative.
const LOT_ORIENTATION_OPTIONS = [
  "Standard Flat Terrain / North Facing",
  "Sloped Gradient / South Facing",
  "Corner Lot Optimization",
];

// Free preview photos before the gallery locks the rest behind the paid
// unlock (which the server confirms - see `entitled` below).
const FREE_IMAGE_PREVIEW_COUNT = 2;

export default function PlanDetail() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inquiryMode, setInquiryMode] = useState(null); // "expert" | null
  const [showUnlock, setShowUnlock] = useState(false);
  const [lotOrientation, setLotOrientation] = useState(LOT_ORIENTATION_OPTIONS[0]);
  const [similar, setSimilar] = useState([]);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getPlan(id, token)
      .then(setPlan)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  // If this person's payment is confirmed while they have the page open,
  // re-fetch so the download unlocks in front of them.
  useEffect(() => {
    function refetch() {
      api.getPlan(id, token).then(setPlan).catch(() => {});
    }
    window.addEventListener("civilbridge:entitlements-changed", refetch);
    return () => window.removeEventListener("civilbridge:entitlements-changed", refetch);
  }, [id, token]);

  // Similar plans: same type + district first; widen to just the same type if
  // that's too thin.
  useEffect(() => {
    if (!plan) return;
    let cancelled = false;

    async function loadSimilar() {
      try {
        let results = await api.getPlans({ type: plan.plan_type, district: plan.district });
        results = results.filter((p) => p.id !== plan.id);
        if (results.length < 3) {
          const broader = await api.getPlans({ type: plan.plan_type });
          const seen = new Set(results.map((p) => p.id));
          for (const p of broader) {
            if (p.id !== plan.id && !seen.has(p.id)) {
              results.push(p);
              seen.add(p.id);
            }
          }
        }
        if (!cancelled) setSimilar(results.slice(0, 3));
      } catch {
        // Non-fatal - the detail page still works without recommendations.
      }
    }

    loadSimilar();
    return () => {
      cancelled = true;
    };
  }, [plan]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-ink-900">Plan not found</h1>
        <p className="mt-2 text-slate-500">{error || "This plan may have been removed."}</p>
        <Link to="/plans" className="mt-6 inline-block font-semibold text-brand-500 hover:underline">
          ← Back to Plans
        </Link>
      </div>
    );
  }

  const referenceCode = `PL-${plan.id.slice(0, 6).toUpperCase()}`;
  const images = plan.images?.length ? plan.images : plan.image_url ? [plan.image_url] : [];
  const isAdmin = user?.role === "admin";
  // `entitled` comes from the server: an admin, a paid subscriber, or
  // someone whose payment for this exact plan has been confirmed. Nothing
  // on this page decides that itself, so it can't disagree with the API.
  const entitled = Boolean(plan.entitled);
  const facts = [
    plan.bedrooms ? { icon: BedDouble, label: "Bedrooms", value: plan.bedrooms } : null,
    plan.bathrooms ? { icon: Bath, label: "Bathrooms", value: plan.bathrooms } : null,
    plan.size_sqm ? { icon: Ruler, label: "Size", value: `${Number(plan.size_sqm).toLocaleString()} sqm` } : null,
    { icon: Layers, label: "Type", value: plan.plan_type, capitalize: true },
  ].filter(Boolean);
  const CARD = "rounded-md border border-concrete-200 bg-white p-6 shadow-card-rest";

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: plan.title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* cancelled */
    }
  }

  const lockedFrom = !entitled && images.length > FREE_IMAGE_PREVIEW_COUNT ? FREE_IMAGE_PREVIEW_COUNT : null;

  return (
    <>
      <Seo
        title={plan.title}
        description={plan.description || `${plan.title}${formatLocation(plan) ? ` in ${formatLocation(plan)}` : ""} - CivilBridge building plan.`}
        path={`/plans/${plan.id}`}
      />

      <div className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-6 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
            <Link to="/plans" className="inline-flex items-center gap-1.5 font-medium text-ink-900 hover:text-accent-600">
              <ArrowLeft className="h-4 w-4" /> Plans
            </Link>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
            <span className="truncate">{plan.title}</span>
          </nav>
          <button
            type="button"
            onClick={share}
            className="inline-flex shrink-0 items-center gap-2 rounded-md border border-concrete-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-900 hover:bg-concrete-50"
          >
            <Share2 className="h-4 w-4" /> Share
          </button>
        </div>

        <div className="mt-4">
          <ImageGallery
            images={images}
            videoUrl={plan.video_url}
            alt={plan.title}
            layout="hero"
            heroClassName="h-[300px] sm:h-[420px] lg:h-[520px]"
            lockedFrom={lockedFrom}
            onLockedClick={() => setShowUnlock(true)}
            badge={
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/50 to-transparent px-5 pb-5 pt-24 pr-28 sm:px-8 sm:pb-7 sm:pr-32">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">ID: {referenceCode}</span>
                  <span className="rounded-full bg-gold-400 px-2.5 py-1 text-xs font-bold capitalize text-ink-900">{plan.plan_type} plan</span>
                  {plan.is_prime_location && (
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-semibold text-amber-300">Prime location</span>
                  )}
                  {getPlanBadge(plan) && (
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize text-white ${badgeStyle(getPlanBadge(plan))}`}>
                      {getPlanBadge(plan)}
                    </span>
                  )}
                </div>
                <h1 className="mt-3 max-w-3xl text-2xl font-semibold text-white sm:text-3xl">{plan.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/85">
                  {formatLocation(plan) && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" /> {formatLocation(plan)}
                    </span>
                  )}
                  <RatingBadge tone="light" rating={plan.rating} reviewCount={plan.review_count} emptyLabel="No reviews yet" />
                  <span className="flex items-center gap-1 text-white/70">
                    <Eye className="h-3.5 w-3.5" /> {plan.view_count} views
                  </span>
                </div>
              </div>
            }
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:gap-10">
          <div className="min-w-0 space-y-6">
            <div className={`grid grid-cols-2 gap-4 ${{ 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[facts.length] || "sm:grid-cols-4"}`}>
              {facts.map(({ icon: Icon, label, value, capitalize }) => (
                <div key={label} className="flex items-center gap-3 rounded-md border border-concrete-200 bg-white p-4 shadow-card-rest">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-concrete-100 text-ink-900">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className={`truncate text-base font-semibold text-ink-900 ${capitalize ? "capitalize" : ""}`}>{value}</p>
                  </div>
                </div>
              ))}
            </div>

            <section data-no-reveal className={`${CARD} !p-0`}>
              <div className="flex gap-6 overflow-x-auto border-b border-concrete-200 px-6">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`-mb-px shrink-0 border-b-2 py-4 text-sm font-semibold transition-colors ${
                      tab === t.key ? "border-accent-500 text-ink-900" : "border-transparent text-slate-500 hover:text-ink-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {tab === "overview" && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-semibold text-ink-900">About this plan</h2>
                      <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed text-slate-600">
                        {plan.description || "No additional description provided."}
                      </p>
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-ink-900">Details</h2>
                      <dl className="mt-3 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                        {[
                          { label: "Plan type", value: plan.plan_type },
                          { label: "Bedrooms", value: plan.bedrooms },
                          { label: "Bathrooms", value: plan.bathrooms },
                          { label: "Size", value: plan.size_sqm ? `${Number(plan.size_sqm).toLocaleString()} sqm` : null },
                          { label: "Location", value: formatLocation(plan) },
                          { label: "Prime location", value: plan.is_prime_location ? "Yes" : null },
                          { label: "Reference", value: referenceCode },
                        ]
                          .filter((r) => r.value !== null && r.value !== undefined && r.value !== "")
                          .map((r) => (
                            <div key={r.label} className="flex items-baseline justify-between gap-4 border-b border-concrete-100 py-3">
                              <dt className="text-sm text-slate-500">{r.label}</dt>
                              <dd className="text-sm font-medium capitalize text-ink-900">{r.value}</dd>
                            </div>
                          ))}
                      </dl>
                    </div>
                    {plan.document_url && (
                      <div>
                        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-900">
                          <FileText className="h-5 w-5 text-slate-400" /> Drawing document preview
                        </h2>
                        <iframe
                          src={plan.document_url}
                          title="Plan document preview"
                          className="mt-3 h-[420px] w-full rounded-md border border-concrete-200"
                        />
                      </div>
                    )}
                  </div>
                )}

                {tab === "reviews" && (
                  <div className="[&>div]:!mt-0">
                    <ReviewSection kind="plan" id={plan.id} onChanged={() => api.getPlan(id, token).then(setPlan).catch(() => {})} />
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="order-first min-w-0 space-y-5 lg:order-none lg:sticky lg:top-28">
            <div className={CARD}>
              <p className="text-sm text-slate-500">Starting construction estimate</p>
              <p className="mt-1 text-3xl font-semibold text-ink-900">
                {plan.currency} {Number(plan.price).toLocaleString()}
              </p>
              {plan.license_price && (
                <div className="mt-4 flex items-center justify-between rounded-md bg-concrete-50 px-3 py-2.5 text-sm">
                  <span className="text-slate-500">Blueprint license</span>
                  <span className="font-semibold text-ink-900">
                    {plan.currency} {Number(plan.license_price).toLocaleString()}
                  </span>
                </div>
              )}

              <div className="mt-5 border-t border-concrete-100 pt-5">
                <OptionSelector
                  label="Lot orientation / foundation style"
                  options={LOT_ORIENTATION_OPTIONS}
                  value={lotOrientation}
                  onChange={setLotOrientation}
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Tell us your land's orientation. It's included when you contact us below.
                </p>
              </div>

              {entitled ? (
                <>
                  <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 py-3 text-center text-sm font-semibold text-emerald-700">
                    <ShieldCheck className="h-4 w-4" /> {isAdmin ? "Full access (admin)" : "Unlocked - this plan is yours"}
                  </div>
                  {plan.zip_url ? (
                    <a
                      href={plan.zip_url}
                      download
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-accent-500 py-3 text-center text-sm font-semibold text-ink-950 hover:bg-accent-400"
                    >
                      <Download className="h-4 w-4" /> Download everything
                    </a>
                  ) : (
                    <p className="mt-3 text-center text-xs text-slate-500">
                      {isAdmin
                        ? "No deliverable ZIP uploaded for this plan yet."
                        : "Your files are being prepared - our team will send them to you shortly."}
                    </p>
                  )}
                </>
              ) : plan.pending_payment ? (
                <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 p-3 text-center">
                  <p className="flex items-center justify-center gap-2 text-sm font-semibold text-amber-800">
                    <Clock className="h-4 w-4" /> Payment awaiting confirmation
                  </p>
                  <p className="mt-1 text-xs text-amber-700">
                    This page unlocks by itself the moment our team confirms it - no need to contact us.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowUnlock(true)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-accent-500 py-3 text-center text-sm font-semibold text-ink-950 hover:bg-accent-400"
                >
                  <Download className="h-4 w-4" /> Download everything
                </button>
              )}

              <button
                type="button"
                onClick={() => setInquiryMode("expert")}
                className="mt-3 block w-full rounded-md bg-ink-900 py-3 text-center text-sm font-semibold text-white hover:bg-ink-800"
              >
                Talk to an expert
              </button>
            </div>

            <div className={`${CARD} flex items-start gap-3 p-5`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                  CivilBridge certified plan <BadgeCheck className="h-4 w-4 text-emerald-600" />
                </p>
                <p className="mt-0.5 text-sm text-slate-500">Reviewed by our in-house engineering team.</p>
              </div>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section data-no-reveal className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl font-semibold text-ink-900">You might also like</h2>
              <Link to="/plans" className="text-sm font-medium text-ink-900 hover:text-accent-600">
                View all plans
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((p) => (
                <Link
                  key={p.id}
                  to={`/plans/${p.id}`}
                  className="flex h-full flex-col overflow-hidden rounded-md border border-concrete-200 bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay"
                >
                  <div className="relative aspect-[4/3] bg-concrete-100">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.title} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <MapPin className="h-8 w-8" />
                      </div>
                    )}
                    {getPlanBadge(p) && (
                      <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold capitalize text-white ${badgeStyle(getPlanBadge(p))}`}>
                        {getPlanBadge(p)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-semibold text-ink-900">{p.title}</h3>
                    {formatLocation(p) && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {formatLocation(p)}
                      </p>
                    )}
                    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                      <p className="text-lg font-semibold text-ink-900">
                        {p.currency} {Number(p.price).toLocaleString()}
                      </p>
                      <p className="flex items-center gap-3 text-xs text-slate-500">
                        {p.bedrooms ? (
                          <span className="flex items-center gap-1">
                            <BedDouble className="h-3.5 w-3.5" /> {p.bedrooms}
                          </span>
                        ) : null}
                        {p.bathrooms ? (
                          <span className="flex items-center gap-1">
                            <Bath className="h-3.5 w-3.5" /> {p.bathrooms}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {inquiryMode && (
        <PlanInquiryModal plan={plan} mode={inquiryMode} lotOrientation={lotOrientation} onClose={() => setInquiryMode(null)} />
      )}
      {showUnlock && (
        <PlanUnlockModal
          licensePrice={plan.license_price}
          currency={plan.currency}
          planTitle={plan.title}
          planId={plan.id}
          onPurchased={() => setPlan((p) => ({ ...p, pending_payment: true }))}
          onClose={() => setShowUnlock(false)}
        />
      )}
    </>
  );
}
