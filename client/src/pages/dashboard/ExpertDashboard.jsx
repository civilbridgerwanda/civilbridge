import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Loader2,
  BadgeCheck,
  Clock,
  Pencil,
  Star,
  Users,
  Calculator,
  MessageSquare,
  UserCog,
  CheckCircle2,
  ListChecks,
  TrendingUp,
  Trash2,
  ClipboardCheck,
  Plus,
  X,
  AlertCircle,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { getRoleTheme } from "../../lib/roleTheme";
import Seo from "../../components/Seo";
import ContactSupportButton from "../../components/ContactSupportButton";
import { PlanBadge, UpgradeSuggestion } from "../../components/PlanBadge";
import EstimateResultsModal from "../../components/EstimateResultsModal";
import RatingBadge from "../../components/RatingBadge";
import Panel from "../../components/dash/Panel";
import StatCard from "../../components/dash/StatCard";
import ExportMenu from "../../components/dash/ExportMenu";
import NextSteps from "../../components/dash/NextSteps";
import QuickActions from "../../components/dash/QuickActions";
import TableToolbar from "../../components/dash/TableToolbar";
import DashSkeleton from "../../components/dash/DashSkeleton";
import Calendar from "../../components/dash/Calendar";
import { TrendBars, Donut, CHART } from "../../components/dash/charts";

const theme = getRoleTheme("expert");

const STATUS_COLORS = {
  draft: CHART.light, // received, no analysis yet
  ai_generated: CHART.mid,
  under_review: CHART.amber,
  verified: CHART.navy,
};

const STATUS_LABELS = {
  draft: "Needs analysis",
  ai_generated: "Analysed",
  under_review: "In Review",
  verified: "Verified",
};

// Builds the last N months as { key: "2026-01", label: "Jan" } so a trend
// chart always shows a fixed window even for months with zero activity.
function lastNMonths(n) {
  const months = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString(undefined, { month: "short" }),
    });
  }
  return months;
}

export default function ExpertDashboard() {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState(null);
  const [queue, setQueue] = useState([]);
  const [expertId, setExpertId] = useState(null);
  const [assignedInquiries, setAssignedInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [query, setQuery] = useState("");
  const [queueFilter, setQueueFilter] = useState("all");
  const [resultsFor, setResultsFor] = useState(null); // estimate id whose results are being entered

  const [showPortfolioForm, setShowPortfolioForm] = useState(false);
  const [portfolioForm, setPortfolioForm] = useState({ title: "", description: "", image_url: "" });
  const [savingPortfolio, setSavingPortfolio] = useState(false);
  const [deletingPortfolioId, setDeletingPortfolioId] = useState(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    // The profile comes first: the queue and inquiries only exist for an
    // account that has one, and asking without one just returns a 403.
    api
      .getMyExpertProfile(token)
      .then(async (p) => {
        setProfile(p);
        if (!p) return;
        const [assigned, inquiries] = await Promise.all([
          api.getAssignedEstimates(token),
          api.getMyAssignedPlanInquiries(token),
        ]);
        setQueue(assigned.estimates);
        setExpertId(assigned.expertId);
        setAssignedInquiries(inquiries);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleReview(id, status) {
    setUpdatingId(id);
    try {
      const updated = await api.updateEstimateStatus(id, status, token);
      setQueue((prev) => prev.map((e) => (e.id === id ? { ...e, status: updated.status } : e)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAddPortfolioItem(e) {
    e.preventDefault();
    setSavingPortfolio(true);
    try {
      const item = await api.addPortfolioItem(portfolioForm, token);
      setProfile((prev) => ({ ...prev, portfolio: [item, ...(prev.portfolio || [])] }));
      setPortfolioForm({ title: "", description: "", image_url: "" });
      setShowPortfolioForm(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingPortfolio(false);
    }
  }

  async function handleDeletePortfolioItem(item) {
    if (!confirm(`Remove "${item.title}" from your recent work?`)) return;
    setDeletingPortfolioId(item.id);
    try {
      await api.deletePortfolioItem(item.id, token);
      setProfile((prev) => ({ ...prev, portfolio: prev.portfolio.filter((p) => p.id !== item.id) }));
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingPortfolioId(null);
    }
  }

  // Everything below is derived client-side from the review queue, which
  // already includes every estimate ever reviewed by this expert (not just
  // the current pending ones) - see the /assigned endpoint.
  const stats = useMemo(() => {
    const verified = queue.filter((e) => e.status === "verified" && e.reviewed_by === expertId);
    const pending = queue.filter((e) => e.status !== "verified");
    const now = new Date();
    const verifiedThisMonth = verified.filter((e) => {
      const d = new Date(e.updated_at || e.created_at);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
    return {
      totalVerified: verified.length,
      pendingCount: pending.length,
      verifiedThisMonth: verifiedThisMonth.length,
    };
  }, [queue, expertId]);

  const statusBreakdown = useMemo(() => {
    const counts = { draft: 0, ai_generated: 0, under_review: 0, verified: 0 };
    queue.forEach((e) => {
      if (counts[e.status] !== undefined) counts[e.status] += 1;
    });
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([status, count]) => ({ status, count, label: STATUS_LABELS[status] }));
  }, [queue]);

  const monthlyTrend = useMemo(() => {
    const months = lastNMonths(6);
    const buckets = Object.fromEntries(months.map((m) => [m.key, 0]));
    queue
      .filter((e) => e.status === "verified" && e.reviewed_by === expertId)
      .forEach((e) => {
        const d = new Date(e.updated_at || e.created_at);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        if (key in buckets) buckets[key] += 1;
      });
    return months.map((m) => ({ label: m.label, reviews: buckets[m.key] }));
  }, [queue, expertId]);

  const statCards = [
    { icon: ListChecks, label: "In Queue", value: stats.pendingCount },
    { icon: CheckCircle2, label: "Verified This Month", value: stats.verifiedThisMonth },
    { icon: TrendingUp, label: "Total Verified", value: stats.totalVerified },
  ];

  const newInquiryCount = assignedInquiries.filter((i) => i.status === "new").length;
  const actionNeededCount = stats.pendingCount + newInquiryCount;

  // Average days from an estimate arriving to this expert verifying it.
  const turnaround = useMemo(() => {
    const done = queue.filter((e) => e.status === "verified" && e.reviewed_by === expertId && e.updated_at && e.created_at);
    if (!done.length) return null;
    const days = done.reduce((n, e) => n + (new Date(e.updated_at) - new Date(e.created_at)) / 86400000, 0) / done.length;
    return Math.max(0, Math.round(days * 10) / 10);
  }, [queue, expertId]);

  const shownQueue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return queue.filter(
      (e) =>
        (queueFilter === "all" || (queueFilter === "verified" ? e.status === "verified" : e.status !== "verified")) &&
        (!q || `${e.project_name} ${e.User?.full_name || ""}`.toLowerCase().includes(q))
    );
  }, [queue, query, queueFilter]);

  const steps = [
    { key: "profile", label: "Create your expert profile", done: !!profile, to: "/join-as-expert" },
    { key: "bio", label: "Write your professional bio", hint: "Clients read this first.", done: !!profile?.bio, to: "/settings?tab=professional" },
    { key: "photo", label: "Add a profile photo", done: !!(profile?.avatar_url || user?.avatar_url), to: "/settings" },
    { key: "work", label: "Add your recent work", hint: "Photos of projects you have delivered.", done: (profile?.portfolio?.length || 0) > 0, to: "/expert-dashboard" },
    { key: "verified", label: "Get verified by CivilBridge", hint: "Verified experts are listed first.", done: !!profile?.is_verified, to: "/settings?tab=professional" },
  ];

  const calendarEvents = useMemo(() => {
    const out = [];
    for (const e of queue) {
      out.push({
        id: `q-${e.id}`,
        date: e.status === "verified" ? e.updated_at || e.created_at : e.created_at,
        title: `${e.status === "verified" ? "Verified" : "Assigned"}: ${e.project_name}`,
        tone: e.status === "verified" ? "green" : "navy",
        to: `/estimates/${e.id}`,
      });
    }
    for (const i of assignedInquiries) {
      if (i.preferred_date) {
        out.push({ id: `i-${i.id}`, date: i.preferred_date, title: `Meeting: ${i.full_name}`, note: i.Plan?.title, tone: "amber" });
      }
    }
    return out;
  }, [queue, assignedInquiries]);

  // Users without any account-level "expert" role shouldn't land here.
  if (user && user.role !== "expert" && user.role !== "admin") {
    return <Navigate to="/join-as-expert" replace />;
  }
  // Admins work from their own dashboard; this page is for expert accounts.
  if (user?.role === "admin" && !loading && !profile) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
      <Seo noindex title="Expert Dashboard" description="Manage your CivilBridge expert profile and reviews." path="/expert-dashboard" />

      <section className="overflow-hidden rounded-md bg-ink-900">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Welcome back, {user?.full_name?.split(" ")[0]}
            </h2>
            <PlanBadge plan={user?.plan} />
          </div>
          <p className="mt-2 max-w-2xl text-slate-300">
            {!loading && !profile
              ? "Finish setting up your expert profile to start receiving work."
              : actionNeededCount > 0
              ? `${actionNeededCount} item${actionNeededCount === 1 ? "" : "s"} waiting on you: ${stats.pendingCount} estimate${stats.pendingCount === 1 ? "" : "s"} in your queue${newInquiryCount > 0 ? ` and ${newInquiryCount} new plan inquir${newInquiryCount === 1 ? "y" : "ies"}` : ""}.`
              : "Your queue is clear. We'll notify you when the team sends you new work."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {(loading || profile) && <Link
              to="/settings?tab=professional"
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-accent-500 px-5 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400"
            >
              <Pencil className="h-4 w-4" /> Edit profile
            </Link>}
            {profile && (
              <Link
                to={`/experts/${expertId || profile.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/30 px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10"
              >
                View public profile
              </Link>
            )}
            <ContactSupportButton className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/30 px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10" />
          </div>
        </div>
        <div className="h-1 bg-accent-500" />
      </section>

      {loading && <DashSkeleton />}
      {error && <p className="mt-8 text-red-600">{error}</p>}

      {!loading && !error && !profile && (
        <section className="rounded-md border border-concrete-200 bg-white p-8 text-center shadow-card-rest">
          <h2 className="text-xl font-bold text-ink-900">Create your expert profile to get started</h2>
          <p className="mx-auto mt-2 max-w-md text-slate-600">
            Your profile is what clients see in the Expert Directory. Once it is live, estimates and plan inquiries assigned to you appear here.
          </p>
          <Link to="/join-as-expert" className="mt-5 inline-flex h-11 items-center rounded-md bg-accent-500 px-5 font-semibold text-ink-900 hover:bg-accent-400">
            Create expert profile
          </Link>
        </section>
      )}

      {!loading && !error && profile && (
        <div className="space-y-6">
          <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
            <StatCard icon={ListChecks} label="In queue" value={stats.pendingCount} hint="Waiting for your review" tone="amber" />
            <StatCard icon={CheckCircle2} label="Verified this month" value={stats.verifiedThisMonth} tone="green" />
            <StatCard icon={TrendingUp} label="Total verified" value={stats.totalVerified} hint={turnaround !== null ? `Average ${turnaround} day${turnaround === 1 ? "" : "s"} to verify` : "Your turnaround appears here"} tone="navy" />
            <StatCard
              icon={Star}
              label="Rating"
              value={profile?.rating ? Number(profile.rating).toFixed(1) : "-"}
              hint={profile?.review_count ? `${profile.review_count} review${profile.review_count === 1 ? "" : "s"}` : "No reviews yet"}
              tone="blue"
            />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-2">
              <Panel title="Verified reviews" subtitle="Last 6 months" className="sm:col-span-2">
                <TrendBars data={monthlyTrend} series={[{ key: "reviews", label: "Verified", color: CHART.navy }]} />
              </Panel>
              <Panel title="Queue breakdown" className="sm:col-span-2">
                {statusBreakdown.length ? (
                  <Donut
                    data={statusBreakdown.map((d) => ({ label: d.label, value: d.count, color: STATUS_COLORS[d.status] }))}
                    centerLabel="Estimates"
                  />
                ) : (
                  <p className="text-sm text-slate-400">Nothing to show yet.</p>
                )}
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              <NextSteps title="Grow your profile" steps={steps} />
              <QuickActions
                actions={[
                  { to: "/settings?tab=professional", icon: UserCog, label: "Edit profile" },
                  { to: "/experts", icon: Users, label: "Directory" },
                  { to: "/estimator", icon: Calculator, label: "Estimator" },
                  { to: "/messages", icon: MessageSquare, label: "Messages" },
                ]}
              />
              <Calendar events={calendarEvents} emptyText="Estimates and plan visits you are assigned will appear here." />
            </div>
          </section>

          {profile ? (
            <div className="rounded-md border border-slate-200 p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  {profile.avatar_url ? (
                    <img loading="lazy" decoding="async" src={profile.avatar_url} alt={profile.full_name} className="h-16 w-16 rounded-full object-cover" />
                  ) : (
                    <div className={`flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white ${theme.avatar}`}>
                      {profile.full_name?.[0]}
                    </div>
                  )}
                  <div>
                    <p className="flex items-center gap-1.5 text-lg font-bold text-ink-900">
                      {profile.full_name}
                      {profile.is_verified && <BadgeCheck className={`h-4 w-4 ${theme.text}`} />}
                    </p>
                    <p className={`text-sm ${theme.text}`}>{profile.specialty}</p>
                  </div>
                </div>
                <Link
                  to="/settings?tab=professional"
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-ink-900 hover:bg-slate-100"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit Profile
                </Link>
              </div>

              <div className="mt-4">
                <ContactSupportButton className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-ink-900 transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:bg-slate-100" />
              </div>

              {!profile.is_verified && (
                <p className="mt-4 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-700">
                  Your profile is pending verification by a CivilBridge admin. It's still
                  visible in the directory, but the verified badge will appear once reviewed.
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                <RatingBadge rating={profile.rating} reviewCount={profile.review_count} emptyLabel="No reviews yet" />
                {profile.completed_projects > 0 && (
                  <span>
                    {profile.completed_projects} verified project{profile.completed_projects === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              {/* Recent Work / Portfolio */}
              <div className="mt-6 border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-ink-900">Recent Work</p>
                  <button
                    type="button"
                    onClick={() => setShowPortfolioForm((v) => !v)}
                    className={`flex items-center gap-1.5 text-sm font-semibold hover:underline ${theme.text}`}
                  >
                    {showPortfolioForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {showPortfolioForm ? "Cancel" : "Add Work"}
                  </button>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Showcase recent projects on your public profile so clients can see your work.
                </p>

                {showPortfolioForm && (
                  <form onSubmit={handleAddPortfolioItem} className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
                    <input
                      required
                      placeholder="Project title"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                      value={portfolioForm.title}
                      onChange={(e) => setPortfolioForm({ ...portfolioForm, title: e.target.value })}
                    />
                    <textarea
                      rows={2}
                      placeholder="Brief description (optional)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                      value={portfolioForm.description}
                      onChange={(e) => setPortfolioForm({ ...portfolioForm, description: e.target.value })}
                    />
                    <input
                      placeholder="Image URL (optional)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                      value={portfolioForm.image_url}
                      onChange={(e) => setPortfolioForm({ ...portfolioForm, image_url: e.target.value })}
                    />
                    <button
                      disabled={savingPortfolio}
                      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-[background-color,opacity,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:opacity-60 ${theme.button}`}
                    >
                      {savingPortfolio && <Loader2 className="h-4 w-4 animate-spin" />}
                      {savingPortfolio ? "Saving…" : "Save"}
                    </button>
                  </form>
                )}

                {profile.portfolio?.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {profile.portfolio.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-4">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-900">{item.title}</p>
                          {item.description && <p className="mt-1 text-sm text-slate-500">{item.description}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePortfolioItem(item)}
                          disabled={deletingPortfolioId === item.id}
                          title="Remove"
                          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  !showPortfolioForm && <p className="mt-4 text-sm text-slate-400">No recent work added yet.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-slate-300 p-8 text-center">
              <p className="text-slate-500">You haven't created an expert profile yet.</p>
              <Link
                to="/join-as-expert"
                className={`mt-4 inline-block rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${theme.button}`}
              >
                Create Your Profile
              </Link>
            </div>
          )}

          {/* Assigned Plan Inquiries */}
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
              <ClipboardCheck className={`h-5 w-5 ${theme.text}`} /> Plans Assigned To You
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              "Talk to an Expert" requests an admin has routed to you.
            </p>

            {assignedInquiries.length ? (
              <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">From</th>
                      <th className="px-4 py-3">WhatsApp</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedInquiries.map((i) => (
                      <tr key={i.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">{i.Plan?.title || "—"}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {i.full_name} ({i.email})
                        </td>
                        <td className="px-4 py-3">
                          <a href={`https://wa.me/${i.whatsapp.replace(/[^\d]/g, "")}`} className={`hover:underline ${theme.text}`}>
                            {i.whatsapp}
                          </a>
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-500">{i.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Nothing assigned to you yet.</p>
            )}
          </section>

          <section>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
                  <Clock className={`h-5 w-5 ${theme.text}`} /> Review Queue
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Work our team has assigned to you, plus estimates you've already verified.
                </p>
              </div>
              <ExportMenu
                name="review-queue"
                title="Review queue"
                rows={queue}
                columns={[
                  { header: "Project", value: (e) => e.project_name },
                  { header: "Client", value: (e) => e.User?.full_name || "Guest" },
                  { header: "Status", value: (e) => STATUS_LABELS[e.status] || e.status },
                  { header: "Assigned", value: (e) => new Date(e.created_at).toLocaleDateString() },
                ]}
              />
            </div>

            {queue.length > 0 && (
              <div className="mt-4">
                <TableToolbar
                  search={query}
                  onSearch={setQuery}
                  placeholder="Search project or client"
                  active={queueFilter}
                  onChip={setQueueFilter}
                  chips={[
                    { value: "all", label: "All", count: queue.length },
                    { value: "open", label: "To review", count: stats.pendingCount },
                    { value: "verified", label: "Verified", count: queue.length - stats.pendingCount },
                  ]}
                />
              </div>
            )}
            {queue.length ? (
              <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownQueue.map((e) => (
                      <tr key={e.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">
                          <Link to={`/estimates/${e.id}`} className={`hover:underline ${theme.hoverText}`}>
                            {e.project_name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{e.User?.full_name || "Guest"}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {STATUS_LABELS[e.status] || e.status}
                          {e.status === "draft" && e.job?.status === "running" && (
                            <span className="ml-1 text-xs text-slate-400">(engine working)</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {e.status !== "verified" && (
                              <button
                                type="button"
                                onClick={() => setResultsFor(e.id)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                              >
                                {e.status === "draft" ? "Enter results" : "Edit results"}
                              </button>
                            )}
                            {e.status !== "under_review" && e.status !== "draft" && (
                              <button
                                type="button"
                                disabled={updatingId === e.id}
                                onClick={() => handleReview(e.id, "under_review")}
                                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
                              >
                                Mark Reviewing
                              </button>
                            )}
                            {e.status !== "verified" && (
                              <button
                                type="button"
                                disabled={updatingId === e.id}
                                onClick={() => handleReview(e.id, "verified")}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${theme.button}`}
                              >
                                Verify
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Nothing assigned to you right now - you'll be notified when the team sends you work.</p>
            )}
            {resultsFor && (
              <EstimateResultsModal
                estimateId={resultsFor}
                onClose={() => setResultsFor(null)}
                onSaved={(saved) =>
                  setQueue((prev) =>
                    prev.map((e) => (e.id === saved.id ? { ...e, status: saved.status, estimated_cost: saved.estimated_cost } : e))
                  )
                }
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
