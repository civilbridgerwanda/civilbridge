import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, MapPin, ArrowRight, SlidersHorizontal } from "lucide-react";
import { api } from "../lib/api";
import { socket } from "../lib/socket";
import { fadeUp, stagger } from "../lib/motion";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import { SkeletonGrid, PropertyCardSkeleton } from "../components/Skeleton";
import { formatLocation } from "../lib/locations";
import LocationSelect from "../components/LocationSelect";
import { useAuth } from "../lib/AuthContext";
import AuthGate from "../components/AuthGate";
import { isAuthGateDismissed, dismissAuthGate } from "../lib/authGate";

const categories = [
  { value: "all", label: "All Properties" },
  { value: "house", label: "Houses" },
  { value: "land", label: "Land" },
  { value: "commercial", label: "Commercial" },
  { value: "apartment", label: "Apartments" },
];

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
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

const bathroomOptions = [
  { value: "any", label: "Any" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4+", label: "4+" },
];

const PAGE_SIZE = 6;

function badgeLabel(type) {
  if (type === "land") return "Land";
  if (type === "commercial") return "Commercial";
  return "For Sale";
}

function metaLine(p) {
  if (p.property_type === "land") {
    const acres = p.size_sqm ? (Number(p.size_sqm) / 4046.86).toFixed(1) : null;
    return acres ? `${acres} acres` : null;
  }
  if (p.property_type === "commercial") {
    return p.size_sqm ? `${Number(p.size_sqm).toLocaleString()} sqm` : null;
  }
  const parts = [];
  if (p.bedrooms) parts.push(`${p.bedrooms} Beds`);
  if (p.bathrooms) parts.push(`${p.bathrooms} Baths`);
  if (p.size_sqm) parts.push(`${Number(p.size_sqm).toLocaleString()} sqm`);
  return parts.join(" \u00B7 ");
}

export default function Marketplace() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [justAdded, setJustAdded] = useState(null);
  const [showAuthGate, setShowAuthGate] = useState(false);

  // Wait for auth to resolve before deciding whether to show the gate, so a
  // signed-in visitor never sees it flash on before their session loads.
  useEffect(() => {
    if (!authLoading && !user && !isAuthGateDismissed()) setShowAuthGate(true);
  }, [authLoading, user]);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get("search") || "");
  const [activeType, setActiveType] = useState("all");
  const [district, setDistrict] = useState("");
  const [sector, setSector] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [bedrooms, setBedrooms] = useState("any");
  const [bathrooms, setBathrooms] = useState("any");
  const [sizeMin, setSizeMin] = useState("");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [sort, setSort] = useState("featured");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Debounce the search box so we're not hitting the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Re-fetch from the backend whenever a filter changes.
  useEffect(() => {
    const [price_min, price_max] = priceRange ? priceRange.split("-") : [undefined, undefined];

    setLoading(true);
    setError(null);
    api
      .getProperties({
        type: activeType,
        district,
        sector,
        bedrooms,
        bathrooms,
        size_min: sizeMin || undefined,
        price_min: price_min || undefined,
        price_max: price_max || undefined,
        search: debouncedSearch || undefined,
        sort: sort === "featured" ? undefined : sort,
      })
      .then((data) => {
        setProperties(data);
        setVisibleCount(PAGE_SIZE);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeType, district, sector, priceRange, bedrooms, bathrooms, sizeMin, debouncedSearch, sort]);

  // Live updates: a newly created property slides in immediately if it
  // matches the current filters - no refresh, no re-fetch.
  useEffect(() => {
    function handleCreated(property) {
      const matchesType = activeType === "all" || property.property_type === activeType;
      if (!matchesType) return;
      setProperties((prev) => [property, ...prev]);
      setJustAdded(property.id);
      setTimeout(() => setJustAdded(null), 3000);
    }

    socket.on("property:created", handleCreated);
    return () => socket.off("property:created", handleCreated);
  }, [activeType]);

  const visibleProperties = useMemo(
    () => properties.slice(0, visibleCount),
    [properties, visibleCount]
  );

  return (
    <div className="relative">
      <Seo
        title="Land & Property Marketplace"
        description="Browse verified houses, commercial properties, and land plots for sale across Rwanda on CivilBridge."
        path="/marketplace"
      />

      {showAuthGate && (
        <AuthGate
          variant="soft"
          from="/marketplace"
          title="Sign in for the full experience"
          message="Browsing is always free. Sign in to view full listing details, save favorites, and message owners directly."
          onDismiss={() => {
            dismissAuthGate();
            setShowAuthGate(false);
          }}
        />
      )}

      {/* Hero */}
      <PageHero variant={1} title="Land and property marketplace" image="/images/home/modern-residential.jpg">
        Browse plots, houses and commercial buildings for sale across Rwanda. Filter by district and sector, then message the owner.
      </PageHero>

      <section className="mx-auto max-w-7xl px-6 py-10">
        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search properties by location, type, or price..."
            className="w-full rounded-sm border border-slate-300 py-3.5 pl-12 pr-4 text-sm shadow-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          />
        </div>

        {/* Category pills */}
        <div className="mt-6 flex flex-wrap gap-3">
          {categories.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setActiveType(cat.value)}
              className={`rounded-sm px-4 py-2 text-sm font-bold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
                activeType === cat.value
                  ? "bg-ink-900 text-white"
                  : "bg-concrete-100 text-ink-900 hover:bg-concrete-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Filter dropdowns */}
        <div className="mt-4 flex flex-wrap gap-3">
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
                {bathroomOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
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
                ? `${properties.length} ${properties.length === 1 ? "property" : "properties"} found`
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
            count={6}
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          />
        )}

        {!loading && (
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {visibleProperties.map((p) => (
              <motion.div key={p.id} variants={fadeUp} className="min-w-0">
                <Link
                  to={`/marketplace/${p.id}`}
                  className={`group flex h-full flex-col overflow-hidden rounded-md border bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay ${
                    justAdded === p.id ? "border-accent-500 ring-2 ring-accent-300" : "border-concrete-200"
                  }`}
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
                        <MapPin className="h-10 w-10" />
                      </div>
                    )}
                    <span className="absolute right-3 top-3 rounded-full bg-ink-900 px-3 py-1 text-xs font-semibold text-white">
                      {badgeLabel(p.property_type)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-2 min-h-[3rem] text-lg font-semibold leading-snug text-ink-900">{p.title}</h3>
                    {formatLocation(p) ? (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <span className="truncate">{formatLocation(p)}</span>
                      </p>
                    ) : (
                      <span className="mt-1.5 block h-5" />
                    )}
                    <p className="mt-1 min-h-[1.25rem] text-sm text-slate-500">{metaLine(p)}</p>
                    <p className="mt-auto border-t border-concrete-100 pt-4 text-xl font-semibold text-ink-900">
                      {p.currency} {Number(p.price).toLocaleString()}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && !properties.length && (
          <p className="mt-10 text-center text-slate-500">
            No properties match your filters. Try a different search or category.
          </p>
        )}

        {!loading && visibleCount < properties.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 3)}
              className="rounded-sm bg-ink-900 px-8 py-3 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700 active:translate-y-0"
            >
              Load More
            </button>
          </div>
        )}
      </section>

      {/* CTA */}
      <CtaBand title="Have a property to sell?" body="List it on CivilBridge and reach buyers and investors across Rwanda." to="/list-property" label="List a property" />
    </div>
  );
}
