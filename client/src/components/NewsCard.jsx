import { Link } from "react-router-dom";
import { ArrowRight, Clock } from "lucide-react";
import { formatNewsDate, readMinutes } from "../data/news";

// Article card for the news list. Compact: 16:9 photo, one meta line, a
// two-line title, a two-line summary and a Read more link pinned to the bottom.
export default function NewsCard({ article: a }) {
  const d = formatNewsDate(a.date);
  return (
    <Link
      to={`/news/${a.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-concrete-200 bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-concrete-100">
        <img src={a.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink-900 shadow-card-rest">{a.category}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
          <span>{d.full}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {readMinutes(a)} min read
          </span>
        </p>
        <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-ink-900">{a.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{a.excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold text-ink-900">
          <span className="border-b-2 border-accent-500 pb-0.5">Read more</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
