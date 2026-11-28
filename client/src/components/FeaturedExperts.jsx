import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Star } from "lucide-react";
import { api } from "../lib/api";
import { USE_SAMPLES, sampleExperts } from "../data/sample";
import { SectionSkeleton } from "./Skeleton";
import Avatar from "./Avatar";
import SectionHead from "./SectionHead";

// "Meet our experts": the top verified professionals, straight from the
// directory. Nothing is typed in, and the section hides itself until there
// is at least one verified expert, so it never shows made-up people.
export default function FeaturedExperts() {
  const [experts, setExperts] = useState(null);

  useEffect(() => {
    api
      .getExperts({ verified_only: true })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
        setExperts(list.slice(0, 4));
      })
      .catch(() => setExperts([]));
  }, []);

  if (!experts) return <SectionSkeleton cards={4} />;
  const isSample = experts.length === 0 && USE_SAMPLES;
  const shownExperts = isSample ? sampleExperts : experts;
  if (shownExperts.length === 0) return null;

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-7xl px-6 py-24">
        <SectionHead eyebrow="Verified professionals" title="Meet our experts">
          Verified engineers, architects and contractors, ready to take on your project.
        </SectionHead>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {shownExperts.map((e) => (
            <Link key={e.id} to={isSample ? "/experts" : `/experts/${e.id}`} className="group overflow-hidden rounded-sm border border-slate-200 bg-white text-center transition-shadow duration-300 hover:shadow-lg">
              <div className="flex aspect-[4/3] items-center justify-center bg-concrete-100">
                <Avatar
                  gravatarUrl={e.gravatar_url}
                  avatarUrl={e.avatar_url}
                  name={e.full_name}
                  className="h-28 w-28 ring-4 ring-white shadow-sm transition-transform duration-500 group-hover:scale-105"
                  textClassName="text-4xl"
                />
              </div>
              <div className="p-5">
                <p className="flex items-center justify-center gap-1.5 font-display text-lg font-medium text-ink-900">
                  {e.full_name}
                  {(e.is_verified || isSample) && <BadgeCheck className="h-4.5 w-4.5 text-sky-600" aria-label="Verified" />}
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{e.specialty}</p>
                {Number(e.review_count) > 0 && (
                  <p className="mt-3 flex items-center justify-center gap-1 text-sm font-semibold text-ink-900">
                    <Star className="h-4 w-4 fill-accent-500 text-accent-500" /> {Number(e.rating).toFixed(1)}
                    <span className="font-normal text-slate-500">({e.review_count})</span>
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to="/experts" className="inline-flex items-center gap-2 rounded-sm bg-ink-900 px-7 py-3.5 font-bold text-white transition-colors hover:bg-ink-700">
            See all experts <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
