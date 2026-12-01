import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Search,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ChevronDown,
  UserCircle2,
  Settings as SettingsIcon,
  Globe,
  Sparkles,
} from "lucide-react";
import Logo, { LogoMark } from "./Logo";
import { useAuth } from "../lib/AuthContext";
import NotificationBell from "./NotificationBell";
import MessagesIconLink from "./MessagesIconLink";
import UserAvatar from "./dash/UserAvatar";

const COLLAPSE_KEY = "civilbridge_sidebar_collapsed";
const ROLE_LABEL = { client: "Client", expert: "Expert", property_owner: "Property owner", admin: "Administrator" };
const PLAN_LABEL = { starter: "Starter", professional: "Pro", business: "Business" };

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

// An item like "/admin?tab=Users" is active only on that tab; a plain path is
// active on that path (and, unless `end`, below it).
function isItemActive(item, location) {
  const [path, query] = item.to.split("?");
  if (location.pathname !== path && (item.end || !location.pathname.startsWith(`${path}/`))) return false;
  if (query) return new URLSearchParams(location.search).get("tab") === new URLSearchParams(query).get("tab");
  if (path === "/admin") return !new URLSearchParams(location.search).get("tab");
  return true;
}

export default function DashboardLayout({ navItems, searchPlaceholder, onSearch, primaryAction }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* private mode: the sidebar just won't remember its state */
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    const esc = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  const groups = useMemo(() => {
    const out = [];
    for (const item of navItems) {
      const name = item.group || "Menu";
      let g = out.find((x) => x.name === name);
      if (!g) out.push((g = { name, items: [] }));
      g.items.push(item);
    }
    return out;
  }, [navItems]);

  const current = navItems.find((i) => isItemActive(i, location));
  const pageTitle = current?.label || "Dashboard";
  const allowance = user?.allowance;

  function handleLogout() {
    logout();
    navigate("/");
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (onSearch && search.trim()) onSearch(search.trim());
  }

  // `mini` = the icon-only desktop sidebar.
  function SidebarBody({ mini }) {
    return (
      <div className="flex h-full flex-col">
        <div className={`flex h-16 shrink-0 items-center border-b border-white/10 ${mini ? "justify-center" : "px-5"}`}>
          <Link to="/" aria-label="CivilBridge home">
            {mini ? <LogoMark tone="light" className="h-9 w-9" /> : <Logo tone="light" heightClass="h-7" />}
          </Link>
        </div>

        <nav aria-label="Dashboard" className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
          {groups.map((g, gi) => (
            <div key={g.name} className={gi > 0 ? "mt-6" : ""}>
              {mini ? (
                gi > 0 && <div className="mx-3 mb-3 border-t border-white/10" />
              ) : (
                <p className="mb-2 px-3 text-xs font-medium text-slate-400">{g.name}</p>
              )}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item, location);
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        title={mini ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex items-center rounded-md text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] ${
                          mini ? "h-11 justify-center" : "gap-3 px-3 py-2.5"
                        } ${active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}
                      >
                        {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-sm bg-accent-500" />}
                        <Icon className={`h-5 w-5 shrink-0 ${active ? "text-accent-500" : "text-slate-400 group-hover:text-slate-200"}`} />
                        {!mini && <span className="flex-1 truncate">{item.label}</span>}
                        {item.badge > 0 &&
                          (mini ? (
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500" />
                          ) : (
                            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent-500 px-1.5 text-xs font-bold text-ink-900">
                              {item.badge > 9 ? "9+" : item.badge}
                            </span>
                          ))}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          {!mini && user?.role !== "admin" && allowance && (
            <Link to="/pricing" className="mb-3 block rounded-md bg-white/5 p-3 hover:bg-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Estimates this month</span>
                <span className="font-semibold text-white">
                  {allowance.unlimited ? "Unlimited" : `${allowance.used} / ${allowance.monthly_limit}`}
                </span>
              </div>
              {!allowance.unlimited && (
                <div className="mt-2 h-1.5 rounded-sm bg-white/15">
                  <div
                    className="h-1.5 rounded-sm bg-accent-500"
                    style={{ width: `${Math.min(100, (allowance.used / Math.max(1, allowance.monthly_limit)) * 100)}%` }}
                  />
                </div>
              )}
              {user?.plan === "starter" && (
                <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-accent-400">
                  <Sparkles className="h-3 w-3" /> Upgrade for unlimited
                </p>
              )}
            </Link>
          )}

          <div className={`flex items-center ${mini ? "flex-col gap-2" : "gap-3"}`}>
            <UserAvatar user={user} className="h-9 w-9" ring="ring-2 ring-white/20" />
            {!mini && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
                <p className="truncate text-xs text-slate-400">{ROLE_LABEL[user?.role] || user?.role}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-concrete-50">
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 bg-ink-950 transition-[width] duration-300 ease-[cubic-bezier(.22,.61,.36,1)] md:block ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <SidebarBody mini={collapsed} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-ink-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%] bg-ink-950">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 z-10 text-slate-300 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody mini={false} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-concrete-100 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-concrete-100 hover:text-ink-900 md:flex"
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>

          <p className="hidden text-lg font-bold text-ink-900 lg:block">{pageTitle}</p>

          <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md min-w-0 flex-1 sm:flex-none sm:basis-[28rem]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder || "Search..."}
              aria-label="Search"
              className="h-10 w-full rounded-sm border border-slate-300 bg-concrete-50 pl-9 pr-3 text-sm text-ink-900 placeholder:text-slate-400 focus:border-ink-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-concrete-200"
            />
          </form>

          {/* Everything below sits on the right edge, as in the reference dashboards */}
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {primaryAction && (
            <Link
              to={primaryAction.to}
              className="hidden h-10 shrink-0 items-center gap-2 rounded-sm bg-accent-500 px-4 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400 sm:inline-flex"
            >
              <Plus className="h-4 w-4" />
              {primaryAction.label}
            </Link>
          )}

          <div className="flex items-center gap-1">
            <MessagesIconLink />
            <NotificationBell />
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2 hover:bg-concrete-50 sm:pr-3"
            >
              <UserAvatar user={user} className="h-8 w-8" />
              <span className="hidden max-w-[110px] truncate text-sm font-semibold text-ink-900 sm:block">
                {user?.full_name?.split(" ")[0]}
              </span>
              <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-md border border-slate-200 bg-white shadow-overlay">
                <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                  <UserAvatar user={user} className="h-10 w-10" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900">{user?.full_name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    <span className="mt-1 inline-block rounded-sm bg-concrete-100 px-1.5 py-0.5 text-xs font-semibold text-ink-900">
                      {PLAN_LABEL[user?.plan] || "Starter"} plan
                    </span>
                  </div>
                </div>
                <div className="p-1.5 text-sm">
                  {[
                    { to: "/settings", icon: UserCircle2, label: "My profile" },
                    { to: "/settings?tab=security", icon: SettingsIcon, label: "Account settings" },
                    { to: "/", icon: Globe, label: "Back to website" },
                  ].map((m) => (
                    <Link
                      key={m.label}
                      to={m.to}
                      role="menuitem"
                      className="flex items-center gap-3 rounded-sm px-3 py-2 font-medium text-slate-700 hover:bg-concrete-50 hover:text-ink-900"
                    >
                      <m.icon className="h-4 w-4 text-slate-400" />
                      {m.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-sm px-3 py-2 font-medium text-slate-700 hover:bg-red-50 hover:text-red-600"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>
        </header>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
