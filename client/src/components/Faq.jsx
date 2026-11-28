import { useState } from "react";
import { Plus, Minus } from "lucide-react";

// Pill-shaped accordion rows. The open row fills with the accent colour.
export default function Faq({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? -1 : i)}
              aria-expanded={isOpen}
              className={`flex w-full items-center justify-between gap-4 rounded-full border px-6 py-3.5 text-left text-[15px] font-medium transition-colors ${
                isOpen ? "border-accent-500 bg-accent-500 text-ink-900" : "border-slate-200 bg-white text-ink-900 hover:border-slate-300"
              }`}
            >
              {item.q}
              {isOpen ? <Minus className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0 text-accent-600" />}
            </button>
            <div className={`grid transition-all duration-300 ease-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <p className="overflow-hidden px-6 pt-0 leading-relaxed text-slate-600">
                <span className="block pb-2 pt-4">{item.a}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
