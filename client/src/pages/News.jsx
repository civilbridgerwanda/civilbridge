import { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ChevronRight, Clock } from "lucide-react";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import NewsCard from "../components/NewsCard";
import ShareMenu from "../components/ShareMenu";
import ArticleEngagement from "../components/ArticleEngagement";
import { news, formatNewsDate, readMinutes } from "../data/news";

export function NewsList() {
  const [cat, setCat] = useState("All");
  const categories = ["All", ...Array.from(new Set(news.map((n) => n.category)))];
  const shown = cat === "All" ? news : news.filter((n) => n.category === cat);

  return (
    <>
      <Seo title="News and guides" description="Plain-language guides on construction costs, land and hiring professionals in Rwanda." path="/news" />
      <PageHero eyebrow="News and guides" title="Latest from CivilBridge">Plain-language advice on costs, land and hiring the right people.</PageHero>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter articles by topic">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                cat === c ? "bg-ink-900 text-white" : "bg-concrete-100 text-ink-900 hover:bg-concrete-200"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div data-no-reveal className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <NewsCard key={a.slug} article={a} />
          ))}
        </div>
      </div>
      <CtaBand title="Have a project in mind?" body="Upload your plan and get a cost estimate checked by a professional." to="/estimator" label="Get a cost estimate" />
    </>
  );
}

export function NewsArticle() {
  const { slug } = useParams();
  const a = news.find((n) => n.slug === slug);
  if (!a) return <Navigate to="/news" replace />;
  const d = formatNewsDate(a.date);
  const related = news.filter((n) => n.slug !== a.slug).slice(0, 4);

  return (
    <>
      <Seo
        title={a.title}
        description={a.excerpt}
        path={`/news/${a.slug}`}
        type="article"
        image={`https://civil-bridge.com${a.image}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          datePublished: a.date,
          image: `https://civil-bridge.com${a.image}`,
          author: { "@type": "Organization", name: "CivilBridge" },
          publisher: { "@type": "Organization", name: "CivilBridge", logo: { "@type": "ImageObject", url: "https://civil-bridge.com/logo.png" } },
        }}
      />

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 md:pt-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-slate-500">
          <Link to="/news" className="font-medium text-ink-900 hover:text-accent-600">News and guides</Link>
          <ChevronRight className="h-4 w-4 text-slate-300" />
          <span>{a.category}</span>
        </nav>

        {/* One column of content on the left, a sticky rail on the right, so
            breadcrumb, title, photo and text all start on the same edge. */}
        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <article className="min-w-0">
            <header>
              <span className="rounded-full bg-concrete-100 px-3 py-1 text-xs font-semibold text-ink-900">{a.category}</span>
              <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-ink-900 md:text-[2rem]">{a.title}</h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600 md:text-lg">{a.excerpt}</p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-concrete-200 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-accent-500">CB</span>
                  <div>
                    <p className="text-sm font-semibold text-ink-900">CivilBridge team</p>
                    <p className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{d.full}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {readMinutes(a)} min read
                      </span>
                    </p>
                  </div>
                </div>
                <ShareMenu title={a.title} text={a.excerpt} />
              </div>
            </header>

            <img
              loading="eager"
              decoding="async"
              src={a.image}
              alt=""
              className="mt-6 aspect-[16/9] w-full rounded-md object-cover"
            />

            <div className="mt-8">
              {a.body.map((p, i) => (
                <p key={i} className="mb-5 text-base leading-8 text-slate-700 md:text-[1.0625rem]">
                  {p}
                </p>
              ))}
            </div>

            <div className="mt-8 border-t border-concrete-200 pt-5">
              <p className="mb-3 text-sm font-semibold text-ink-900">Share this article</p>
              <ShareMenu title={a.title} text={a.excerpt} inline />
            </div>

            <ArticleEngagement slug={a.slug} />
          </article>

          <aside className="min-w-0 space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-md bg-ink-900 p-5 text-white">
              <h2 className="text-lg font-semibold">Planning to build?</h2>
              <p className="mt-1.5 text-sm text-white/75">Upload your plan and get a cost estimate checked by a professional engineer or architect.</p>
              <Link
                to="/estimator"
                className="mt-4 inline-flex rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-accent-400"
              >
                Get a cost estimate
              </Link>
            </div>

            {related.length > 0 && (
              <div className="rounded-md border border-concrete-200 bg-white p-5 shadow-card-rest">
                <h2 className="text-base font-semibold text-ink-900">More to read</h2>
                <ul className="mt-4 space-y-4">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link to={`/news/${r.slug}`} className="group flex gap-3">
                        <img src={r.image} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900 group-hover:text-accent-600">{r.title}</p>
                          <p className="mt-1 text-xs text-slate-500">{r.category} · {readMinutes(r)} min read</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to="/news" className="mt-4 inline-block text-sm font-semibold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">
                  All articles
                </Link>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
