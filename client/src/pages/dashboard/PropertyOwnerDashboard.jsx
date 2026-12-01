import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Plus, Building2, MapPin, Trash2, Eye, TrendingUp, CheckCircle2, Clock, Contact, MessageSquare, Calculator, UserCog } from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { getRoleTheme } from "../../lib/roleTheme";
import Seo from "../../components/Seo";
import { formatLocation } from "../../lib/locations";
import Panel from "../../components/dash/Panel";
import StatCard from "../../components/dash/StatCard";
import ExportMenu from "../../components/dash/ExportMenu";
import NextSteps from "../../components/dash/NextSteps";
import QuickActions from "../../components/dash/QuickActions";
import TableToolbar from "../../components/dash/TableToolbar";
import DashSkeleton from "../../components/dash/DashSkeleton";
import { profileScore } from "../../components/dash/ProfileCompletion";
import Calendar from "../../components/dash/Calendar";
import { TrendBars, ShareBars, CHART } from "../../components/dash/charts";

const theme = getRoleTheme("property_owner");

const statusStyles = {
  available: "bg-emerald-50 text-emerald-600",
  pending: "bg-amber-50 text-amber-700",
  sold: "bg-slate-100 text-slate-500",
};

export default function PropertyOwnerDashboard() {
  const { user, token } = useAuth();
  const location = useLocation();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [query, setQuery] = useState("");
  const [listFilter, setListFilter] = useState("all");

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    api
      .getMyProperties(token)
      .then(setProperties)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleRemove(property) {
    if (!confirm(`Remove "${property.title}" from the marketplace? This can't be undone.`)) return;
    setRemovingId(property.id);
    try {
      await api.deleteProperty(property.id, token);
      setProperties((prev) => prev.filter((p) => p.id !== property.id));
    } catch (err) {
      alert(err.message);
    } finally {
      setRemovingId(null);
    }
  }

  const viewsByListing = useMemo(
    () =>
      [...properties]
        .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
        .slice(0, 6)
        .map((p) => ({ label: p.title, value: p.view_count || 0 })),
    [properties]
  );

  const listingsPerMonth = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleDateString(undefined, { month: "short" }), listings: 0 });
    }
    for (const p of properties) {
      const d = new Date(p.created_at);
      const row = months.find((r) => r.y === d.getFullYear() && r.m === d.getMonth());
      if (row) row.listings += 1;
    }
    return months;
  }, [properties]);

  const calendarEvents = useMemo(
    () =>
      properties
        .filter((p) => p.created_at)
        .map((p) => ({
          id: p.id,
          date: p.created_at,
          title: `Listed: ${p.title}`,
          tone: p.is_approved ? "navy" : "amber",
          note: p.is_approved ? undefined : "awaiting approval",
          to: `/marketplace/${p.id}`,
        })),
    [properties]
  );

  const stats = useMemo(
    () => ({
      total: properties.length,
      totalViews: properties.reduce((sum, p) => sum + (p.view_count || 0), 0),
      available: properties.filter((p) => p.status === "available").length,
      pendingApproval: properties.filter((p) => !p.is_approved).length,
    }),
    [properties]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter(
      (p) =>
        (listFilter === "all" ||
          (listFilter === "pending" ? !p.is_approved : p.is_approved && p.status === listFilter)) &&
        (!q || `${p.title} ${formatLocation(p)}`.toLowerCase().includes(q))
    );
  }, [properties, query, listFilter]);

  const steps = [
    { key: "listing", label: "List your first property", done: properties.length > 0, to: "/list-property" },
    { key: "approved", label: "Get a listing approved", hint: "Our team reviews each new listing.", done: properties.some((p) => p.is_approved), to: "/my-properties" },
    { key: "profile", label: "Complete your profile", hint: "Buyers contact people they can see.", done: profileScore(user) >= 80, to: "/settings" },
    { key: "views", label: "Reach your first 10 views", done: stats.totalViews >= 10, to: "/marketplace" },
  ];

  if (user?.role === "expert") {
    return <Navigate to="/expert-dashboard" replace />;
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
      <Seo noindex title="My Properties" description="Manage the properties you've listed on CivilBridge." path="/my-properties" />

      <section className="overflow-hidden rounded-md bg-ink-900">
        <div className="flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">My properties</h2>
            <p className="mt-2 max-w-xl text-slate-300">
              {stats.pendingApproval > 0
                ? `${stats.pendingApproval} listing${stats.pendingApproval === 1 ? " is" : "s are"} waiting for CivilBridge approval before ${stats.pendingApproval === 1 ? "it appears" : "they appear"} in the Marketplace.`
                : "Every listing you own, how often it is viewed, and what is coming up."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
          <ExportMenu
            name="my-properties"
            title="My properties"
            rows={properties}
            columns={[
              { header: "Title", value: (p) => p.title },
              { header: "Location", value: (p) => formatLocation(p) },
              { header: "Price", value: (p) => `${p.currency} ${Number(p.price).toLocaleString()}` },
              { header: "Status", value: (p) => p.status },
              { header: "Approved", value: (p) => (p.is_approved ? "Yes" : "No") },
              { header: "Views", value: (p) => p.view_count },
            ]}
          />
          <Link
            to="/list-property"
            className="inline-flex h-11 items-center gap-2 rounded-sm bg-accent-500 px-5 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400"
          >
            <Plus className="h-4 w-4" /> Add property
          </Link>
          </div>
        </div>
        <div className="h-1 bg-accent-500" />
      </section>

      {location.state?.justListed && (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your listing has been submitted and will appear in the marketplace once our team approves it.
        </p>
      )}

      {loading && <DashSkeleton />}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="space-y-6">
          <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
            <StatCard icon={Building2} label="Total listings" value={stats.total} tone="navy" />
            <StatCard icon={CheckCircle2} label="Available" value={stats.available} tone="green" />
            <StatCard icon={Clock} label="Awaiting approval" value={stats.pendingApproval} tone="amber" />
            <StatCard icon={TrendingUp} label="Total views" value={stats.totalViews} tone="blue" />
          </section>

          {properties.length > 0 && (
            <TableToolbar
              search={query}
              onSearch={setQuery}
              placeholder="Search your listings"
              active={listFilter}
              onChip={setListFilter}
              chips={[
                { value: "all", label: "All", count: properties.length },
                { value: "available", label: "Available", count: stats.available },
                { value: "pending", label: "Awaiting approval", count: stats.pendingApproval },
                { value: "sold", label: "Sold", count: properties.filter((p) => p.status === "sold").length },
              ]}
            />
          )}
          {properties.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.length === 0 && <p className="text-sm text-slate-400 sm:col-span-2 xl:col-span-3">No listings match your search.</p>}
              {shown.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-md border border-slate-200 transition-shadow duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:shadow-md">
                  <div className="relative" style={{ aspectRatio: "16 / 9" }}>
                    {p.image_url ? (
                      <img loading="lazy" decoding="async" src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-violet-50 text-violet-300">
                        <Building2 className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/marketplace/${p.id}`} className="min-w-0 flex-1">
                        <p className="truncate font-bold text-ink-900">{p.title}</p>
                        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                          <MapPin className="h-3.5 w-3.5" /> {formatLocation(p) || "Location not set"}
                        </p>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(p)}
                        disabled={removingId === p.id}
                        title="Remove listing"
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className={`mt-2 font-bold ${theme.text}`}>
                      {p.currency} {Number(p.price).toLocaleString()}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[p.status] || statusStyles.available}`}>
                        {p.status}
                      </span>
                      {!p.is_approved && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          Pending Approval
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Eye className="h-3 w-3" /> {p.view_count} views
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-slate-300 p-10 text-center">
              <Building2 className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-slate-500">You haven't listed any properties yet.</p>
              <Link
                to="/list-property"
                className={`mt-4 inline-block rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${theme.button}`}
              >
                List Your First Property
              </Link>
            </div>
          )}

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <Panel title="New listings" subtitle="Last 6 months">
                <TrendBars data={listingsPerMonth} series={[{ key: "listings", label: "Listings", color: CHART.navy }]} height={220} />
              </Panel>
              <Panel title="Views by listing" subtitle="Your most viewed properties">
                {viewsByListing.length ? <ShareBars data={viewsByListing} /> : <p className="text-sm text-slate-400">No views yet.</p>}
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              <NextSteps steps={steps} />
              <QuickActions
                actions={[
                  { to: "/list-property", icon: Plus, label: "Add property" },
                  { to: "/marketplace", icon: Building2, label: "Marketplace" },
                  { to: "/experts", icon: Contact, label: "Find an expert" },
                  { to: "/estimator", icon: Calculator, label: "Estimator" },
                  { to: "/messages", icon: MessageSquare, label: "Messages" },
                  { to: "/settings", icon: UserCog, label: "My profile" },
                ]}
              />
              <Calendar events={calendarEvents} emptyText="Your listing dates will appear here." />
            </div>
          </section>

        </div>
      )}
    </div>
  );
}
