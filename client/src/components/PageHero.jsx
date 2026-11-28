import Skyline from "./Skyline";

// Top-of-page band for every inner page: pale grey, a faint skyline drawing,
// a small label and a centred navy title.
export default function PageHero({ title, eyebrow, children, actions, variant = 0 }) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-concrete-100">
      <Skyline variant={variant} className="text-slate-300/60" />
      <div className="relative mx-auto max-w-4xl px-6 py-16 text-center md:py-24">
        {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">{eyebrow}</p>}
        <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-ink-900 md:text-4xl">{title}</h1>
        {children && <div className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">{children}</div>}
        {actions && <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div>}
      </div>
    </section>
  );
}
