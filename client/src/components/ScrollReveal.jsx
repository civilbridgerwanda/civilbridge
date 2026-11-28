import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Site-wide scroll motion with a mix of effects. Each <section> in <main> that
// starts below the fold animates in the first time it is scrolled to. The
// effect rotates from section to section:
//   plain sections:  rise, slide in from the left, slide in from the right,
//                    zoom in, drop down
//   sections with a grid or list: the section fades while its cards come in
//                    one after another (rising, zooming, or from alternating sides)
// Everything is added by script and cleaned up afterwards, so with JS off or
// "reduce motion" on nothing is ever hidden. Opt out with data-no-reveal.
const SECTION_FX = ["up", "left", "zoom", "right", "down"];
const CHILD_FX = ["rise", "zoom", "sides"];

export default function ScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const main = document.querySelector("main");
    if (!main) return undefined;

    const seen = new WeakSet();
    let sectionCount = 0;
    const timers = [];

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target;
          io.unobserve(el);
          el.classList.add("reveal-in");
          const kids = [...el.querySelectorAll(":scope [data-rc]")];
          kids.forEach((k) => k.classList.add("reveal-in"));
          // Remove the helper classes once finished so hover effects and
          // transitions on the real elements work normally afterwards.
          timers.push(
            setTimeout(() => {
              [el, ...kids].forEach((n) => {
                n.classList.remove("reveal", "reveal-in", "reveal-child");
                n.removeAttribute("data-rv");
                n.removeAttribute("data-rc");
                n.style.removeProperty("--i");
              });
            }, 1600 + kids.length * 90)
          );
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );

    const scan = () => {
      main.querySelectorAll("section:not([data-no-reveal])").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // Already on screen (hero, page title band): leave it alone.
        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;

        const group = el.querySelector(".grid, ol, ul");
        const items = group ? [...group.children].slice(0, 8) : [];
        const idx = sectionCount++;

        if (items.length >= 2) {
          const fx = CHILD_FX[idx % CHILD_FX.length];
          el.classList.add("reveal");
          el.setAttribute("data-rv", "fade");
          items.forEach((k, i) => {
            k.classList.add("reveal-child");
            k.setAttribute("data-rc", fx === "sides" ? (i % 2 ? "right" : "left") : fx);
            k.style.setProperty("--i", String(i));
          });
        } else {
          el.classList.add("reveal");
          el.setAttribute("data-rv", SECTION_FX[idx % SECTION_FX.length]);
        }
        io.observe(el);
      });
    };

    scan();
    const mo = new MutationObserver(scan);
    mo.observe(main, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [pathname]);

  return null;
}
