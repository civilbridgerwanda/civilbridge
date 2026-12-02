// News & guides. Written by the CivilBridge team as general guidance (no
// statistics or claims about individuals). Add a new object at the top to
// publish another article; `slug` becomes the page address /news/<slug>.
export const news = [
  {
    slug: "how-to-read-a-bill-of-quantities",
    title: "How to read a Bill of Quantities before you build",
    date: "2026-11-18",
    category: "Costs",
    image: "/images/home/architectural-blueprint.jpg",
    excerpt: "A Bill of Quantities lists every material and quantity your building needs. Here is how to read one and what to ask before you pay.",
    body: [
      "A Bill of Quantities (BoQ) is a list of the materials, labour and work items needed to build your plan, with a quantity and a price for each line. It is the document that turns a drawing into a budget.",
      "Start with the totals by section: foundations, walls, roof, finishes, doors and windows, plumbing and electrical. If one section looks much larger or smaller than you expected, ask why before moving on.",
      "Check that every line has a unit (m², m³, kg, number) and that the quantity makes sense against the plan. A wall measured in square metres should roughly match the length and height on the drawing.",
      "Ask which prices are used and for which area. Material and transport costs differ between districts, so a BoQ priced for your location is more useful than a national average.",
      "Finally, make sure a qualified engineer or architect has reviewed the figures. On CivilBridge every estimate is checked by a professional before you see it.",
    ],
  },
  {
    slug: "what-to-check-before-buying-land",
    title: "Five things to check before you buy a plot of land",
    date: "2026-11-12",
    category: "Land",
    image: "/images/home/prime-land-plots.jpg",
    excerpt: "Before you pay a deposit, confirm who owns the plot, what you are allowed to build, and how you will reach it.",
    body: [
      "Buying land is usually the biggest single payment in a building project, so it is worth slowing down. These checks apply to most plots.",
      "1. Ownership. Ask to see the land title and confirm the seller is the registered owner. Check the title with the relevant land authority rather than relying on copies.",
      "2. Permitted use. Confirm the plot's zoning and what you may build on it. A residential plot may not allow commercial use, and the reverse.",
      "3. Access and services. Check road access, and how far water and electricity connections are. Bringing services to a remote plot can cost as much as the building itself.",
      "4. The ground. Slope, drainage and soil affect the foundation design. An engineer's visit before you buy can save a large redesign later.",
      "5. Outstanding claims. Ask whether there are loans, disputes or unpaid fees attached to the plot, and get the answer in writing.",
    ],
  },
  {
    slug: "choosing-an-engineer-or-architect",
    title: "Choosing the right engineer or architect for your home",
    date: "2026-11-05",
    category: "Experts",
    image: "/images/home/engineers-reviewing-plans.jpg",
    excerpt: "Credentials, recent work and honest reviews: what to look at when you hire a professional.",
    body: [
      "The professional you hire shapes cost, safety and how smooth the build feels. A few simple checks help you choose well.",
      "Look for verification. A verified profile means the person's credentials have been checked, which is the minimum to expect.",
      "Look at recent work. Photos and descriptions of finished projects show what they actually build, and whether it matches your plan's size and style.",
      "Read reviews from real clients. Look for comments about communication, deadlines and how problems were handled, not only the star rating.",
      "Agree the scope in writing: what is included, what it costs, and when each stage is due. Clear scope prevents most disputes.",
    ],
  },
];

export function formatNewsDate(iso) {
  const d = new Date(iso);
  return { day: String(d.getDate()).padStart(2, "0"), month: d.toLocaleString("en", { month: "short" }), full: d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) };
}

// Rough reading time at 200 words a minute (never under one minute).
export function readMinutes(article) {
  const words = [article.excerpt, ...(article.body || [])].join(" ").trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
