import { Link } from "react-router-dom";
import { ArrowRight, Building2, ShieldCheck, Users } from "lucide-react";
import Seo from "../components/Seo";
import CtaBand from "../components/CtaBand";
import PageHero from "../components/PageHero";

const values = [
  {
    icon: Building2,
    title: "Built for Rwanda",
    body: "Prices, materials and regional data reflect the real Rwandan construction market, not generic global averages.",
  },
  {
    icon: ShieldCheck,
    title: "Checked by professionals",
    body: "Smart tools speed up the first pass. Licensed engineers and architects review before you build.",
  },
  {
    icon: Users,
    title: "One connected platform",
    body: "Estimates, plans, properties and experts live in one place instead of scattered across spreadsheets and phone calls.",
  },
];

export default function About() {
  return (
    <>
      <Seo title="About Us" description="The mission behind CivilBridge." path="/about" />

      <PageHero eyebrow="About us" title="More than a marketplace. A partner for every build in Rwanda.">
        CivilBridge is a construction intelligence platform for Rwanda's building industry. We help clients, engineers,
        architects and contractors plan, estimate and execute projects with realistic, local numbers instead of guesswork.
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center">
        <img
          src="/images/home/engineers-reviewing-plans.jpg"
          alt="Engineers reviewing building plans together"
          loading="lazy"
          className="aspect-[4/3] w-full rounded-sm object-cover"
        />
        <div>
          <h2 className="font-display text-3xl font-semibold leading-tight text-ink-900 md:text-4xl">
            Why we built it
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
            Construction in Rwanda too often runs on rough estimates, scattered contacts, and plans that live in someone's
            notebook.
          </p>
          <p className="mt-4 max-w-xl leading-relaxed text-slate-600">
            CivilBridge brings cost estimation, building plans, a verified property marketplace and a directory of
            professionals into one platform, so every project has a clearer path from idea to completion.
          </p>
        </div>
      </section>

      <section className="bg-concrete-100">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <h2 className="font-display text-3xl font-semibold text-ink-900 md:text-4xl">What we stand for</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {values.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="rounded-sm border-t-4 border-accent-500 bg-white p-8">
                  <span className="flex h-11 w-11 items-center justify-center rounded-md bg-ink-900 text-accent-500">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 font-display text-xl font-bold text-ink-900">{v.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{v.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand title="Have a project in mind?" body="Tell us what you are building and we will point you to the right tools and people." to="/contact" label="Talk to our team" />
    </>
  );
}
