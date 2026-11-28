import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { USE_SAMPLES, sampleStats } from "../data/sample";
import AnimatedCounter from "./AnimatedCounter";
import { SectionSkeleton } from "./Skeleton";
import SectionHead from "./SectionHead";

// Platform statistics. Real counts from the database once both are above
// zero; until then the sample figures from data/sample.js are shown.
export default function Stats() {
  const [real, setReal] = useState(null);
  useEffect(() => {
    api.getPublicStats().then(setReal).catch(() => setReal({}));
  }, []);
  if (!real) return <SectionSkeleton cards={4} />;

  const hasReal = Number(real.verified_experts) > 0 && Number(real.projects_estimated) > 0;
  const items = hasReal
    ? [
        { label: "Verified experts", value: Number(real.verified_experts) },
        { label: "Projects estimated", value: Number(real.projects_estimated) },
        ...(real.rating ? [{ label: `Average rating (${real.rating.count} reviews)`, value: real.rating.average, decimals: true }] : []),
      ]
    : USE_SAMPLES
      ? sampleStats
      : [];
  if (!items.length) return null;

  return (
    <section className="bg-concrete-100">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHead eyebrow="Statistics" title="CivilBridge by the numbers" />
        <div className={`mt-12 grid gap-8 text-center sm:grid-cols-2 ${items.length >= 4 ? "lg:grid-cols-4" : items.length === 3 ? "lg:grid-cols-3" : ""}`}>
          {items.map((it) => (
            <div key={it.label} className="border-t-4 border-accent-500 bg-white px-4 py-8">
              <p className="font-display text-5xl font-bold text-ink-900">
                {it.decimals ? it.value.toFixed(1) : <AnimatedCounter to={it.value} suffix={it.suffix || ""} />}
              </p>
              <p className="mt-2 text-sm text-slate-500">{it.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
