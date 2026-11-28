import { useRef } from "react";
import { Link } from "react-router-dom";
import { useScroll, useTransform, motion } from "framer-motion";
import { ArrowRight, Calculator, FileText, MapPinned } from "lucide-react";

// A full-bleed photo that stays put while the content slides up over it, one
// panel after another, then lets go and the page carries on. Pure CSS
// (position: sticky), so it needs no scroll listeners and works with any
// scroll method. The words are real product facts, not invented claims.
const panels = [
  {
    icon: Calculator,
    title: "Know your costs before you break ground",
    body: "Upload your plan and get a Bill of Quantities priced for your district. A qualified engineer or architect checks the figures before you see them.",
    to: "/estimator",
    cta: "Get a cost estimate",
  },
  {
    icon: FileText,
    title: "Start from a proven plan",
    body: "Browse ready-made designs and see the layout before you pay. The full drawing pack unlocks when you buy.",
    to: "/plans",
    cta: "Browse plans",
  },
  {
    icon: MapPinned,
    title: "Find the land and the right people",
    body: "Search properties across Rwanda and hire verified engineers, architects and contractors, with reviews from real clients.",
    to: "/marketplace",
    cta: "Explore the marketplace",
  },
];

export default function ScrollStory() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const n = panels.length; // slides = intro + panels; the track moves up by n slides
  const y = useTransform(scrollYProgress, [0, 1], ["0%", `-${(n / (n + 1)) * 100}%`]);

  return (
    <section ref={ref} data-no-reveal className="relative" style={{ height: `${(n + 1) * 78}vh` }} aria-label="Why CivilBridge">
      <div className="sticky top-0 h-[78vh] overflow-hidden bg-ink-950">
        <img src="/images/home/hero-construction.jpg" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-ink-950/60" />

        <motion.div style={{ y }} className="relative will-change-transform">
          <div className="mx-auto flex h-[78vh] max-w-7xl items-center px-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/70">Why CivilBridge</p>
              <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3.25rem)] font-bold leading-[1.1] tracking-tight text-white">
                From the first idea to the first brick, in one place.
              </h2>
              <p className="mt-5 text-lg text-white/80">Keep scrolling.</p>
            </div>
          </div>

          {panels.map((p, i) => (
            <div key={p.title} className={`mx-auto flex h-[78vh] max-w-7xl items-center px-6 ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-lg ${i % 2 === 0 ? "text-left" : "text-right"}`}>
                <span className={`flex h-16 w-16 items-center justify-center rounded-full border-2 border-accent-500 text-accent-500 ${i % 2 === 0 ? "" : "ml-auto"}`}>
                  <p.icon className="h-8 w-8" strokeWidth={1.5} />
                </span>
                <h3 className="mt-6 font-display text-3xl font-bold leading-tight text-white md:text-4xl">{p.title}</h3>
                <p className="mt-4 text-lg leading-relaxed text-white/85">{p.body}</p>
                <Link to={p.to} className="mt-8 inline-flex items-center gap-2 rounded-sm bg-accent-500 px-7 py-3.5 font-bold text-ink-900 transition-colors hover:bg-accent-400">
                  {p.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
