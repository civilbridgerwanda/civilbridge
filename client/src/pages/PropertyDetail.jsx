import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  MapPin,
  Ruler,
  BedDouble,
  Bath,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  BadgeCheck,
  CalendarClock,
  ClipboardList,
  Mail,
  Phone,
  ChevronRight,
  Home,
  Share2,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import Seo from "../components/Seo";
import MessageButton from "../components/MessageButton";
import ImageGallery from "../components/ImageGallery";
import RatingBadge from "../components/RatingBadge";
import ReviewSection from "../components/ReviewSection";
import PropertyInquiryModal from "../components/PropertyInquiryModal";
import { formatLocation } from "../lib/locations";

function badgeLabel(type) {
  if (type === "land") return "Land";
  if (type === "commercial") return "Commercial";
  return "For Sale";
}

export default function PropertyDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [inquiryMode, setInquiryMode] = useState(null); // "tour" | "details" | null

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getProperty(id, token)
      .then(setProperty)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  // Similar properties: same type + district first; if that's too thin, widen
  // to just the same type so the section still has something useful.
  useEffect(() => {
    if (!property) return;
    let cancelled = false;

    async function loadSimilar() {
      try {
        let results = await api.getProperties({ type: property.property_type, district: property.district });
        results = results.filter((p) => p.id !== property.id);
        if (results.length < 3) {
          const broader = await api.getProperties({ type: property.property_type });
          const seen = new Set(results.map((p) => p.id));
          for (const p of broader) {
            if (p.id !== property.id && !seen.has(p.id)) {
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
  }, [property]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-ink-900">Property not found</h1>
        <p className="mt-2 text-slate-500">{error || "This listing may have been removed."}</p>
        <Link to="/marketplace" className="mt-6 inline-block font-semibold text-brand-500 hover:underline">
          ← Back to Marketplace
        </Link>
      </div>
    );
  }

  const acres = property.property_type === "land" && property.size_sqm ? (Number(property.size_sqm) / 4046.86).toFixed(2) : null;
  const referenceCode = `PR-${property.id.slice(0, 6).toUpperCase()}`;

  const sizeText = acres ? `${acres} acres` : property.size_sqm ? `${Number(property.size_sqm).toLocaleString()} sqm` : null;
  const priceText = `${property.currency} ${Number(property.price).toLocaleString()}`;
  const facts = [
    property.bedrooms ? { icon: BedDouble, label: "Bedrooms", value: property.bedrooms } : null,
    property.bathrooms ? { icon: Bath, label: "Bathrooms", value: property.bathrooms } : null,
    sizeText ? { icon: Ruler, label: "Size", value: sizeText } : null,
    { icon: Home, label: "Type", value: property.property_type, capitalize: true },
  ].filter(Boolean);

  const CARD = "rounded-md border border-concrete-200 bg-white p-6 shadow-card-rest";
  const H2 = "text-lg font-semibold text-ink-900";

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: property.title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* cancelled */
    }
  }

  return (
    <>
      <Seo
        title={property.title}
        description={property.description || `${property.title}${formatLocation(property) ? ` in ${formatLocation(property)}` : ""}, Rwanda.`}
        path={`/marketplace/${property.id}`}
      />

      <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:pb-20">
        {/* Breadcrumb + share: its own row, so nothing floats over the photo. */}
        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
            <Link to="/marketplace" className="inline-flex items-center gap-1.5 font-medium text-ink-900 hover:text-accent-600">
              <ArrowLeft className="h-4 w-4" /> Marketplace
            </Link>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
            <span className="truncate">{property.title}</span>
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
            images={property.images?.length ? property.images : property.image_url ? [property.image_url] : []}
            alt={property.title}
            layout="hero"
            heroClassName="h-[300px] sm:h-[420px] lg:h-[520px]"
            badge={
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/50 to-transparent px-5 pb-5 pt-24 pr-28 sm:px-8 sm:pb-7 sm:pr-32">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">ID: {referenceCode}</span>
                  <span className="rounded-full bg-gold-400 px-2.5 py-1 text-xs font-bold text-ink-900">{badgeLabel(property.property_type)}</span>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-300">{property.status}</span>
                </div>
                <h1 className="mt-3 max-w-3xl text-2xl font-semibold text-white sm:text-3xl">{property.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/85">
                  {formatLocation(property) && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" />
                      {formatLocation(property)}
                    </span>
                  )}
                  <RatingBadge tone="light" rating={property.rating} reviewCount={property.review_count} emptyLabel="No reviews yet" />
                </div>
              </div>
            }
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:gap-10">
          {/* Primary column: every block is its own card with the same gap. */}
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

            <section data-no-reveal className={CARD}>
              <h2 className={H2}>About this property</h2>
              <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed text-slate-600">
                {property.description || "No additional description provided."}
              </p>
            </section>

            <section data-no-reveal className={CARD}>
              <h2 className={H2}>Details</h2>
              <dl className="mt-4 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                {[
                  { label: "Property type", value: property.property_type },
                  { label: "Status", value: property.status },
                  { label: "Bedrooms", value: property.bedrooms },
                  { label: "Bathrooms", value: property.bathrooms },
                  { label: "Size", value: sizeText },
                  { label: "District", value: property.district || property.city },
                  { label: "Sector", value: property.sector },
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
            </section>

            <section data-no-reveal className={`${CARD} [&>div]:!mt-0`}>
              <ReviewSection kind="property" id={property.id} onChanged={() => api.getProperty(id, token).then(setProperty).catch(() => {})} />
            </section>
          </div>

          {/* Sidebar: price + actions, then trust and contact. */}
          <aside className="order-first min-w-0 space-y-5 lg:order-none lg:sticky lg:top-28">
            <div className={CARD}>
              <p className="text-sm text-slate-500">Asking price</p>
              <p className="mt-1 text-3xl font-semibold text-ink-900">{priceText}</p>
              <p className="mt-1 text-sm capitalize text-slate-500">
                {property.property_type} · {property.status}
              </p>

              <button
                type="button"
                onClick={() => setInquiryMode("tour")}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-accent-500 py-3 text-sm font-semibold text-ink-950 hover:bg-accent-400"
              >
                <CalendarClock className="h-4 w-4" /> Schedule a tour
              </button>
              <div className="mt-3 grid grid-cols-1 gap-3">
                {property.owner ? (
                  <MessageButton
                    userId={property.owner.id}
                    label="Message the owner"
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-ink-900 py-3 text-sm font-semibold text-white hover:bg-ink-800 disabled:opacity-60"
                  />
                ) : (
                  <Link to="/experts" className="block rounded-md bg-ink-900 py-3 text-center text-sm font-semibold text-white hover:bg-ink-800">
                    Talk to an expert
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setInquiryMode("details")}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-concrete-300 bg-white py-3 text-sm font-semibold text-ink-900 hover:bg-concrete-50"
                >
                  <ClipboardList className="h-4 w-4" /> Request full details
                </button>
              </div>

              {property.owner && (
                <div className="mt-5 flex items-center gap-3 border-t border-concrete-100 pt-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white">
                    {property.owner.full_name?.[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Listed by</p>
                    <p className="truncate text-sm font-semibold text-ink-900">{property.owner.full_name}</p>
                  </div>
                </div>
              )}
            </div>

            <div className={`${CARD} flex items-start gap-3 p-5`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                  {property.is_approved ? "Verified listing" : "Pending review"}
                  <BadgeCheck className="h-4 w-4 text-emerald-600" />
                </p>
                <p className="mt-0.5 text-sm text-slate-500">Reviewed by the CivilBridge team.</p>
              </div>
            </div>

            <div className={`${CARD} p-5`}>
              <p className="text-sm font-semibold text-ink-900">Questions about listings?</p>
              <div className="mt-3 space-y-2.5 text-sm">
                <a href="mailto:hello@civil-bridge.com" className="flex items-center gap-2.5 text-ink-900 hover:text-accent-600">
                  <Mail className="h-4 w-4 text-slate-400" /> hello@civil-bridge.com
                </a>
                <a href="https://wa.me/25078995646" className="flex items-center gap-2.5 text-ink-900 hover:text-accent-600">
                  <Phone className="h-4 w-4 text-slate-400" /> +250 789 956 46
                </a>
                <p className="flex items-center gap-2.5 text-slate-500">
                  <MapPin className="h-4 w-4 text-slate-400" /> Kigali, Rwanda
                </p>
              </div>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section data-no-reveal className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl font-semibold text-ink-900">You might also like</h2>
              <Link to="/marketplace" className="text-sm font-medium text-ink-900 hover:text-accent-600">
                View all properties
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((p) => (
                <Link
                  key={p.id}
                  to={`/marketplace/${p.id}`}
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
                    <span className="absolute right-3 top-3 rounded-full bg-ink-900 px-3 py-1 text-xs font-semibold text-white">
                      {badgeLabel(p.property_type)}
                    </span>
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

      {/* Phone: keep the price and the main action in reach while scrolling. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-concrete-200 bg-white px-4 py-3 shadow-overlay lg:hidden">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Asking price</p>
          <p className="truncate text-base font-semibold text-ink-900">{priceText}</p>
        </div>
        <button
          type="button"
          onClick={() => setInquiryMode("tour")}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-accent-500 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-accent-400"
        >
          <CalendarClock className="h-4 w-4" /> Schedule a tour
        </button>
      </div>

      {inquiryMode && (
        <PropertyInquiryModal property={property} mode={inquiryMode} onClose={() => setInquiryMode(null)} />
      )}
    </>
  );
}
