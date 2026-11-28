import { Link, useParams, Navigate } from "react-router-dom";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import { news, formatNewsDate } from "../data/news";

export function NewsList() {
  return (
    <>
      <Seo title="News and guides" description="Plain-language guides on construction costs, land and hiring professionals in Rwanda." path="/news" />
      <PageHero eyebrow="News and guides" title="Latest from CivilBridge">Plain-language advice on costs, land and hiring the right people.</PageHero>
      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-16 md:grid-cols-3">
        {news.map((a) => {
          const d = formatNewsDate(a.date);
          return (
            <Link key={a.slug} to={`/news/${a.slug}`} className="group overflow-hidden rounded-sm border border-slate-200 bg-white transition-shadow hover:shadow-lg">
              <img src={a.image} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <div className="p-6">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{a.category} · {d.full}</p>
                <h2 className="mt-2 font-display text-xl font-medium leading-snug text-ink-900 group-hover:text-accent-600">{a.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{a.excerpt}</p>
              </div>
            </Link>
          );
        })}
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
      <PageHero eyebrow={`${a.category} · ${d.full}`} title={a.title} />
      <article className="mx-auto max-w-3xl px-6 py-14">
        <img loading="lazy" decoding="async" src={a.image} alt="" className="mb-10 aspect-[16/9] w-full rounded-sm object-cover" />
        {a.body.map((p, i) => <p key={i} className="mb-5 text-lg leading-relaxed text-slate-700">{p}</p>)}
        <Link to="/news" className="mt-6 inline-block font-bold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">Back to all articles</Link>
      </article>
    </>
  );
}
