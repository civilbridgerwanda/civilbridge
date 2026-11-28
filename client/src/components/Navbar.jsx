import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogOut, LayoutDashboard, Menu, X, Phone, Mail, MapPin, Facebook, Instagram, Linkedin, Search } from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "../lib/AuthContext";
import NotificationBell from "./NotificationBell";
import MessagesIconLink from "./MessagesIconLink";
import ScrollProgress from "./ScrollProgress";

const links = [
  { to: "/services", label: "Services" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/experts", label: "Experts" },
  { to: "/plans", label: "Plans" },
  { to: "/estimator", label: "Estimator" },
  { to: "/ai-studio", label: "AI Studio" },
  { to: "/pricing", label: "Pricing" },
];

// Property/Plan detail pages run an immersive full-viewport hero that needs
// every pixel of vertical space it can get - the contact strip is hidden
// and the bar tightened there (and nowhere else), by route.
const COMPACT_ROUTE = /^\/(marketplace|plans)\/[^/]+/;

function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const socials = [
  { Icon: Facebook, href: "https://www.facebook.com/profile.php?id=61592466209501", label: "Facebook" },
  { Icon: XIcon, href: "https://x.com/CivilBridgeRw", label: "X (Twitter)" },
  { Icon: Instagram, href: "https://www.instagram.com/civil.bridge", label: "Instagram" },
  { Icon: Linkedin, href: "https://www.linkedin.com/in/civil-bridge-417023438", label: "LinkedIn" },
];

const menuItem = "flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-concrete-100";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const compact = COMPACT_ROUTE.test(location.pathname);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock page scroll while the side panel is open; Escape closes it.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    setMobileOpen(false);
    navigate(q ? `/marketplace?search=${encodeURIComponent(q)}` : "/marketplace");
    setQuery("");
  }

  function handleLogout() {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate("/");
  }

  return (
    <header className="contents">
      {/* Contact strip */}
      {!compact && (
        <div className="hidden bg-white text-[13px] text-ink-900 lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between border-b border-slate-200 px-6 py-2.5">
            <div className="flex items-center gap-8">
              <a href="https://wa.me/25078995646" className="flex items-center gap-2 hover:text-accent-600">
                <Phone className="h-3.5 w-3.5 text-ink-900" /> +250 78995646
              </a>
              <a href="mailto:hello@civil-bridge.com" className="flex items-center gap-2 hover:text-accent-600">
                <Mail className="h-3.5 w-3.5 text-ink-900" /> hello@civil-bridge.com
              </a>
              <span className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-ink-900" /> Kigali, Rwanda
              </span>
            </div>
            <div className="flex items-center gap-4">
              {socials.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="text-ink-900 hover:text-accent-600">
                  <Icon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-50 bg-white shadow-[0_1px_0_0_rgba(10,20,38,0.08)]">
        <div className={`mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 transition-[padding] duration-200 ${compact ? "py-2" : "py-3.5"}`}>
          <Link to="/" aria-label="CivilBridge home"><Logo tone="dark" /></Link>

          <nav className="ml-auto hidden items-center gap-3 text-[15px] font-medium text-ink-900 lg:flex" aria-label="Main">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative px-4 py-2 transition-colors hover:text-accent-600 ${
                    isActive
                      ? "text-ink-900 after:absolute after:inset-x-3 after:-bottom-[15px] after:h-[3px] after:bg-accent-500"
                      : ""
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <MessagesIconLink />
                <NotificationBell />
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-expanded={menuOpen}
                    className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm font-semibold text-ink-900 hover:bg-concrete-100"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-900 text-xs text-accent-600">
                      {user.full_name?.[0]?.toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{user.full_name?.split(" ")[0]}</span>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                      <Link to="/dashboard" className={menuItem}>
                        <LayoutDashboard className="h-4 w-4" /> My Dashboard
                      </Link>
                      {(user.role === "expert" || user.role === "admin") && (
                        <Link to="/expert-dashboard" className={menuItem}>
                          <LayoutDashboard className="h-4 w-4" /> Expert Dashboard
                        </Link>
                      )}
                      {user.role === "property_owner" && (
                        <Link to="/my-properties" className={menuItem}>
                          <LayoutDashboard className="h-4 w-4" /> My Properties
                        </Link>
                      )}
                      {user.role === "admin" && (
                        <Link to="/admin" className={menuItem}>
                          <LayoutDashboard className="h-4 w-4" /> Admin Dashboard
                        </Link>
                      )}
                      <button type="button" onClick={handleLogout} className={menuItem}>
                        <LogOut className="h-4 w-4" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              null
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className={`ml-1 rounded-sm border border-slate-200 p-2 text-ink-900 hover:bg-concrete-100 ${user ? "lg:hidden" : ""}`}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>

        <ScrollProgress />
      </div>

      {/* Side panel: search, sign in, get started (and the nav links on small screens) */}
      <div className={`fixed inset-0 z-[60] ${mobileOpen ? "" : "pointer-events-none"}`} aria-hidden={!mobileOpen}>
        <div onClick={() => setMobileOpen(false)} className={`absolute inset-0 bg-ink-950/50 transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"}`} />
        <aside
          role="dialog"
          aria-label="Menu"
          className={`absolute right-0 top-0 flex h-full w-[min(22rem,88vw)] flex-col overflow-y-auto bg-white p-7 shadow-2xl transition-transform duration-300 ease-out ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex items-center justify-between">
            <Logo tone="dark" />
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-sm border border-slate-200 p-2 text-ink-900 hover:bg-concrete-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSearch} className="mt-8 flex" role="search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search properties"
              aria-label="Search properties"
              className="min-w-0 flex-1 rounded-l-sm border border-slate-300 px-4 py-3 text-sm text-ink-900 outline-none focus:border-ink-900"
            />
            <button type="submit" aria-label="Search" className="rounded-r-sm bg-accent-500 px-4 text-ink-900 hover:bg-accent-400">
              <Search className="h-5 w-5" />
            </button>
          </form>

          {!user ? (
            <div className="mt-6 grid gap-3">
              <Link to="/sign-in" className="rounded-sm border-2 border-ink-900 px-5 py-3 text-center font-bold text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">
                Sign In
              </Link>
              <Link to="/get-started" className="rounded-sm bg-accent-500 px-5 py-3 text-center font-bold text-ink-900 transition-colors hover:bg-accent-400">
                Get Started
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-3">
              <Link to="/dashboard" className="rounded-sm bg-ink-900 px-5 py-3 text-center font-bold text-white">My Dashboard</Link>
              <button type="button" onClick={handleLogout} className="rounded-sm border-2 border-ink-900 px-5 py-3 font-bold text-ink-900">Sign Out</button>
            </div>
          )}

          <nav className="mt-6 border-t border-slate-200 lg:hidden" aria-label="Mobile">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `block border-b border-slate-100 py-3 text-base font-medium ${isActive ? "text-accent-600" : "text-ink-900"}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-2 pt-8 text-sm text-slate-600">
            <a href="https://wa.me/25078995646" className="flex items-center gap-2 hover:text-accent-600"><Phone className="h-4 w-4" /> +250 78995646</a>
            <a href="mailto:hello@civil-bridge.com" className="flex items-center gap-2 hover:text-accent-600"><Mail className="h-4 w-4" /> hello@civil-bridge.com</a>
            <div className="flex gap-4 pt-3">
              {socials.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="text-ink-900 hover:text-accent-600"><Icon className="h-4 w-4" /></a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </header>
  );
}
