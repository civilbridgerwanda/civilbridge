// The dashboard shell and every role's own dashboard use ONE palette - the
// brand navy and safety amber - so the product reads as a single, consistent
// system. Roles differ by their navigation and content, not by colour.
//
// Classes are written out in full (never built from a template string) so
// Tailwind's class scanner picks them all up at build time.
const BRAND = {
  activeNav: "bg-white/10 text-white",
  badge: "bg-accent-500 text-ink-900",
  avatar: "bg-ink-900",
  button: "bg-brand-500 hover:bg-brand-600",
  text: "text-ink-700",
  hoverText: "hover:text-ink-700",
  iconChip: "bg-concrete-100 text-ink-900",
  ring: "focus:ring-concrete-200",
  border: "border-slate-200",
};

const THEMES = {
  client: BRAND,
  expert: BRAND,
  property_owner: BRAND,
  admin: BRAND,
};

export function getRoleTheme(role) {
  return THEMES[role] || BRAND;
}
