import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Calculator, FileText, MapPin, Users, Home as HomeIcon, HardHat, Building } from "lucide-react";
import { trackEvent } from "../lib/analytics";
import Seo from "../components/Seo";
import Testimonials from "../components/Testimonials";
import Team from "../components/Team";
import Stats from "../components/Stats";
import Partners from "../components/Partners";
import NewsSection from "../components/NewsSection";
import Skyline from "../components/Skyline";
import FeaturedPropertiesCarousel from "../components/FeaturedPropertiesCarousel";
import Faq from "../components/Faq";
import FeaturedExperts from "../components/FeaturedExperts";
import ProjectJourney from "../components/ProjectJourney";
import { SectionSkeleton } from "../components/Skeleton";
import SectionHead from "../components/SectionHead";
import ScrollStory from "../components/ScrollStory";
import CtaBand from "../components/CtaBand";
import { estimateFaqs } from "../data/faqs";
import { rwf, usePricing } from "../lib/usePricing";

// The Estimator's three steps, in the order they actually happen. Plain,
// honest wording: tools prepare the numbers, a named professional signs them off.
const steps = [
  {
    title: "Share your plan",
    body: "Upload the plan you already have (PDF, AutoCAD, ArchiCAD or IFC) and tell us where in Rwanda you're building.",
  },
  {
    title: "We prepare your costs",
    body: "We list the materials and quantities you'll need, the Bill of Quantities, and price them for your area.",
  },
  {
    title: "A professional checks it",
    body: "A qualified engineer or architect reviews and signs off the figures before you see them. We tell you the moment it's ready.",
  },
];

const explore = [
  {
    title: "Marketplace",
    body: "Houses, commercial properties and land plots. Filter by district and sector.",
    to: "/marketplace",
    img: "/images/home/modern-residential.jpg",
  },
  {
    title: "Experts",
    body: "Verified engineers, architects and contractors, with reviews from real clients.",
    to: "/experts",
    img: "/images/home/engineers-reviewing-plans.jpg",
  },
  {
    title: "Building plans",
    body: "Ready-made designs. See the layout up front; the full drawing pack unlocks when you buy.",
    to: "/plans",
    img: "/images/home/architectural-blueprint.jpg",
  },
  {
    title: "AI Studio",
    body: "Ask a question and get an instant answer, or hand bigger jobs to our estimating engine.",
    to: "/ai-studio",
    img: "/images/home/construction-tablet-tech.jpg",
  },
];

const audiences = [
  {
    icon: HomeIcon,
    title: "Building a home",
    body: "Price your plan, pick a ready-made design, and find a professional you can trust.",
    to: "/get-started",
    cta: "Create a free account",
  },
  {
    icon: HardHat,
    title: "Engineers and architects",
    body: "Get verified, show your recent work, and receive estimates and enquiries from real clients.",
    to: "/join-as-expert",
    cta: "Join as an expert",
  },
  {
    icon: Building,
    title: "Property owners",
    body: "List land or buildings and reach buyers across Rwanda, with a dashboard to manage enquiries.",
    to: "/list-property",
    cta: "List a property",
  },
];

const quick = [
  { icon: Calculator, title: "Cost estimate", body: "Checked by an engineer", to: "/estimator" },
  { icon: FileText, title: "Building plans", body: "Ready-made designs", to: "/plans" },
  { icon: MapPin, title: "Land and property", body: "Listings across Rwanda", to: "/marketplace" },
  { icon: Users, title: "Verified experts", body: "Hire with confidence", to: "/experts" },
];

const ease = [0.22, 0.61, 0.36, 1];

// A hand-drawn-style wireframe of a building, used behind the "Dream House" slide.
function BuildingSketch({ className = "" }) {
  return (
    <svg viewBox="0 0 520 420" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M60 400 V120 L300 60 V340 L60 400Z" />
      <path d="M300 60 L470 100 V300 L300 340" />
      {[160, 200, 240, 280, 320, 360].map((y, i) => (
        <path key={y} d={`M60 ${y} L300 ${y - 55 + i * 0}`} opacity=".55" />
      ))}
      {[110, 160, 210, 260].map((x) => (
        <path key={x} d={`M${x} ${390 - (x - 60) * 0.25} V${135 - (x - 60) * 0.25}`} opacity=".55" />
      ))}
      {[340, 380, 420].map((x) => (
        <path key={x} d={`M${x} ${320 - (x - 300) * 0.23} V${80 + (x - 300) * 0.23}`} opacity=".55" />
      ))}
      <path d="M20 400 H500" />
      <path d="M90 400 V365 M140 400 V365 M190 400 V365" opacity=".4" />
    </svg>
  );
}

// FreeBuild-style split slide: grey panel, text on the left, photo flush right.
function SlideSplit({ img, title, body, primary, secondary, priority, reduce }) {
  const rise = (i) =>
    reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.1 + i * 0.12, ease } };
  return (
    <div className="absolute inset-0 bg-concrete-100">
      <img src={img} alt="" fetchpriority={priority ? "high" : undefined} className="absolute inset-y-0 right-0 h-full w-full object-cover md:w-[52%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-concrete-100 via-concrete-100/90 to-concrete-100/30 md:from-concrete-100 md:via-concrete-100 md:via-[48%] md:to-transparent md:to-[48%]" />
      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-6 pb-24">
        <motion.h1 {...rise(0)} className="max-w-xl font-display text-[clamp(2rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.02em] text-ink-900">
          {title}
        </motion.h1>
        <motion.p {...rise(1)} className="mt-6 max-w-md text-lg leading-relaxed text-slate-600">{body}</motion.p>
        <motion.div {...rise(2)} className="mt-9 flex flex-wrap gap-3">
          <Link to={primary.to} onClick={() => trackEvent("cta_click", { cta: primary.track || "hero_primary" })} className="inline-flex items-center gap-2 rounded-sm bg-ink-900 px-8 py-4 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700">
            {primary.label} <ArrowRight className="h-4 w-4" />
          </Link>
          {secondary && (
            <Link to={secondary.to} className="inline-flex items-center rounded-sm border-2 border-ink-900 px-8 py-4 font-bold text-ink-900 transition-colors duration-200 hover:bg-ink-900 hover:text-white">
              {secondary.label}
            </Link>
          )}
        </motion.div>
      </div>
    </div>
  );
}

// Light "Dream House" slide: a person on the left, headline on the right, a
// building sketch behind. Drop a transparent PNG of a person at
// /public/images/home/hero-person.png to use a cut-out; until then the site
// photo below is used instead.
function SlideDreamHouse() {
  const [cutout, setCutout] = useState(true);
  return (
    <div className="absolute inset-0 bg-concrete-50">
      <BuildingSketch className="absolute right-[1%] top-1/2 hidden h-[84%] -translate-y-1/2 text-slate-300/50 md:block" />
      {cutout ? (
        <img loading="lazy" decoding="async"
          src="/images/home/hero-person.png"
          alt=""
          onError={() => setCutout(false)}
          className="absolute bottom-0 left-[6%] h-[92%] w-auto object-contain"
        />
      ) : (
        <img loading="lazy" decoding="async"
          src="/images/home/construction-tablet-tech.jpg"
          alt=""
          className="absolute left-0 top-0 h-[44%] w-full object-cover md:inset-y-0 md:h-full md:w-[46%]"
          style={{ maskImage: "linear-gradient(to right, black 55%, transparent)", WebkitMaskImage: "linear-gradient(to right, black 55%, transparent)" }}
        />
      )}
      
      <div className="relative mx-auto flex h-full max-w-7xl items-end justify-center px-6 pb-28 md:items-center md:justify-end md:pb-24">
        <div className="max-w-md text-center md:text-right">
          <p className="text-sm font-bold text-ink-700">We make</p>
          <h2 className="font-display text-[clamp(2.25rem,5vw,4rem)] font-bold leading-none tracking-[-0.02em] text-brand-500">Dream House</h2>
          <p className="mt-5 leading-relaxed text-slate-700">
            Start from a ready-made plan, see the layout before you pay, and unlock the full drawing pack when you are ready to build.
          </p>
          <Link to="/plans" className="mt-7 inline-flex items-center gap-2 rounded-md bg-accent-500 px-7 py-3.5 font-bold text-ink-900 transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-accent-400">
            Browse plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

const planCta = { starter: "/get-started", professional: "/get-started", business: "/contact" };

// Three plans, straight from the server's pricing config (same numbers as /pricing).
function PricingPreview() {
  const catalog = usePricing();
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), 8000);
    return () => clearTimeout(t);
  }, []);
  if (!catalog) return gaveUp ? null : <SectionSkeleton cards={3} />;
  if (!catalog.tiers?.length) return null;
  return (
    <section className="relative overflow-hidden bg-white">
      <Skyline variant={1} className="text-slate-300/45" />
      <div className="relative mx-auto max-w-6xl px-6 py-24">
        <SectionHead eyebrow="Plans" title="Pricing plans">Start free, upgrade when you need more.</SectionHead>
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {catalog.tiers.map((plan) => (
            <div key={plan.key} className={`flex flex-col rounded-sm border bg-white p-8 ${plan.highlighted ? "border-slate-200 border-t-4 border-t-accent-500" : "border-slate-200"}`}>
              <h3 className="font-display text-xl font-medium text-ink-900">{plan.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>
              <p className="mt-5 font-display text-4xl font-bold text-ink-900">
                {plan.monthly === null ? "Custom" : plan.monthly === 0 ? "Free" : rwf(plan.monthly)}
                {plan.monthly > 0 && <span className="text-base font-normal text-slate-500"> /month</span>}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-600">
                {(plan.features || []).slice(0, 5).map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" /> {f}
                  </li>
                ))}
              </ul>
              <Link to={planCta[plan.key] || "/pricing"} className="mt-8 rounded-sm bg-ink-900 px-6 py-3 text-center font-bold text-white transition-colors hover:bg-ink-700">
                Choose plan
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm"><Link to="/pricing" className="font-bold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">Compare all plan details</Link></p>
      </div>
    </section>
  );
}

export default function Home() {
  const reduce = useReducedMotion();
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setSlide((i) => (i + 1) % 3), 6500);
    return () => clearInterval(t);
  }, [reduce]);
  // One orchestrated moment: the hero lines rise in sequence, then the
  // dimension line draws. Everything below the fold is static.
  const rise = (i) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 36 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.1 + i * 0.12, ease } };

  return (
    <>
      <Seo
        title="Home"
        description="CivilBridge is the construction intelligence platform that helps you plan, estimate, and execute building projects in Rwanda with confidence."
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: estimateFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: typeof f.a === "string" ? f.a : "" } })),
        }}
      />

      {/* Hero: three light slides, with the quick links overlapping the bottom edge. */}
      <section className="relative bg-white">
        <div className="relative h-[min(78vh,680px)] min-h-[560px] overflow-hidden bg-concrete-50">
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={slide}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="absolute inset-0"
            >
              {slide === 0 && (
                <SlideSplit
                  reduce={reduce}
                  priority
                  img="/images/home/estate-development.jpg"
                  title="We build your best, the smart way."
                  body="Get a cost estimate checked by a licensed professional, choose a ready-made plan, find land and hire verified experts, all in one place."
                  primary={{ to: "/estimator", label: "Get a cost estimate", track: "get_estimate_hero" }}
                  secondary={{ to: "/marketplace", label: "Browse properties" }}
                />
              )}
              {slide === 1 && <SlideDreamHouse />}
              {slide === 2 && (
                <SlideSplit
                  reduce={reduce}
                  img="/images/home/prime-land-plots.jpg"
                  title="Know the cost before you break ground."
                  body="Upload your plan and get a Bill of Quantities priced for your district, checked by an engineer or architect."
                  primary={{ to: "/estimator", label: "Start an estimate" }}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <div className="absolute bottom-24 left-1/2 z-10 flex -translate-x-1/2 gap-2 md:bottom-28" role="tablist" aria-label="Hero slides">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === slide}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setSlide(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === slide ? "w-10 bg-accent-500" : "w-5 bg-ink-900/25 hover:bg-ink-900/50"}`}
              />
            ))}
          </div>
        </div>

        {/* Quick links overlapping the hero's bottom edge */}
        <div className="relative z-10 mx-auto -mt-16 max-w-7xl px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quick.map((q) => (
              <Link key={q.title} to={q.to} className="group flex items-start gap-4 rounded-sm border border-slate-200 bg-white p-6 shadow-sm transition-[box-shadow,border-color] duration-200 hover:border-accent-500 hover:shadow-lg">
                <q.icon className="mt-0.5 h-9 w-9 shrink-0 text-accent-500" strokeWidth={1.4} />
                <span>
                  <span className="block font-display text-lg font-medium leading-tight text-ink-900">{q.title}</span>
                  <span className="mt-1 block text-sm text-slate-500">{q.body}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* What we do */}
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-28">
        <SectionHead eyebrow="Our services" title="What we do">
          Find land, hire verified professionals, and start from a proven design.
        </SectionHead>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {explore.map((item) => (
            <Link key={item.title} to={item.to} className="group block">
              <div className="overflow-hidden rounded-sm">
                <img src={item.img} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none" />
              </div>
              <h3 className="mt-5 text-center font-display text-xl font-medium text-ink-900 group-hover:text-accent-600">{item.title}</h3>
              <p className="mx-auto mt-2 max-w-[17rem] text-center text-sm leading-relaxed text-slate-500">{item.body}</p>
            </Link>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <Link to="/services" className="rounded-sm bg-ink-900 px-8 py-3.5 font-bold text-white transition-colors hover:bg-ink-700">All services</Link>
          <Link to="/contact" className="rounded-sm border-2 border-ink-900 px-8 py-3.5 font-bold text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">Contact us now</Link>
        </div>
      </section>

      {/* Who it is for */}
      <section className="relative overflow-hidden bg-concrete-100">
        <Skyline variant={2} className="text-slate-300/45" />
        <div className="relative mx-auto max-w-7xl px-6 py-20">
          <SectionHead eyebrow="Who it is for" title="Made for everyone who builds" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {audiences.map((a) => (
              <Link key={a.title} to={a.to} className="group flex flex-col rounded-sm border border-slate-200 bg-white p-8 transition-shadow hover:shadow-lg">
                <a.icon className="h-10 w-10 text-accent-500" strokeWidth={1.4} />
                <h3 className="mt-6 font-display text-2xl font-medium text-ink-900">{a.title}</h3>
                <p className="mt-2 flex-1 leading-relaxed text-slate-600">{a.body}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-bold text-ink-900">
                  {a.cta}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ScrollStory />

      <FeaturedExperts />

      {/* How the estimator works - a true sequence, so it is numbered. */}
      <section className="bg-concrete-100">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 py-24 lg:grid-cols-2 lg:items-center">
          <img
            src="/images/home/construction-tablet-tech.jpg"
            alt="An engineer checking figures on a tablet at a building site"
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-sm object-cover"
          />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">Estimator</p>
            <h2 className="mt-2 font-display text-4xl font-medium leading-tight text-ink-900 md:text-4xl">Smart cost estimation</h2>
            <p className="mt-4 max-w-xl text-slate-600">
              Share your building plan and get a clear cost breakdown, prepared with smart tools and checked by a professional before it reaches you.
            </p>
            <ol className="mt-8 border-l-2 border-slate-200">
              {steps.map((step, i) => (
                <li key={step.title} className="relative pb-7 pl-8 last:pb-0">
                  <span className="absolute -left-[17px] top-0 flex h-8 w-8 items-center justify-center rounded-full bg-accent-500 font-display text-sm font-bold text-ink-900">{i + 1}</span>
                  <p className="font-display text-xl font-medium text-ink-900">{step.title}</p>
                  <p className="mt-1 max-w-md text-slate-600">{step.body}</p>
                </li>
              ))}
            </ol>
            <Link
              to="/estimator"
              onClick={() => trackEvent("cta_click", { cta: "try_estimator" })}
              className="mt-9 inline-flex items-center gap-2 rounded-sm bg-ink-900 px-7 py-3.5 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700"
            >
              Try the Estimator <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Real listings only - hides itself until there are some. */}
      <FeaturedPropertiesCarousel />

      <ProjectJourney />

      <PricingPreview />

      <Stats />
      <Partners />
      <Testimonials />
      <Team />
      <NewsSection />

      {/* Questions: house photo left, pill accordion right */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <img src="/images/home/modern-residential.jpg" alt="A modern house in Rwanda" loading="lazy" decoding="async" className="aspect-[5/4] w-full rounded-sm object-cover" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">FAQ</p>
            <h2 className="mt-2 mb-8 font-display text-4xl font-medium leading-tight text-ink-900 md:text-4xl">Questions, answered</h2>
            <Faq items={estimateFaqs} />
            <p className="mt-6 text-sm text-slate-600">
              Can't find yours? <Link to="/contact" className="font-bold text-ink-900 underline decoration-accent-500 decoration-2 underline-offset-4">Ask our team</Link>.
            </p>
          </div>
        </div>
      </section>

      <CtaBand
        title="Ready to start your project?"
        body="Create a free account and upload your plan to get your first estimate."
        to="/get-started"
        label="Create a free account"
      />
    </>
  );
}
