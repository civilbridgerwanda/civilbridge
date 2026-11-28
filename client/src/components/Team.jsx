import { Facebook, Linkedin } from "lucide-react";
import { team as realTeam } from "../data/team";
import { USE_SAMPLES, sampleTeam } from "../data/sample";
import Avatar from "./Avatar";
import SectionHead from "./SectionHead";

function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// "Our team": reads src/data/team.js and hides itself while that list is empty.
export default function Team() {
  const team = realTeam.length ? realTeam : USE_SAMPLES ? sampleTeam : [];
  if (!team.length) return null;
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <SectionHead eyebrow="The people behind it" title="Our team" />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {team.map((m) => (
            <div key={m.name} className="overflow-hidden rounded-sm border border-slate-200 bg-white text-center">
              {m.photo ? (
                <img src={m.photo} alt={m.name} loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-concrete-100">
                  <Avatar name={m.name} className="h-28 w-28 ring-4 ring-white shadow-sm" textClassName="text-4xl" />
                </div>
              )}
              <div className="p-5">
                <p className="font-display text-lg font-medium text-ink-900">{m.name}</p>
                <p className="text-sm text-slate-500">{m.role}</p>
                <div className="mt-3 flex justify-center gap-3 text-ink-900">
                  {m.links?.linkedin && <a href={m.links.linkedin} aria-label={`${m.name} on LinkedIn`} className="hover:text-accent-600"><Linkedin className="h-4 w-4" /></a>}
                  {m.links?.x && <a href={m.links.x} aria-label={`${m.name} on X`} className="hover:text-accent-600"><XIcon className="h-4 w-4" /></a>}
                  {m.links?.facebook && <a href={m.links.facebook} aria-label={`${m.name} on Facebook`} className="hover:text-accent-600"><Facebook className="h-4 w-4" /></a>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
