import { Link } from "react-router-dom";
import { news, formatNewsDate } from "../data/news";
import SectionHead from "./SectionHead";

export default function NewsSection() {
  return (
    <section className="relative overflow-hidden bg-concrete-100">
      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <SectionHead eyebrow="News and guides" title="Latest from CivilBridge">
          Plain-language advice on costs, land and hiring the right people.
        </SectionHead>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {news.slice(0, 3).map((a) => {
            const d = formatNewsDate(a.date);
            return (
              <Link key={a.slug} to={`/news/${a.slug}`} className="group overflow-hidden rounded-sm border border-slate-200 bg-white transition-shadow hover:shadow-lg">
                <div className="relative">
                  <img src={a.image} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
                  <span className="absolute left-4 top-4 flex flex-col items-center rounded-sm bg-accent-500 px-3 py-1.5 text-ink-900">
                    <span className="font-display text-lg font-bold leading-none">{d.day}</span>
                    <span className="text-[11px] font-medium uppercase">{d.month}</span>
                  </span>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{a.category}</p>
                  <h3 className="mt-2 font-display text-xl font-medium leading-snug text-ink-900 group-hover:text-accent-600">{a.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{a.excerpt}</p>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Link to="/news" className="rounded-sm border-2 border-ink-900 px-7 py-3 font-bold text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">All articles</Link>
        </div>
      </div>
    </section>
  );
}
