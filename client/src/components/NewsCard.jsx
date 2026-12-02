import { Link } from "react-router-dom";
import { ArrowRight, Clock } from "lucide-react";
import { formatNewsDate, readMinutes } from "../data/news";

// Article card used on the news list and under each article.
// `featured` lays it out as a wide image-left card for the newest story.
export default function NewsCard({ article: a, featured = false }) {
  const d = formatNewsDate(a.date);
  const meta = (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      <span>{d.full}</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5" /> {readMinutes(a)} min read
      </span>
    </p>
  );

  if (featured) {
    return (
      <Link
        to={`/news/${a.slug}`}
        className="group grid overflow-hidden rounded-md border border-concrete-200 bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay md:grid-cols-5"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-concrete-100 md:col-span-3 md:aspect-auto md:min-h-[340px]">
          <img src={a.image} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
        <div className="flex flex-col justify-center p-6 md:col-span-2 md:p-9">
          <span className="w-fit rounded-full bg-concrete-100 px-3 py-1 text-xs font-semibold text-ink-900">{a.category}</span>
          <h2 className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-ink-900 md:text-3xl">{a.title}</h2>
          <p className="mt-3 leading-relaxed text-slate-600">{a.excerpt}</p>
          <div className="mt-5">{meta}</div>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink-900">
            <span className="border-b-2 border-accent-500 pb-0.5">Read article</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/news/${a.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-concrete-200 bg-white shadow-card-rest transition-shadow duration-200 hover:shadow-overlay"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-concrete-100">
        <img src={a.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink-900 shadow-card-rest">{a.category}</span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        {meta}
        <h3 className="mt-3 line-clamp-2 text-xl font-semibold leading-snug tracking-tight text-ink-900">{a.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{a.excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-ink-900">
          <span className="border-b-2 border-accent-500 pb-0.5">Read more</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
