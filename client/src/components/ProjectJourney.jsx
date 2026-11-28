import SectionHead from "./SectionHead";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Search, Calculator, UserCheck, HardHat } from "lucide-react";

const steps = [
  { icon: Search, title: "Choose your starting point", body: "Pick a ready-made plan, find a plot, or bring a plan you already have." },
  { icon: Calculator, title: "Get your costs checked", body: "Upload the plan. We prepare the Bill of Quantities and a professional signs it off." },
  { icon: UserCheck, title: "Hire a verified expert", body: "Message engineers, architects and contractors and compare their reviews." },
  { icon: HardHat, title: "Break ground with confidence", body: "Start building with real numbers, the right drawings and the right people." },
];

const ease = [0.22, 0.61, 0.36, 1];
const STRIDE = 1.5; // seconds between one step starting and the next

// A curved, dashed connector from one circle to the next. The circles
// alternate 96px up and down, so the line swoops down (down) or up. It is
// "drawn" left to right by revealing it, after the step before it has shown.
function Connector({ down, show, delay, reduce }) {
  return (
    <motion.div
      className={`pointer-events-none absolute left-[calc(50%+64px)] hidden h-24 w-[calc(100%+1.5rem-128px)] text-ink-900/60 lg:block ${down ? "top-12" : "-top-12"}`}
      aria-hidden="true"
      initial={reduce ? false : { clipPath: "inset(-10% 100% -10% 0)" }}
      animate={show ? { clipPath: "inset(-10% 0% -10% 0)" } : undefined}
      transition={{ duration: 0.7, delay, ease: "easeInOut" }}
    >
      <svg viewBox="0 0 200 96" preserveAspectRatio="none" className="h-full w-full overflow-visible" fill="none">
        <path
          d={down ? "M0 0 C 70 -8, 150 40, 200 96" : "M0 96 C 70 104, 150 56, 200 0"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="5 5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </motion.div>
  );
}

export default function ProjectJourney() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const show = inView || reduce;

  // Each step plays in order: circle pops in, then title, then text, then the
  // line draws across to the next circle, which starts the next step.
  const pop = (d) => ({
    initial: reduce ? false : { opacity: 0, scale: 0.5 },
    animate: show ? { opacity: 1, scale: 1 } : undefined,
    transition: { duration: 0.55, delay: d, ease },
  });
  const rise = (d) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: show ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.5, delay: d, ease },
  });

  return (
    <section data-no-reveal className="bg-concrete-100">
      <div className="mx-auto max-w-7xl px-6 py-24" ref={ref}>
        <SectionHead eyebrow="How it works" title="Have an upcoming project?">
          Here is the road from first idea to the first brick.
        </SectionHead>

        <ol className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((s, i) => {
            const t = i * STRIDE;
            return (
              <li key={s.title} className={`relative flex flex-col items-center text-center ${i % 2 ? "lg:mt-24" : ""}`}>
                <motion.span
                  {...pop(t)}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-accent-500 shadow-[0_0_0_10px_rgba(255,176,0,0.18)]"
                >
                  <s.icon className="h-9 w-9 text-ink-900" strokeWidth={1.6} />
                </motion.span>
                <motion.h3 {...rise(t + 0.3)} className="mt-6 font-display text-lg font-medium text-ink-900">{s.title}</motion.h3>
                <motion.p {...rise(t + 0.5)} className="mt-2 max-w-[16rem] text-sm leading-relaxed text-slate-600">{s.body}</motion.p>
                {i < steps.length - 1 && <Connector down={i % 2 === 0} show={show} delay={t + 0.8} reduce={reduce} />}
              </li>
            );
          })}
        </ol>

        <motion.div {...rise(steps.length * STRIDE - 0.4)} className="mt-16 text-center">
          <Link to="/estimator" className="inline-flex items-center rounded-sm bg-ink-900 px-8 py-3.5 font-bold text-white transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink-700">
            Start your project
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
