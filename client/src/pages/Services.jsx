import { Link } from "react-router-dom";
import { ArrowRight, Calculator, FileText, MapPin, Users, Sparkles, Ruler } from "lucide-react";
import Seo from "../components/Seo";
import PageHero from "../components/PageHero";
import CtaBand from "../components/CtaBand";
import Faq from "../components/Faq";
import { estimateFaqs } from "../data/faqs";

const services = [
  {
    icon: Calculator,
    title: "Cost estimation",
    body: "Upload your plan and get a Bill of Quantities with costs priced for your district. A qualified professional checks it before you see it.",
    to: "/estimator",
    cta: "Start an estimate",
    img: "/images/home/construction-tablet-tech.jpg",
  },
  {
    icon: FileText,
    title: "Building plans",
    body: "Browse ready-made designs. See the layout first, then unlock the full drawing pack when you're ready to build.",
    to: "/plans",
    cta: "Browse plans",
    img: "/images/home/architectural-blueprint.jpg",
  },
  {
    icon: MapPin,
    title: "Land and property",
    body: "Houses, commercial buildings and plots from listed owners, filtered by district and sector, with a direct line to the seller.",
    to: "/marketplace",
    cta: "View listings",
    img: "/images/home/prime-land-plots.jpg",
  },
  {
    icon: Users,
    title: "Verified experts",
    body: "Engineers, architects and contractors reviewed by our team and rated by clients who have worked with them.",
    to: "/experts",
    cta: "Find an expert",
    img: "/images/home/engineers-reviewing-plans.jpg",
  },
];

const extras = [
  { icon: Ruler, title: "CAD drawings", body: "Add drawings to any estimate when you need them for permits or your builder." },
  { icon: Sparkles, title: "AI Studio", body: "Ask construction questions and get quick answers, or hand bigger jobs to the estimating engine." },
];

export default function Services() {
  return (
    <>
      <Seo title="Services" description="Cost estimates, building plans, property listings and verified experts for building in Rwanda." path="/services" />

      <PageHero variant={4} title="Everything you need to build in Rwanda" image="/images/home/new-construction.jpg">
        From the first cost figure to the final handover, CivilBridge keeps plans, prices, land and professionals in one place.
      </PageHero>

      <section className="mx-auto max-w-7xl space-y-20 px-6 py-20">
        {services.map((s, i) => (
          <div key={s.title} className={`grid items-center gap-10 lg:grid-cols-2 ${i % 2 ? "lg:[&>div:first-child]:order-2" : ""}`}>
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-md bg-ink-900 text-accent-500">
                <s.icon className="h-6 w-6" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-semibold text-ink-900 md:text-4xl">{s.title}</h2>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-slate-600">{s.body}</p>
              <Link to={s.to} className="mt-6 inline-flex items-center gap-2 font-bold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4 hover:decoration-4">
                {s.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <img src={s.img} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-sm object-cover" />
          </div>
        ))}
      </section>

      <section className="bg-concrete-100">
        <div className="mx-auto grid max-w-7xl gap-5 px-6 py-16 md:grid-cols-2">
          {extras.map((e) => (
            <div key={e.title} className="flex gap-5 rounded-sm border-l-4 border-accent-500 bg-white p-7">
              <e.icon className="mt-1 h-7 w-7 shrink-0 text-ink-900" />
              <div>
                <h3 className="font-display text-xl font-bold text-ink-900">{e.title}</h3>
                <p className="mt-1 text-slate-600">{e.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-20">
        <h2 className="font-display text-3xl font-semibold text-ink-900 md:text-4xl">Questions about estimates</h2>
        <div className="mt-8">
          <Faq items={estimateFaqs} />
        </div>
      </section>

      <CtaBand title="Ready to see your numbers?" body="Create a free account and upload a plan to get your first estimate." to="/get-started" label="Create a free account" />
    </>
  );
}
