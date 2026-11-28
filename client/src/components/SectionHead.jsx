// Small label, then a navy title: the heading pattern used for every section.
export default function SectionHead({ eyebrow, title, align = "center", children, className = "" }) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">{eyebrow}</p>}
      <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink-900 md:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-base leading-relaxed text-slate-600">{children}</p>}
    </div>
  );
}
