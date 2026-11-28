import { useEffect, useState } from "react";
import { Star, Quote } from "lucide-react";
import { api } from "../lib/api";
import { USE_SAMPLES, sampleTestimonials } from "../data/sample";
import { SectionSkeleton } from "./Skeleton";
import SectionHead from "./SectionHead";
import Skyline from "./Skyline";

// Real client reviews only: the newest 4-5 star expert reviews with a written
// comment, from the database. Hidden until there are some.
export default function Testimonials() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api.getTestimonials().then((d) => setItems(Array.isArray(d) ? d : [])).catch(() => setItems([]));
  }, []);
  if (!items) return <SectionSkeleton cards={3} className="bg-concrete-100" />;
  const shown = items.length ? items : USE_SAMPLES ? sampleTestimonials : [];
  if (shown.length === 0) return null;
  return (
    <section className="relative overflow-hidden bg-concrete-100">
      <Skyline variant={3} className="text-slate-300/50" />
      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <SectionHead eyebrow="Testimonials" title="What our clients say" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {shown.map((t) => (
            <figure key={t.id} className="flex flex-col rounded-sm border border-slate-200 bg-white p-8">
              <Quote className="h-8 w-8 text-accent-500" strokeWidth={1.4} />
              <blockquote className="mt-4 flex-1 leading-relaxed text-slate-600">{t.comment}</blockquote>
              <div className="mt-5 flex gap-0.5" aria-label={`${t.rating} out of 5`}>
                {Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-accent-500 text-accent-500" />)}
              </div>
              <figcaption className="mt-3 border-t border-slate-100 pt-3">
                <p className="font-display font-medium text-ink-900">{t.reviewer}</p>
                <p className="text-sm text-slate-500">Reviewed {t.expert}{t.specialty ? `, ${t.specialty}` : ""}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
