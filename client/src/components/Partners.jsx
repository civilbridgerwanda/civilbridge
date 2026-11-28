import { partners as realPartners } from "../data/partners";
import { USE_SAMPLES, samplePartners } from "../data/sample";
import SectionHead from "./SectionHead";

export default function Partners() {
  const list = realPartners.length ? realPartners : USE_SAMPLES ? samplePartners : [];
  if (!list.length) return null;
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <SectionHead eyebrow="Partners" title="Our partners" />
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {list.map((p) => {
            const inner = p.logo ? (
              <img src={p.logo} alt={p.name} loading="lazy" className="max-h-10 w-auto object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
            ) : (
              <span className="font-display text-base font-medium text-slate-500">{p.name}</span>
            );
            return (
              <li key={p.name} className="flex h-20 items-center justify-center rounded-sm border border-slate-200 px-3 text-center">
                {p.href ? <a href={p.href} target="_blank" rel="noopener noreferrer">{inner}</a> : inner}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
