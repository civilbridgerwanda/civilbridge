import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Briefcase,
  BadgeCheck,
  ArrowLeft,
  Loader2,
  MapPin,
  Award,
  Star,
  Eye,
  Layers,
  Share2,
  Check,
  MessageSquare,
} from "lucide-react";
import { api } from "../lib/api";
import Seo from "../components/Seo";
import MessageButton from "../components/MessageButton";
import RatingBadge from "../components/RatingBadge";
import ReviewSection from "../components/ReviewSection";
import Avatar from "../components/Avatar";
import { formatLocation } from "../lib/locations";

const CATEGORY_LABEL = {
  engineer: "Engineer",
  architect: "Architect",
  contractor: "Contractor",
  surveyor: "Surveyor",
  interior_designer: "Interior designer",
};

function Block({ title, children, className = "" }) {
  return (
    <section className={`rounded-md border border-slate-200 bg-white p-6 shadow-card-rest ${className}`}>
      <h2 className="text-lg font-bold text-ink-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Fact({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-concrete-100 text-ink-900">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-extrabold leading-tight text-ink-900">{value}</p>
        <p className="truncate text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export default function ExpertDetail() {
  const { id } = useParams();
  const [expert, setExpert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getExpert(id)
      .then(setExpert)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Similar experts: same category + district first; widen to just the same
  // category if that's too thin.
  useEffect(() => {
    if (!expert) return;
    let cancelled = false;

    async function loadSimilar() {
      try {
        let results = await api.getExperts({ category: expert.category, district: expert.district });
        results = results.filter((e) => e.id !== expert.id);
        if (results.length < 3) {
          const broader = await api.getExperts({ category: expert.category });
          const seen = new Set(results.map((e) => e.id));
          for (const e of broader) {
            if (e.id !== expert.id && !seen.has(e.id)) {
              results.push(e);
              seen.add(e.id);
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
  }, [expert]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error || !expert) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-ink-900">Expert not found</h1>
        <p className="mt-2 text-slate-500">{error || "This profile may no longer be available."}</p>
        <Link to="/experts" className="mt-6 inline-block font-semibold text-brand-500 hover:underline">
          ← Back to Expert Directory
        </Link>
      </div>
    );
  }

  const location = formatLocation(expert);
  const firstName = expert.full_name?.split(" ")[0];
  const category = CATEGORY_LABEL[expert.category] || expert.category;

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <div className="bg-concrete-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Seo
          title={expert.full_name}
          description={`${expert.specialty}${location ? ` in ${location}` : ""} - CivilBridge expert.`}
          path={`/experts/${expert.id}`}
        />

        <Link to="/experts" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-ink-900">
          <ArrowLeft className="h-4 w-4" />
          Back to Expert Directory
        </Link>

        {/* Header card */}
        <div className="mt-5 overflow-hidden rounded-md border border-slate-200 bg-white shadow-card-rest">
          <div className="relative h-36 bg-ink-900 sm:h-44">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-accent-500" />
          </div>
          <div className="px-6 pb-6 sm:px-8">
            <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-16">
              <div className="relative shrink-0">
                <Avatar
                  gravatarUrl={expert.gravatar_url}
                  avatarUrl={expert.avatar_url}
                  name={expert.full_name}
                  className="h-28 w-28 ring-4 ring-white sm:h-32 sm:w-32"
                  textClassName="text-4xl"
                />
                {expert.is_verified ? (
                  <span
                    title="Verified by CivilBridge"
                    className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent-500 text-ink-900 ring-2 ring-white"
                  >
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                ) : null}
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button
                  type="button"
                  onClick={share}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:bg-concrete-50"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  {copied ? "Link copied" : "Share"}
                </button>
                <MessageButton
                  userId={expert.user_id}
                  label={`Message ${firstName}`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-accent-500 px-6 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">{expert.full_name}</h1>
                {expert.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-concrete-100 px-2 py-1 text-xs font-semibold text-ink-900">
                    <BadgeCheck className="h-3.5 w-3.5 text-ink-700" /> Verified expert
                  </span>
                )}
              </div>
              <p className="mt-1 text-lg font-medium text-ink-700">
                {expert.specialty}
                {category && category.toLowerCase() !== (expert.specialty || "").toLowerCase() && (
                  <>
                    <span className="text-slate-400"> / </span>
                    <span className="text-slate-600">{category}</span>
                  </>
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                {location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {location}, Rwanda
                  </span>
                )}
                <RatingBadge rating={expert.rating} reviewCount={expert.review_count} emptyLabel="No reviews yet" />
              </div>
            </div>
          </div>

          {/* Facts */}
          <div className="grid grid-cols-2 divide-slate-100 border-t border-slate-100 lg:grid-cols-4 lg:divide-x [&>div]:border-b [&>div]:border-slate-100 lg:[&>div]:border-b-0">
            <Fact icon={Award} value={`${expert.years_experience || 0} yrs`} label="Experience" />
            <Fact icon={Briefcase} value={expert.completed_projects || 0} label="Verified projects" />
            <Fact
              icon={Star}
              value={expert.review_count > 0 && expert.rating ? Number(expert.rating).toFixed(1) : "New"}
              label={expert.review_count > 0 ? `${expert.review_count} review${expert.review_count === 1 ? "" : "s"}` : "No reviews yet"}
            />
            <Fact icon={Eye} value={expert.view_count || 0} label="Profile views" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-6">
            <Block title={`About ${firstName}`}>
              {expert.bio ? (
                <p className="max-w-prose whitespace-pre-line leading-relaxed text-slate-600">{expert.bio}</p>
              ) : (
                <p className="text-slate-400">{firstName} hasn't added a bio yet.</p>
              )}
            </Block>

            {expert.portfolio?.length > 0 && (
              <Block title="Recent work">
                <div className="grid gap-4 sm:grid-cols-2">
                  {expert.portfolio.map((item) => (
                    <article key={item.id} className="overflow-hidden rounded-md border border-slate-200">
                      {item.image_url ? (
                        <img loading="lazy" decoding="async" src={item.image_url} alt={item.title} className="h-44 w-full object-cover" />
                      ) : (
                        <div className="flex h-44 items-center justify-center bg-concrete-100 text-slate-300">
                          <Layers className="h-8 w-8" />
                        </div>
                      )}
                      <div className="p-4">
                        <p className="font-bold text-ink-900">{item.title}</p>
                        {item.description && <p className="mt-1 text-sm text-slate-500">{item.description}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              </Block>
            )}

            <div className="rounded-md border border-slate-200 bg-white p-6 shadow-card-rest [&>div:first-child]:mt-0">
              <ReviewSection kind="expert" id={expert.id} onChanged={() => api.getExpert(id).then(setExpert).catch(() => {})} />
            </div>
          </div>

          {/* Side column */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <Block title="Details">
              <dl className="space-y-4 text-sm">
                {[
                  ["Profession", category],
                  ["Title", category?.toLowerCase() !== (expert.specialty || "").toLowerCase() ? expert.specialty : null],
                  ["Specialization", expert.specialization],
                  ["Based in", location ? `${location}, Rwanda` : null],
                  ["Experience", `${expert.years_experience || 0} years`],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="text-right font-semibold text-ink-900">{v}</dd>
                    </div>
                  ))}
              </dl>
            </Block>

            <div className="rounded-md bg-ink-900 p-6 text-white">
              <MessageSquare className="h-6 w-6 text-accent-500" />
              <p className="mt-3 text-lg font-bold">Talk to {firstName}</p>
              <p className="mt-1 text-sm text-slate-300">
                Describe your project and {firstName} will reply inside CivilBridge, so everything stays in one place.
              </p>
              <MessageButton
                userId={expert.user_id}
                label={`Message ${firstName}`}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-accent-500 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400 disabled:opacity-60"
              />
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-ink-900">Similar experts</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              {similar.map((e) => (
                <Link
                  key={e.id}
                  to={`/experts/${e.id}`}
                  className="rounded-md border border-slate-200 bg-white p-5 shadow-card-rest transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center gap-3">
                    <Avatar gravatarUrl={e.gravatar_url} avatarUrl={e.avatar_url} name={e.full_name} className="h-12 w-12" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink-900">{e.full_name}</p>
                      <p className="truncate text-sm text-ink-700">{e.specialty}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <RatingBadge variant="compact" rating={e.rating} reviewCount={e.review_count} emptyLabel="New" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
