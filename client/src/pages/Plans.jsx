import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, MapPin, SlidersHorizontal, ArrowRight, BedDouble, Bath } from "lucide-react";
import { api } from "../lib/api";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import { SkeletonGrid, PropertyCardSkeleton } from "../components/Skeleton";
import { fadeUp, stagger } from "../lib/motion";
import { formatLocation } from "../lib/locations";
import LocationSelect from "../components/LocationSelect";
import RatingBadge from "../components/RatingBadge";
import { useAuth } from "../lib/AuthContext";
import AuthGate from "../components/AuthGate";
import { isAuthGateDismissed, dismissAuthGate } from "../lib/authGate";
import { getPlanBadge } from "../lib/isNew";

const pills = [
  { value: "all", label: "All Plans" },
  { value: "newly_listed", label: "Newly Listed" },
  { value: "best_value", label: "Best Value" },
  { value: "prime_locations", label: "Prime Locations" },
];

const typeOptions = [
  { value: "all", label: "Any type" },
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "land", label: "Land" },
  { value: "commercial", label: "Commercial" },
];

const priceOptions = [
  { value: "", label: "Any price" },
  { value: "0-50000000", label: "Under RWF 50M" },
  { value: "50000000-100000000", label: "RWF 50M - 100M" },
  { value: "100000000-200000000", label: "RWF 100M - 200M" },
  { value: "200000000-", label: "RWF 200M+" },
];

const bedroomOptions = [
  { value: "any", label: "Any" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5+", label: "5+" },
];

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
];

const PAGE_SIZE = 5;

function badgeStyle(badge) {
  if (badge === "new") return "bg-ink-900";
  if (badge === "hot") return "bg-orange-500";
  return null;
}

export default function Plans() {
  const { user, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAuthGate, setShowAuthGate] = useState(false);

  useEffect(() => {
    if (!authLoading && !user && !isAuthGateDismissed()) setShowAuthGate(true);
  }, [authLoading, user]);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activePill, setActivePill] = useState("all");
  const [type, setType] = useState("all");
  const [district, setDistrict] = useState("");
  const [sector, setSector] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [bedrooms, setBedrooms] = useState("any");
  const [bathrooms, setBathrooms] = useState("any");
  const [sizeMin, setSizeMin] = useState("");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [sort, setSort] = useState("featured");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const [price_min, price_max] = priceRange ? priceRange.split("-") : [undefined, undefined];

    setLoading(true);
    setError(null);
    api
      .getPlans({
        pill: activePill === "all" ? undefined : activePill,
        type,
        district,
        sector,
        bedrooms,
        bathrooms,
        size_min: sizeMin || undefined,
        price_min: price_min || undefined,
        price_max: price_max || undefined,
        search: debouncedSearch || undefined,
        sort,
      })
      .then((data) => {
        setPlans(data);
        setVisibleCount(PAGE_SIZE);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activePill, type, district, sector, priceRange, bedrooms, bathrooms, sizeMin, debouncedSearch, sort]);

  const visiblePlans = useMemo(() => plans.slice(0, visibleCount), [plans, visibleCount]);

  return (
    <div className="relative">
      {showAuthGate && (
        <AuthGate
          variant="soft"
          from="/plans"
          title="Sign in for the full experience"
          message="Browsing is always free. Sign in to open a plan's full details, drawings, and media."
          onDismiss={() => {
            dismissAuthGate();
            setShowAuthGate(false);
          }}
        />
      )}
      <Seo
        title="Architectural Building Plans"
        description="Review professionally designed architectural building plans across Rwanda, complete with drawings and structural details, or generate a custom plan with AI."
        path="/plans"
      />

      {/* Hero */}
      <PageHero variant={3} title="Building plans, ready to build" image="/images/home/architectural-blueprint.jpg">
        Review ready-made architectural plans with layouts, renders and structural details, or generate a custom design with AI.
      </PageHero>

      <section className="mx-auto max-w-7xl px-6 py-10">
        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by location, type, or features..."
            className="w-full rounded-sm border border-slate-300 py-3.5 pl-12 pr-4 text-sm shadow-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          />
        </div>

        {/* Curated pills */}
        <div className="mt-6 flex flex-wrap gap-3">
          {pills.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setActivePill(p.value)}
              className={`rounded-sm px-4 py-2 text-sm font-bold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
                activePill === p.value
                  ? "bg-ink-900 text-white"
                  : "bg-concrete-100 text-ink-900 hover:bg-concrete-200"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Filter dropdowns */}
        <div className="mt-4 flex flex-wrap gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-11 rounded-sm border border-slate-300 bg-white px-4 text-sm text-ink-900 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          >
            {typeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label === "Any type" ? "Property Type" : opt.label}
              </option>
            ))}
          </select>

          <LocationSelect
            mode="filter"
            labels={false}
            className="w-full sm:w-[24rem]"
            district={district}
            sector={sector}
            onChange={(loc) => {
              setDistrict(loc.district);
              setSector(loc.sector);
            }}
          />

          <select
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            className="h-11 rounded-sm border border-slate-300 bg-white px-4 text-sm text-ink-900 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          >
            {priceOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value === "" ? "Price Range" : opt.label}
              </option>
            ))}
          </select>

          <select
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="h-11 rounded-sm border border-slate-300 bg-white px-4 text-sm text-ink-900 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          >
            <option value="any">Bedrooms</option>
            {bedroomOptions.slice(1).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} bed{opt.value !== "1" ? "s" : ""}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className={`flex h-11 items-center gap-2 rounded-sm border px-4 text-sm font-bold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
              showMoreFilters
                ? "border-ink-900 bg-concrete-100 text-ink-900"
                : "border-slate-300 bg-slate-50 text-ink-900 hover:bg-slate-100"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            More Filters
          </button>
        </div>

        {showMoreFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 flex flex-wrap items-end gap-4 rounded-sm border border-slate-200 bg-concrete-50 p-4"
          >
            <label className="text-sm text-slate-600">
              <span className="mb-1 block font-semibold text-ink-900">Bathrooms</span>
              <select
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
              >
                <option value="any">Any</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4+">4+</option>
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <span className="mb-1 block font-semibold text-ink-900">Min. Size (sqm)</span>
              <input
                type="number"
                min="0"
                placeholder="e.g. 150"
                value={sizeMin}
                onChange={(e) => setSizeMin(e.target.value)}
                className="w-32 rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
              />
            </label>

            {(bathrooms !== "any" || sizeMin) && (
              <button
                type="button"
                onClick={() => {
                  setBathrooms("any");
                  setSizeMin("");
                }}
                className="text-sm font-bold text-ink-700 hover:underline"
              >
                Clear
              </button>
            )}
          </motion.div>
        )}

        {/* Results count + sort */}
        <div className="mt-6 flex items-center justify-between border-b border-slate-200 pb-4">
          <p className="text-sm text-slate-500">
            {loading
              ? "Searching…"
              : user?.role === "admin"
                ? `${plans.length} ${plans.length === 1 ? "plan" : "plans"} available`
                : "Showing results"}
          </p>
          <label className="flex items-center gap-2 text-sm text-slate-500">
            Sort by:
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink-900 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && <p className="mt-6 text-red-600">{error}</p>}

        {loading && (
          <SkeletonGrid
            Card={PropertyCardSkeleton}
            count={5}
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          />
        )}

        {!loading && (
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {visiblePlans.map((p) => (
              <motion.div key={p.id} variants={fadeUp} className="min-w-0">
                <Link
                  to={`/plans/${p.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-md border border-concrete-200 bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-concrete-100">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <MapPin className="h-8 w-8" />
                      </div>
                    )}
                    {getPlanBadge(p) && (
                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold capitalize text-white ${badgeStyle(getPlanBadge(p))}`}
                      >
                        {getPlanBadge(p)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-2 min-h-[2.75rem] text-base font-semibold leading-snug text-ink-900">{p.title}</h3>
                    {formatLocation(p) ? (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{formatLocation(p)}</span>
                      </p>
                    ) : (
                      <span className="mt-1.5 block h-5" />
                    )}
                    <div className="mt-2">
                      <RatingBadge variant="compact" rating={p.rating} reviewCount={p.review_count} emptyLabel="New" />
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-concrete-100 pt-4">
                      <p className="text-lg font-semibold text-ink-900">
                        {p.currency} {Number(p.price).toLocaleString()}
                      </p>
                      <p className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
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
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && !plans.length && (
          <p className="mt-10 text-center text-slate-500">
            No plans match your filters — try widening your search.
          </p>
        )}

        {!loading && visibleCount < plans.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 5)}
              className="rounded-sm bg-ink-900 px-8 py-3 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700 active:translate-y-0"
            >
              Load More Plans
            </button>
          </div>
        )}
      </section>

      {/* CTA */}
      <CtaBand title="Don't see the right plan?" body="Generate a custom plan with our AI design tool, shaped to your budget and requirements." to="/ai-studio" label="Create a custom plan" />
    </div>
  );
}
