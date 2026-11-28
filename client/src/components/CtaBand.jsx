import { Link } from "react-router-dom";
import Skyline from "./Skyline";

// Closing call to action: navy band with a skyline drawing, centred text.
export default function CtaBand({ title, body, to, label }) {
  return (
    <section className="relative overflow-hidden bg-ink-900">
      <Skyline variant={5} className="text-white/15" />
      <div className="relative mx-auto max-w-3xl px-6 py-16 text-center md:py-20">
        <h2 className="font-display text-2xl font-medium leading-tight text-white md:text-3xl">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-slate-200">{body}</p>
        <Link
          to={to}
          className="mt-8 inline-flex items-center rounded-sm bg-accent-500 px-8 py-3.5 font-bold text-ink-900 transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-accent-400"
        >
          {label}
        </Link>
      </div>
    </section>
  );
}
