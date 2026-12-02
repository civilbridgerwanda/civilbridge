import { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ChevronRight, Clock } from "lucide-react";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import NewsCard from "../components/NewsCard";
import ShareMenu from "../components/ShareMenu";
import { news, formatNewsDate, readMinutes } from "../data/news";

export function NewsList() {
  const [cat, setCat] = useState("All");
  const categories = ["All", ...Array.from(new Set(news.map((n) => n.category)))];
  const shown = cat === "All" ? news : news.filter((n) => n.category === cat);
  const [first, ...rest] = shown;

  return (
    <>
      <Seo title="News and guides" description="Plain-language guides on construction costs, land and hiring professionals in Rwanda." path="/news" />
      <PageHero eyebrow="News and guides" title="Latest from CivilBridge">Plain-language advice on costs, land and hiring the right people.</PageHero>

      <div className="mx-auto max-w-7xl px-6 py-12 md:py-16">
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

        {first && (
          <div data-no-reveal className="mt-8">
            <NewsCard article={first} featured />
          </div>
        )}

        {rest.length > 0 && (
          <div data-no-reveal className={`mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 ${rest.length > 2 ? "lg:grid-cols-3" : ""}`}>
            {rest.map((a) => (
              <NewsCard key={a.slug} article={a} />
            ))}
          </div>
        )}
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
  const related = news.filter((n) => n.slug !== a.slug).slice(0, 3);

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

      <article className="mx-auto max-w-[1100px] px-4 pb-16 pt-8 sm:px-6 md:pt-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-slate-500">
          <Link to="/news" className="font-medium text-ink-900 hover:text-accent-600">News and guides</Link>
          <ChevronRight className="h-4 w-4 text-slate-300" />
          <span>{a.category}</span>
        </nav>

        <header className="mx-auto mt-6 max-w-3xl">
          <span className="rounded-full bg-concrete-100 px-3 py-1 text-xs font-semibold text-ink-900">{a.category}</span>
          <h1 className="mt-4 text-3xl font-semibold leading-[1.15] tracking-tight text-ink-900 md:text-5xl">{a.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 md:text-xl">{a.excerpt}</p>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-concrete-200 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-accent-500">CB</span>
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
          className="mt-8 aspect-[16/9] w-full rounded-md object-cover md:aspect-[2/1]"
        />

        <div className="mx-auto mt-10 max-w-3xl">
          {a.body.map((p, i) => (
            <p key={i} className="mb-6 text-[1.0625rem] leading-[1.85] text-slate-700 md:text-lg md:leading-[1.85]">
              {p}
            </p>
          ))}

          <div className="mt-10 border-t border-concrete-200 pt-6">
            <p className="mb-3 text-sm font-semibold text-ink-900">Share this article</p>
            <ShareMenu title={a.title} text={a.excerpt} inline />
          </div>

          <div className="mt-10 rounded-md bg-ink-900 p-6 text-white md:p-8">
            <h2 className="text-xl font-semibold">Planning to build?</h2>
            <p className="mt-2 text-white/75">Upload your plan and get a cost estimate checked by a professional engineer or architect.</p>
            <Link
              to="/estimator"
              className="mt-5 inline-flex rounded-md bg-accent-500 px-5 py-2.5 text-sm font-semibold text-ink-950 hover:bg-accent-400"
            >
              Get a cost estimate
            </Link>
          </div>
        </div>

        {related.length > 0 && (
          <section data-no-reveal className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl font-semibold text-ink-900">Keep reading</h2>
              <Link to="/news" className="text-sm font-medium text-ink-900 hover:text-accent-600">All articles</Link>
            </div>
            <div className={`mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 ${related.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {related.map((r) => (
                <NewsCard key={r.slug} article={r} />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
