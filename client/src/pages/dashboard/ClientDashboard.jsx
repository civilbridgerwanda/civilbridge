import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Loader2,
  Plus,
  Calculator,
  CheckCircle2,
  ListChecks,
  Clock,
  Sparkles,
  UserCheck,
  Gauge,
  ArrowRight,
  UserCog,
  Building2,
  Contact,
  FileText,
  MessageSquare,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { socket } from "../../lib/socket";
import { formatRelativeTime } from "../../lib/formatRelativeTime";
import Seo from "../../components/Seo";
import ContactSupportButton from "../../components/ContactSupportButton";
import { PlanBadge } from "../../components/PlanBadge";
import Panel from "../../components/dash/Panel";
import StatCard from "../../components/dash/StatCard";
import ExportMenu from "../../components/dash/ExportMenu";
import NextSteps from "../../components/dash/NextSteps";
import QuickActions from "../../components/dash/QuickActions";
import TableToolbar from "../../components/dash/TableToolbar";
import DashSkeleton from "../../components/dash/DashSkeleton";
import Calendar from "../../components/dash/Calendar";
import ProfileCompletion, { profileScore } from "../../components/dash/ProfileCompletion";
import { TrendBars, Donut, ShareBars, CHART, lastNMonths, monthKey } from "../../components/dash/charts";

// What each stage means to the client (draft = received, not yet analysed).
const statusLabels = {
  draft: "Being analysed",
  ai_generated: "Awaiting expert",
  under_review: "Expert reviewing",
  verified: "Verified",
};

const statusStyles = {
  draft: "bg-slate-100 text-slate-600",
  ai_generated: "bg-brand-100 text-ink-700",
  under_review: "bg-amber-50 text-amber-700",
  verified: "bg-emerald-50 text-emerald-700",
};

const STATUS_COLORS = {
  draft: CHART.light,
  ai_generated: CHART.mid,
  under_review: CHART.amber,
  verified: CHART.navy,
};

const activityTone = {
  blue: "bg-brand-100 text-ink-700",
  brand: "bg-concrete-100 text-ink-900",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function ClientDashboard() {
  const { user, token } = useAuth();
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    api
      .getMyEstimates(token)
      .then(setEstimates)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  // Live status updates for estimates shown on this dashboard.
  useEffect(() => {
    function handleStatusChange(updated) {
      // Re-read the list rather than patching one field: a status event can
      // also mean "an expert was assigned", which changes more than status.
      setEstimates((prev) => prev.map((e) => (e.id === updated.id ? { ...e, status: updated.status } : e)));
      api.getMyEstimates(token).then(setEstimates).catch(() => {});
    }
    // The server sends only {id, status, updated_at} here - never the numbers.
    socket.on("estimate:status_changed", handleStatusChange);
    return () => socket.off("estimate:status_changed", handleStatusChange);
  }, [token]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = estimates.filter((e) => {
      const d = new Date(e.created_at);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = estimates.filter((e) => {
      const d = new Date(e.created_at);
      return d.getFullYear() === last.getFullYear() && d.getMonth() === last.getMonth();
    }).length;
    return {
      total: estimates.length,
      verified: estimates.filter((e) => e.status === "verified").length,
      pending: estimates.filter((e) => e.status !== "verified").length,
      delta: thisMonth - lastMonth,
      value: estimates.reduce((n, e) => n + (e.status === "verified" ? Number(e.estimated_cost) || 0 : 0), 0),
    };
  }, [estimates]);

  const trend = useMemo(() => {
    const months = lastNMonths(6);
    const rows = Object.fromEntries(months.map((m) => [m.key, { label: m.label, verified: 0, inProgress: 0 }]));
    for (const e of estimates) {
      const k = monthKey(e.created_at);
      if (rows[k]) rows[k][e.status === "verified" ? "verified" : "inProgress"] += 1;
    }
    return months.map((m) => rows[m.key]);
  }, [estimates]);

  const byStatus = useMemo(() => {
    const counts = {};
    estimates.forEach((e) => (counts[e.status] = (counts[e.status] || 0) + 1));
    return Object.entries(counts).map(([status, value]) => ({
      label: statusLabels[status] || status,
      value,
      color: STATUS_COLORS[status] || CHART.light,
    }));
  }, [estimates]);

  const byType = useMemo(() => {
    const counts = {};
    estimates.forEach((e) => {
      const t = (e.project_type || "other").replace(/_/g, " ");
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [estimates]);

  // A lightweight activity feed synthesized from estimate state rather than
  // a dedicated audit-log endpoint - each estimate contributes one entry per
  // milestone it has actually reached (created, assigned, reviewed).
  const activity = useMemo(() => {
    const events = [];
    for (const e of estimates) {
      events.push({ id: `${e.id}-created`, icon: Sparkles, tone: "blue", text: `You submitted "${e.project_name}" for an estimate`, at: e.created_at });
      if (e.assigned && e.status !== "verified") {
        events.push({ id: `${e.id}-assigned`, icon: UserCheck, tone: "brand", text: `An expert has been assigned to "${e.project_name}"`, at: e.updated_at });
      }
      if (e.status === "under_review") {
        events.push({ id: `${e.id}-review`, icon: Clock, tone: "amber", text: `"${e.project_name}" is under expert review`, at: e.updated_at });
      }
      if (e.status === "verified") {
        events.push({ id: `${e.id}-verified`, icon: CheckCircle2, tone: "emerald", text: `"${e.project_name}" was verified by an expert`, at: e.updated_at });
      }
    }
    return events.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);
  }, [estimates]);

  const calendarEvents = useMemo(() => {
    const out = [];
    for (const e of estimates) {
      out.push({ id: `${e.id}-c`, date: e.created_at, title: `Submitted: ${e.project_name}`, tone: "navy", to: `/estimates/${e.id}` });
      if (e.status === "verified") {
        out.push({ id: `${e.id}-v`, date: e.updated_at, title: `Verified: ${e.project_name}`, tone: "green", to: `/estimates/${e.id}` });
      }
    }
    const a = user?.allowance;
    if (a && !a.unlimited && a.resets_at) {
      out.push({ id: "reset", date: a.resets_at, title: "Monthly estimates reset", tone: "amber", note: `${a.monthly_limit} per month` });
    }
    return out;
  }, [estimates, user?.allowance]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return estimates.filter(
      (e) =>
        (statusFilter === "all" ||
          (statusFilter === "verified" ? e.status === "verified" : e.status !== "verified")) &&
        (!q || `${e.project_name} ${e.project_type}`.toLowerCase().includes(q))
    );
  }, [estimates, query, statusFilter]);

  const steps = [
    { key: "email", label: "Verify your email", hint: "So we can tell you when an estimate is verified.", done: !!user?.email_verified || user?.has_verifiable_email === false, to: "/verify-email" },
    { key: "profile", label: "Complete your profile", hint: "Add a photo, phone number and location.", done: profileScore(user) >= 80, to: "/settings" },
    { key: "estimate", label: "Create your first estimate", hint: "Takes about five minutes.", done: stats.total > 0, to: "/estimator" },
    { key: "verified", label: "Get an estimate verified", hint: "An expert checks every number.", done: stats.verified > 0, to: stats.total > 0 ? "/dashboard" : "/estimator" },
  ];

  const allowance = user?.allowance;
  const firstName = user?.full_name?.split(" ")[0];
  const incomplete = profileScore(user) < 100;
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
      <Seo noindex title="My Dashboard" description="Your CivilBridge estimates." path="/dashboard" />

      {/* Welcome */}
      <section className="overflow-hidden rounded-md bg-ink-900">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_320px] lg:items-center">
          <div>
            <p className="text-sm text-slate-300">{today}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {greeting()}, {firstName}
              </h2>
              <PlanBadge plan={user?.plan} />
            </div>
            <p className="mt-2 max-w-xl text-slate-300">
              {loading
                ? "Loading your estimates..."
                : stats.pending > 0
                  ? `${stats.pending} estimate${stats.pending === 1 ? " is" : "s are"} with our experts. We'll notify you the moment ${stats.pending === 1 ? "it's" : "each is"} verified.`
                  : stats.total > 0
                    ? "All of your estimates are verified. Start another when your next project is ready."
                    : "Start with a cost estimate. An expert verifies every one before you see the numbers."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/estimator"
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-accent-500 px-5 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400"
              >
                <Plus className="h-4 w-4" /> New estimate
              </Link>
              <Link
                to="/settings"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/30 px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10"
              >
                <UserCog className="h-4 w-4" /> Edit profile
              </Link>
              <ContactSupportButton className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/30 px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10" />
            </div>
          </div>
          {incomplete && (
            <div className="rounded-md bg-white/10 p-5">
              <ProfileCompletion user={user} compact />
              <p className="mt-3 text-xs text-slate-300">
                A complete profile helps experts and property owners trust and answer you faster.
              </p>
            </div>
          )}
        </div>
        <div className="h-1 bg-accent-500" />
      </section>

      {loading && <DashSkeleton />}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          {/* KPIs */}
          <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
            <StatCard icon={ListChecks} label="Total estimates" value={stats.total} delta={stats.delta} hint="Change vs last month" tone="navy" />
            <StatCard icon={CheckCircle2} label="Verified" value={stats.verified} hint={stats.value > 0 ? `RWF ${stats.value.toLocaleString()} estimated` : "Checked by an expert"} tone="green" />
            <StatCard icon={Clock} label="In review" value={stats.pending} hint="With our team" tone="amber" />
            <StatCard
              icon={Gauge}
              label="Left this month"
              value={allowance ? (allowance.unlimited ? "Unlimited" : allowance.remaining) : "-"}
              hint={allowance && !allowance.unlimited ? `${allowance.used} of ${allowance.monthly_limit} used` : "Your plan has no monthly limit"}
              tone="blue"
              to="/pricing"
            />
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <Panel title="Estimates over time" subtitle="Submitted each month, by what has happened since.">
                <TrendBars
                  data={trend}
                  series={[
                    { key: "verified", label: "Verified", color: CHART.navy },
                    { key: "inProgress", label: "In progress", color: CHART.amber },
                  ]}
                />
                {stats.total === 0 && (
                  <p className="mt-2 text-center text-sm text-slate-400">Your first estimate will show up here.</p>
                )}
              </Panel>

              <Panel
                title="My estimates"
                subtitle="Our team assigns an expert to every estimate. You'll be notified once it's done."
                bodyClassName=""
                action={
                  <div className="flex items-center gap-3">
                    <ExportMenu
                      name="my-estimates"
                      title="My estimates"
                      rows={estimates}
                      columns={[
                        { header: "Project", value: (e) => e.project_name },
                        { header: "Type", value: (e) => (e.project_type || "").replace(/_/g, " ") },
                        { header: "Status", value: (e) => statusLabels[e.status] || e.status },
                        { header: "Submitted", value: (e) => new Date(e.created_at).toLocaleDateString() },
                      ]}
                    />
                    <Link to="/estimator" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">
                      New <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                }
              >
                {estimates.length > 0 && (
                  <div className="border-b border-slate-100 p-4">
                    <TableToolbar
                      search={query}
                      onSearch={setQuery}
                      placeholder="Search estimates"
                      active={statusFilter}
                      onChip={setStatusFilter}
                      chips={[
                        { value: "all", label: "All", count: estimates.length },
                        { value: "open", label: "In progress", count: stats.pending },
                        { value: "verified", label: "Verified", count: stats.verified },
                      ]}
                    />
                  </div>
                )}
                {estimates.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="bg-concrete-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Project</th>
                          <th className="px-5 py-3">Type</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Progress</th>
                          <th className="px-5 py-3">Submitted</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shown.map((e) => (
                          <tr key={e.id} className="border-t border-slate-100 hover:bg-concrete-50">
                            <td className="px-5 py-3.5 font-semibold text-ink-900">
                              <Link to={`/estimates/${e.id}`} className="hover:underline">
                                {e.project_name}
                              </Link>
                            </td>
                            <td className="px-5 py-3.5 capitalize text-slate-500">{(e.project_type || "").replace(/_/g, " ")}</td>
                            <td className="px-5 py-3.5">
                              <span className={`rounded-sm px-2 py-1 text-xs font-semibold ${statusStyles[e.status] || statusStyles.draft}`}>
                                {statusLabels[e.status] || e.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-slate-500">
                              {e.status === "verified"
                                ? "Ready"
                                : e.assigned
                                  ? "With an expert"
                                  : e.status === "draft"
                                    ? "In our queue"
                                    : "Waiting for an expert"}
                            </td>
                            <td className="px-5 py-3.5 text-slate-400">{new Date(e.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                        {shown.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                              No estimates match your search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center">
                    <Calculator className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-3 text-slate-500">No estimates yet.</p>
                    <Link
                      to="/estimator"
                      className="mt-4 inline-flex h-10 items-center gap-2 rounded-sm bg-brand-500 px-5 text-sm font-semibold text-white hover:bg-brand-600"
                    >
                      <Plus className="h-4 w-4" /> Create your first estimate
                    </Link>
                  </div>
                )}
              </Panel>

              {activity.length > 0 && (
                <Panel title="Recent activity">
                  <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                    {activity.map((ev) => {
                      const Icon = ev.icon;
                      return (
                        <li key={ev.id} className="relative">
                          <span className={`absolute -left-[37px] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${activityTone[ev.tone]}`}>
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <p className="text-sm text-ink-900">{ev.text}</p>
                          <p className="mt-0.5 text-xs text-slate-400">{formatRelativeTime(ev.at)}</p>
                        </li>
                      );
                    })}
                  </ol>
                </Panel>
              )}
            </div>

            <div className="min-w-0 space-y-6">
              <NextSteps steps={steps} />
              <QuickActions
                actions={[
                  { to: "/estimator", icon: Calculator, label: "New estimate" },
                  { to: "/marketplace", icon: Building2, label: "Marketplace" },
                  { to: "/experts", icon: Contact, label: "Find an expert" },
                  { to: "/plans", icon: FileText, label: "Building plans" },
                  { to: "/messages", icon: MessageSquare, label: "Messages" },
                  { to: "/settings", icon: UserCog, label: "My profile" },
                ]}
              />
              <Calendar events={calendarEvents} emptyText="Your estimate dates will appear here." />

              <Panel title="Estimate status">
                {byStatus.length ? (
                  <Donut data={byStatus} centerLabel="Estimates" />
                ) : (
                  <p className="text-sm text-slate-400">Nothing to show yet.</p>
                )}
              </Panel>

              {byType.length > 0 && (
                <Panel title="Project types">
                  <ShareBars data={byType} />
                </Panel>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
