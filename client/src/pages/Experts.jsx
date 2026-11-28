import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Briefcase, BadgeCheck, ArrowRight, SlidersHorizontal, MapPin } from "lucide-react";
import { api } from "../lib/api";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import { SkeletonGrid, ExpertCardSkeleton } from "../components/Skeleton";
import { fadeUp, stagger } from "../lib/motion";
import { formatLocation } from "../lib/locations";
import LocationSelect from "../components/LocationSelect";
import RatingBadge from "../components/RatingBadge";
import { useAuth } from "../lib/AuthContext";
import Avatar from "../components/Avatar";

const categories = [
  { value: "all", label: "All Experts" },
  { value: "engineer", label: "Engineers" },
  { value: "architect", label: "Architects" },
  { value: "contractor", label: "Contractors" },
  { value: "surveyor", label: "Surveyors" },
  { value: "interior_designer", label: "Interior Designers" },
];

const sortOptions = [
  { value: "rating", label: "Highest Rated" },
  { value: "reviews", label: "Most Reviewed" },
  { value: "experience", label: "Most Experienced" },
  { value: "projects", label: "Most Projects" },
];

const ratingOptions = [
  { value: "", label: "Any rating" },
  { value: "4.5", label: "4.5+ stars" },
  { value: "4", label: "4+ stars" },
  { value: "3.5", label: "3.5+ stars" },
];

const experienceOptions = [
  { value: "", label: "Any experience" },
  { value: "3", label: "3+ years" },
  { value: "5", label: "5+ years" },
  { value: "10", label: "10+ years" },
];

const PAGE_SIZE = 6;

export default function Experts() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get("search") || "");
  const [activeCategory, setActiveCategory] = useState("all");
  const [district, setDistrict] = useState("");
  const [sector, setSector] = useState("");
  const [minRating, setMinRating] = useState("");
  const [minExperience, setMinExperience] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [sort, setSort] = useState("rating");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getExperts({
        category: activeCategory,
        district,
        sector,
        search: debouncedSearch || undefined,
        sort,
        min_rating: minRating || undefined,
        min_experience: minExperience || undefined,
        verified_only: verifiedOnly || undefined,
      })
      .then((data) => {
        setExperts(data);
        setVisibleCount(PAGE_SIZE);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeCategory, district, sector, debouncedSearch, sort, minRating, minExperience, verifiedOnly]);

  const visibleExperts = useMemo(() => experts.slice(0, visibleCount), [experts, visibleCount]);
  const activeExtraFilters = minRating || minExperience || verifiedOnly;

  return (
    <>
      <Seo
        title="Experts"
        description="Find and connect with verified engineers, architects, and contractors across Rwanda on CivilBridge."
        path="/experts"
      />

      {/* Hero */}
      <PageHero variant={2} title="Find a verified expert" image="/images/home/engineers-reviewing-plans.jpg">
        Engineers, architects and contractors across Rwanda, each checked by our team and reviewed by real clients.
      </PageHero>

      <section className="mx-auto max-w-7xl px-6 py-10">
        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search experts by name, profession, or specialization..."
            className="w-full rounded-sm border border-slate-300 py-3.5 pl-12 pr-4 text-sm shadow-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
          />
        </div>

        {/* Category pills */}
        <div className="mt-6 flex flex-wrap gap-3">
          {categories.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setActiveCategory(cat.value)}
              className={`rounded-sm px-4 py-2 text-sm font-bold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
                activeCategory === cat.value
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

          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className={`flex h-11 items-center gap-2 rounded-sm border px-4 text-sm font-bold transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
              showMoreFilters || activeExtraFilters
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
              <span className="mb-1 block font-semibold text-ink-900">Minimum Rating</span>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
              >
                {ratingOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <span className="mb-1 block font-semibold text-ink-900">Experience</span>
              <select
                value={minExperience}
                onChange={(e) => setMinExperience(e.target.value)}
                className="rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
              >
                {experienceOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 pb-2 text-sm font-semibold text-ink-900">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
              />
              Verified only
            </label>

            {activeExtraFilters && (
              <button
                type="button"
                onClick={() => {
                  setMinRating("");
                  setMinExperience("");
                  setVerifiedOnly(false);
                }}
                className="pb-2 text-sm font-bold text-ink-700 hover:underline"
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
                ? `${experts.length} verified ${experts.length === 1 ? "expert" : "experts"}`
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
            Card={ExpertCardSkeleton}
            count={6}
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          />
        )}

        {!loading && (
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {visibleExperts.map((e) => (
              <motion.div
                key={e.id}
                variants={fadeUp}
                whileHover={{ y: -4, transition: { duration: 0.3, ease: [0.22, 0.61, 0.36, 1] } }}
                className="rounded-sm border border-slate-200 p-6 shadow-sm transition-shadow duration-300 ease-[cubic-bezier(.22,.61,.36,1)] hover:shadow-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <Avatar gravatarUrl={e.gravatar_url} avatarUrl={e.avatar_url} name={e.full_name} className="h-16 w-16" />
                    {e.is_verified ? (
                      <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink-900 text-white ring-2 ring-white">
                        <BadgeCheck className="h-4 w-4" />
                      </span>
                    ) : null}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ink-900">{e.full_name}</h3>
                    <p className="text-sm text-ink-900">{e.specialty}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <RatingBadge rating={e.rating} reviewCount={e.review_count} emptyLabel="No reviews yet" />
                </div>

                {e.specialization && <p className="mt-3 text-sm text-slate-600">{e.specialization}</p>}

                {formatLocation(e) && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <MapPin className="h-4 w-4" />
                    {formatLocation(e)}
                  </p>
                )}
                {e.completed_projects > 0 && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <Briefcase className="h-4 w-4" />
                    {e.completed_projects} verified project{e.completed_projects === 1 ? "" : "s"}
                  </p>
                )}

                <Link
                  to={`/experts/${e.id}`}
                  className="mt-5 block rounded-sm bg-ink-900 py-2.5 text-center font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700 active:translate-y-0"
                >
                  View Profile
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && !experts.length && (
          <p className="mt-10 text-center text-slate-500">
            No experts match your filters — try a different search or category.
          </p>
        )}

        {!loading && visibleCount < experts.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 3)}
              className="rounded-sm bg-ink-900 px-8 py-3 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700 active:translate-y-0"
            >
              Load More Experts
            </button>
          </div>
        )}
      </section>

      {/* CTA */}
      <CtaBand title="Are you a construction professional?" body="Join our network of verified experts and get matched with clients who need your skills." to="/join-as-expert" label="Join as an expert" />
    </>
  );
}
