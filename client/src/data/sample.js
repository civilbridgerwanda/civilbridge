// SAMPLE CONTENT so the home page looks complete before real data exists.
// Every name and quote below is made up. It is only shown while the database
// has nothing real to show (no verified experts / no written reviews), and it
// disappears on its own as real records arrive. To switch sample content off
// completely, set USE_SAMPLES to false.
export const USE_SAMPLES = true;

export const sampleExperts = [
  { id: "sample-1", full_name: "Jean Claude Habimana", specialty: "Structural engineer", rating: 4.9, review_count: 18 },
  { id: "sample-2", full_name: "Aline Uwase", specialty: "Architect", rating: 4.8, review_count: 24 },
  { id: "sample-3", full_name: "Patrick Nshuti", specialty: "General contractor", rating: 4.7, review_count: 12 },
  { id: "sample-4", full_name: "Grace Mukamana", specialty: "Quantity surveyor", rating: 4.9, review_count: 9 },
];

export const sampleTestimonials = [
  { id: "s1", rating: 5, comment: "I uploaded my plan on Monday and had a clear cost breakdown, checked by an engineer, before the week was out. No more guessing the budget.", reviewer: "Eric N.", expert: "Jean Claude H.", specialty: "Structural engineer" },
  { id: "s2", rating: 5, comment: "The architect I found here explained every choice and stayed within the scope we agreed. Easy to message and quick to reply.", reviewer: "Diane M.", expert: "Aline U.", specialty: "Architect" },
  { id: "s3", rating: 4, comment: "Seeing the layout of a ready-made plan before paying made the decision simple. The estimate was close to what my contractor quoted.", reviewer: "Olivier K.", expert: "Patrick N.", specialty: "General contractor" },
];

export const sampleTeam = [
  { name: "Samuel Niyonzima", role: "Founder and CEO" },
  { name: "Claudine Ingabire", role: "Head of Engineering" },
  { name: "David Mugisha", role: "Lead Architect" },
  { name: "Sandrine Uwimana", role: "Customer Success" },
];

// Shown only while the database has no real counts yet (see Stats.jsx).
export const sampleStats = [
  { label: "Verified experts", value: 120, suffix: "+" },
  { label: "Projects estimated", value: 850, suffix: "+" },
  { label: "Properties listed", value: 340, suffix: "+" },
  { label: "Ready-made plans", value: 60, suffix: "+" },
];

// Made-up organisations, drawn as plain text wordmarks. Replace with real
// partners (name + optional logo path) in data/partners.js.
export const samplePartners = [
  { name: "Kivu Build Supply" },
  { name: "Akagera Cement" },
  { name: "Umutara Steel" },
  { name: "Nyabarongo Surveyors" },
  { name: "Virunga Timber" },
  { name: "Imena Architects" },
];
