import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Users,
  Building2,
  HardHat,
  FileText,
  Mail,
  Calculator,
  Loader2,
  Search,
  TrendingUp,
  TrendingDown,
  Eye,
  CreditCard,
  Wallet,
  Clock,
  Plus,
  Pencil,
  Trash2,
  Ban,
  CheckCircle2,
  Send,
  LifeBuoy,
  ShieldCheck,
  ArrowRight,
  UserPlus,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import Panel from "../../components/dash/Panel";
import StatCard from "../../components/dash/StatCard";
import QuickActions from "../../components/dash/QuickActions";
import TableToolbar from "../../components/dash/TableToolbar";
import DashSkeleton from "../../components/dash/DashSkeleton";
import ExportMenu from "../../components/dash/ExportMenu";
import { AreaTrend, TrendBars, Donut, Ring, CHART } from "../../components/dash/charts";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { getRoleTheme } from "../../lib/roleTheme";
import Seo from "../../components/Seo";
import { formatRelativeTime } from "../../lib/formatRelativeTime";
import PropertyFormModal from "../../components/admin/PropertyFormModal";
import PlanFormModal from "../../components/admin/PlanFormModal";
import UserDetailModal from "../../components/admin/UserDetailModal";
import AddUserModal from "../../components/admin/AddUserModal";
import Modal from "../../components/Modal";
import ExpertsPanel from "../../components/admin/ExpertsPanel";
import ToursPanel from "../../components/admin/ToursPanel";
import IntegrationsPanel from "../../components/admin/IntegrationsPanel";
import PresenceDot, { PRESENCE_TEXT } from "../../components/admin/PresenceDot";
import { byAvailability, useAdminExperts } from "../../components/admin/useAdminExperts";
import RatingBadge from "../../components/RatingBadge";
import { formatLocation } from "../../lib/locations";

const TABS = ["Overview", "Analytics", "Estimates", "Users", "Experts", "Properties", "Tours", "Plans", "Inquiries", "Payments", "Conversations", "Integrations", "Newsletter"];
const theme = getRoleTheme("admin");

const paymentStatusStyles = {
  pending: "bg-amber-50 text-amber-700",
  completed: "bg-emerald-50 text-emerald-600",
  failed: "bg-red-50 text-red-600",
  refunded: "bg-slate-100 text-slate-500",
};

function pctChange(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export default function AdminDashboard() {
  const { token, user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.includes(searchParams.get("tab")) ? searchParams.get("tab") : "Overview";
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [estimates, setEstimates] = useState([]);
  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [updatingInquiryId, setUpdatingInquiryId] = useState(null);
  const [payments, setPayments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [viewingConversationId, setViewingConversationId] = useState(null);
  const [conversationDetail, setConversationDetail] = useState(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [properties, setProperties] = useState([]);
  const [plans, setPlans] = useState([]);
  const [experts, setExperts] = useState([]);
  const [updatingAssignId, setUpdatingAssignId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [assigningEstimateId, setAssigningEstimateId] = useState(null);
  const [estimateFilter, setEstimateFilter] = useState("attention"); // "attention" | "all"
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [updatingPaymentId, setUpdatingPaymentId] = useState(null);
  const [lastLoaded, setLastLoaded] = useState(null);
  const [tableQuery, setTableQuery] = useState("");
  const [tableChip, setTableChip] = useState("all");

  const [userSearch, setUserSearch] = useState(searchParams.get("search") || "");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [viewingUserId, setViewingUserId] = useState(null);
  const [addingUser, setAddingUser] = useState(false);

  const [editingProperty, setEditingProperty] = useState(null);
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [showPlanForm, setShowPlanForm] = useState(false);

  const [campaignForm, setCampaignForm] = useState({ subject: "", body: "" });
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignNotice, setCampaignNotice] = useState(null);

  function setTab(nextTab) {
    setTableQuery("");
    setTableChip("all");
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextTab === "Overview") next.delete("tab");
      else next.set("tab", nextTab);
      return next;
    });
  }

  useEffect(() => {
    setTableQuery("");
    setTableChip("all");
  }, [tab]);

  useEffect(() => {
    const fromUrl = searchParams.get("search");
    if (fromUrl && fromUrl !== userSearch) setUserSearch(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [statsData, analyticsData, estimatesData, usersData, subscribersData, campaignsData, paymentsData, propertiesData, plansData, inquiriesData, expertsData, conversationsData] =
        await Promise.all([
          api.adminStats(token),
          api.adminAnalytics(token),
          api.adminEstimates(token),
          api.adminUsers(token),
          api.adminNewsletter(token),
          api.adminNewsletterCampaigns(token),
          api.adminPayments(token),
          api.getProperties({}, token),
          api.getPlans(),
          api.adminPlanInquiries(token),
          api.getExperts(),
          api.adminListConversations(token),
        ]);
      setStats(statsData);
      setAnalytics(analyticsData);
      setEstimates(estimatesData);
      setUsers(usersData);
      setAllUsers(usersData);
      setSubscribers(subscribersData);
      setCampaigns(campaignsData);
      setPayments(paymentsData);
      setProperties(propertiesData);
      setPlans(plansData);
      setInquiries(inquiriesData);
      setExperts(expertsData);
      setConversations(conversationsData);
      setLastLoaded(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-run the Users query whenever the search/role filter changes (debounced).
  useEffect(() => {
    if (tab !== "Users" || !token) return;
    const t = setTimeout(() => {
      api
        .adminUsers(token, { search: userSearch || undefined, role: userRoleFilter })
        .then(setUsers)
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [userSearch, userRoleFilter, tab, token]);

  async function handleStatusChange(estimateId, status) {
    setUpdatingId(estimateId);
    try {
      const updated = await api.updateEstimateStatus(estimateId, status, token);
      setEstimates((prev) => prev.map((e) => (e.id === estimateId ? { ...e, status: updated.status } : e)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAssignEstimate(estimateId, expertId) {
    setAssigningEstimateId(estimateId);
    try {
      const result = await api.adminAssignEstimate(estimateId, expertId, token);
      setEstimates((prev) => prev.map((e) => (e.id === estimateId ? { ...e, assigned_expert_id: result.assigned_expert_id } : e)));
      setStats((s) => s && { ...s, awaitingAssignment: Math.max(0, (s.awaitingAssignment || 0) + (expertId ? -1 : 1)) });
    } catch (err) {
      alert(err.message);
    } finally {
      setAssigningEstimateId(null);
    }
  }

  async function handleRoleChange(userId, role) {
    setUpdatingUserId(userId);
    try {
      const updated = await api.updateUserRole(userId, role, token);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handlePlanChange(userId, plan) {
    setUpdatingUserId(userId);
    try {
      const updated = await api.updateUserPlan(userId, plan, token);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, plan: updated.plan, requested_plan: updated.requested_plan } : u))
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleSuspendToggle(user) {
    setUpdatingUserId(user.id);
    try {
      const updated = await api.setUserSuspended(user.id, !user.is_suspended, token);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_suspended: updated.is_suspended } : u)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleDeleteUser(user) {
    if (!confirm(`Permanently delete ${user.full_name}'s account? This can't be undone.`)) return;
    setUpdatingUserId(user.id);
    try {
      await api.deleteUser(user.id, token);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleViewConversation(id) {
    setViewingConversationId(id);
    setLoadingConversation(true);
    setConversationDetail(null);
    try {
      const detail = await api.adminGetConversation(id, token);
      setConversationDetail(detail);
    } catch (err) {
      alert(err.message);
      setViewingConversationId(null);
    } finally {
      setLoadingConversation(false);
    }
  }

  async function handlePaymentStatusChange(paymentId, status) {
    // Completing (or reversing) a purchase changes what the client can do
    // immediately, so make the person confirm they've actually checked the
    // money rather than trusting a stray click on the dropdown.
    const target = payments.find((p) => p.id === paymentId);
    const isPurchase = target && (target.purpose === "plan_upgrade" || target.purpose === "plan_license");
    if (isPurchase && status === "completed" && target.status !== "completed") {
      const ok = confirm(
        `Mark as completed?\n\nOnly do this once you've confirmed ${target.currency} ${Number(target.amount).toLocaleString()} really arrived` +
          ` (${(target.payment_method || "payment").replace(/_/g, " ")}).\n\nThe client's access unlocks immediately.`
      );
      if (!ok) return;
    } else if (isPurchase && target.status === "completed" && status !== "completed") {
      if (!confirm(`Change a completed payment to "${status}"?\n\nThis will take the client's access away again.`)) return;
    }
    setUpdatingPaymentId(paymentId);
    try {
      const updated = await api.updatePaymentStatus(paymentId, status, token);
      setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, status: updated.status } : p)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingPaymentId(null);
    }
  }

  function handlePropertySaved(saved, wasEdit) {
    setProperties((prev) => (wasEdit ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]));
    setShowPropertyForm(false);
    setEditingProperty(null);
  }

  async function handleDeleteProperty(property) {
    if (!confirm(`Delete "${property.title}"? This can't be undone.`)) return;
    try {
      await api.adminDeleteProperty(property.id, token);
      setProperties((prev) => prev.filter((p) => p.id !== property.id));
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleApproveProperty(property) {
    try {
      const updated = await api.adminApproveProperty(property.id, token);
      setProperties((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      alert(err.message);
    }
  }

  function handlePlanSaved(saved, wasEdit) {
    setPlans((prev) => (wasEdit ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]));
    setShowPlanForm(false);
    setEditingPlan(null);
  }

  async function handleDeletePlan(plan) {
    if (!confirm(`Delete "${plan.title}"? This can't be undone.`)) return;
    try {
      await api.adminDeletePlan(plan.id, token);
      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleInquiryStatusChange(inquiryId, status) {
    setUpdatingInquiryId(inquiryId);
    try {
      const updated = await api.updatePlanInquiryStatus(inquiryId, status, token);
      setInquiries((prev) => prev.map((i) => (i.id === inquiryId ? { ...i, status: updated.status } : i)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingInquiryId(null);
    }
  }

  async function handleAssignInquiry(inquiryId, expertId) {
    setUpdatingAssignId(inquiryId);
    try {
      const updated = await api.assignPlanInquiry(inquiryId, expertId, token);
      setInquiries((prev) =>
        prev.map((i) => (i.id === inquiryId ? { ...i, assigned_expert_id: updated.assigned_expert_id } : i))
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingAssignId(null);
    }
  }

  async function handleSendCampaign(e) {
    e.preventDefault();
    setSendingCampaign(true);
    setCampaignNotice(null);
    try {
      const campaign = await api.sendNewsletterCampaign(campaignForm, token);
      setCampaigns((prev) => [campaign, ...prev]);
      setCampaignNotice(`Sent to ${campaign.sent_count} subscriber${campaign.sent_count === 1 ? "" : "s"}.`);
      setCampaignForm({ subject: "", body: "" });
    } catch (err) {
      setCampaignNotice(err.message);
    } finally {
      setSendingCampaign(false);
    }
  }

  // Real trend indicators derived from the analytics windows - week-over-week
  // for estimate volume, month-over-month for new users.
  const trends = useMemo(() => {
    if (!analytics) return {};
    const weeks = analytics.weeklyEstimates;
    const estimateTrend = weeks?.length >= 2 ? pctChange(weeks.at(-1).count, weeks.at(-2).count) : null;

    const months = analytics.monthlyUserGrowth;
    const totalFor = (m) => (m ? m.clients + m.experts : 0);
    const userTrend =
      months?.length >= 2 ? pctChange(totalFor(months.at(-1)), totalFor(months.at(-2))) : null;

    return { estimateTrend, userTrend };
  }, [analytics]);

  // Search and filter chips shared by the table tabs.
  const has = (q, ...vals) => !q.trim() || vals.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const fProperties = useMemo(
    () => properties.filter((p) => has(tableQuery, p.title, formatLocation(p)) && (tableChip !== "pending" || p.is_approved === false)),
    [properties, tableQuery, tableChip]
  );
  const fPlans = useMemo(() => plans.filter((p) => has(tableQuery, p.title)), [plans, tableQuery]);
  const fInquiries = useMemo(
    () => inquiries.filter((i) => has(tableQuery, i.full_name, i.email, i.Plan?.title) && (tableChip === "all" || i.status === tableChip)),
    [inquiries, tableQuery, tableChip]
  );
  const fPayments = useMemo(
    () => payments.filter((p) => has(tableQuery, p.payer?.full_name, p.payer?.email, p.provider_reference, p.notes) && (tableChip === "all" || p.status === tableChip)),
    [payments, tableQuery, tableChip]
  );
  const fSubscribers = useMemo(() => subscribers.filter((s) => has(tableQuery, s.email)), [subscribers, tableQuery]);

  const fmtShort = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v);

  // Everything the Overview and Payments charts show is worked out here from
  // the data already loaded - nothing extra is fetched.
  const overview = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString(undefined, { month: "short" }), revenue: 0, payments: 0 };
    });
    for (const p of payments) {
      const d = new Date(p.created_at);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) {
        m.payments += 1;
        if (p.status === "completed") m.revenue += Number(p.amount) || 0;
      }
    }
    const count = (list, fn) => list.filter(fn).length;
    const roleLabel = { client: "Clients", expert: "Experts", property_owner: "Property owners", admin: "Admins" };
    const roleColor = { client: CHART.navy, expert: CHART.amber, property_owner: CHART.mid, admin: CHART.light };
    const usersByRole = Object.keys(roleLabel)
      .map((r) => ({ label: roleLabel[r], value: count(allUsers, (u) => u.role === r), color: roleColor[r] }))
      .filter((d) => d.value > 0);
    const payLabel = { completed: "Completed", pending: "Pending", failed: "Failed", refunded: "Refunded" };
    const payColor = { completed: CHART.navy, pending: CHART.amber, failed: "#dc2626", refunded: CHART.light };
    const paymentsByStatus = Object.keys(payLabel)
      .map((s) => ({ label: payLabel[s], value: count(payments, (p) => p.status === s), color: payColor[s] }))
      .filter((d) => d.value > 0);
    const stLabel = { draft: "Needs analysis", ai_generated: "Awaiting expert", under_review: "In review", verified: "Verified" };
    const stColor = { draft: CHART.light, ai_generated: CHART.mid, under_review: CHART.amber, verified: CHART.navy };
    const estimatesByStatus = Object.keys(stLabel)
      .map((s) => ({ label: stLabel[s], value: count(estimates, (e) => e.status === s), color: stColor[s] }))
      .filter((d) => d.value > 0);
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const userSpark = (analytics?.monthlyUserGrowth || []).map((m) => Object.entries(m).reduce((n, [k, v]) => (k === "label" ? n : n + (Number(v) || 0)), 0));
    return {
      revenueSeries: months,
      totalRevenue: months.reduce((n, m) => n + m.revenue, 0),
      usersByRole,
      paymentsByStatus,
      estimatesByStatus,
      rings: {
        experts: pct(stats?.verifiedExpertCount || 0, stats?.expertCount || 0),
        estimates: pct(count(estimates, (e) => e.status === "verified"), estimates.length),
        payments: pct(count(payments, (p) => p.status === "completed"), payments.length),
        emails: pct(count(allUsers, (u) => u.email_verified), allUsers.length),
      },
      userSpark,
      estimateSpark: (analytics?.weeklyEstimates || []).map((w) => w.count),
      revenueSpark: months.map((m) => m.revenue),
      latestEstimates: [...estimates].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6),
      latestPayments: [...payments].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5),
      openInquiries: count(inquiries, (i) => i.status === "new"),
    };
  }, [payments, allUsers, estimates, inquiries, stats, analytics]);

  const attention = [
    { count: stats?.awaitingAssignment || 0, label: "Estimates need an expert", hint: "Clients are waiting", tab: "Estimates" },
    { count: payments.filter((p) => p.status === "pending").length, label: "Payments pending", hint: "Confirm or reject", tab: "Payments" },
    { count: overview.openInquiries, label: "New plan inquiries", hint: "Assign an expert", tab: "Inquiries" },
    { count: experts.filter((e) => !e.is_verified).length, label: "Experts to verify", hint: "Review their profiles", tab: "Experts" },
    { count: properties.filter((p) => p.is_approved === false).length, label: "Listings to approve", hint: "Awaiting your approval", tab: "Properties" },
  ].filter((a) => a.count > 0);

  const D = (v) => (v ? new Date(v).toLocaleDateString() : "");
  const exportConfig = useMemo(() => {
    const configs = {
      Overview: {
        name: "platform-summary",
        title: "Platform summary",
        columns: [
          { header: "Measure", value: (r) => r[0] },
          { header: "Value", value: (r) => r[1] },
        ],
        rows: stats
          ? [
              ["Total users", stats.userCount],
              ["Properties", stats.propertyCount],
              ["Experts", stats.expertCount],
              ["Verified experts", stats.verifiedExpertCount ?? 0],
              ["Building plans", stats.planCount],
              ["Estimates", stats.estimateCount],
              ["Estimates waiting for an expert", stats.awaitingAssignment ?? 0],
              ["Newsletter subscribers", stats.subscriberCount],
              ["Revenue, last 6 months (RWF)", overview.totalRevenue],
              ["Total revenue, completed (RWF)", analytics?.totalRevenue ?? ""],
            ]
          : [],
      },
      Estimates: {
        name: "estimates",
        title: "Estimates",
        columns: [
          { header: "Project", value: (e) => e.project_name },
          { header: "Client", value: (e) => e.User?.full_name || "Guest" },
          { header: "Type", value: (e) => e.project_type },
          { header: "Status", value: (e) => e.status },
          { header: "Priority", value: (e) => (e.priority ? "Yes" : "") },
          { header: "Drawings", value: (e) => (e.drawings_requested ? "Yes" : "") },
          { header: "Submitted", value: (e) => D(e.created_at) },
        ],
        rows: estimates,
      },
      Users: {
        name: "users",
        title: "Users",
        columns: [
          { header: "Name", value: (u) => u.full_name },
          { header: "Email", value: (u) => u.email },
          { header: "Role", value: (u) => u.role },
          { header: "Plan", value: (u) => u.plan },
          { header: "Email verified", value: (u) => (u.email_verified ? "Yes" : "No") },
          { header: "Suspended", value: (u) => (u.is_suspended ? "Yes" : "") },
          { header: "Joined", value: (u) => D(u.created_at) },
        ],
        rows: users,
      },
      Properties: {
        name: "properties",
        title: "Properties",
        columns: [
          { header: "Title", value: (p) => p.title },
          { header: "Location", value: (p) => formatLocation(p) },
          { header: "Price", value: (p) => `${p.currency || ""} ${Number(p.price).toLocaleString()}` },
          { header: "Status", value: (p) => p.status },
          { header: "Approved", value: (p) => (p.is_approved === false ? "No" : "Yes") },
          { header: "Views", value: (p) => p.view_count },
        ],
        rows: fProperties,
      },
      Plans: {
        name: "building-plans",
        title: "Building plans",
        columns: [
          { header: "Title", value: (p) => p.title },
          { header: "Price", value: (p) => `${p.currency || ""} ${Number(p.price).toLocaleString()}` },
          { header: "Rating", value: (p) => p.rating || "" },
          { header: "Reviews", value: (p) => p.review_count },
          { header: "Views", value: (p) => p.view_count },
        ],
        rows: fPlans,
      },
      Inquiries: {
        name: "plan-inquiries",
        title: "Plan inquiries",
        columns: [
          { header: "Name", value: (i) => i.full_name },
          { header: "Plan", value: (i) => i.Plan?.title || "" },
          { header: "Email", value: (i) => i.email },
          { header: "WhatsApp", value: (i) => i.whatsapp },
          { header: "Message", value: (i) => i.message || "" },
          { header: "Status", value: (i) => i.status },
          { header: "Date", value: (i) => D(i.created_at) },
        ],
        rows: fInquiries,
      },
      Payments: {
        name: "payments",
        title: "Payments",
        columns: [
          { header: "Payer", value: (p) => p.payer?.full_name || "" },
          { header: "Email", value: (p) => p.payer?.email || "" },
          { header: "For", value: (p) => p.notes || (p.purpose || "").replace(/_/g, " ") },
          { header: "Method", value: (p) => (p.payment_method || "").replace(/_/g, " ") },
          { header: "Reference", value: (p) => p.provider_reference || "" },
          { header: "Currency", value: (p) => p.currency },
          { header: "Amount", value: (p) => Number(p.amount) },
          { header: "Status", value: (p) => p.status },
          { header: "Date", value: (p) => D(p.created_at) },
        ],
        rows: fPayments,
      },
      Newsletter: {
        name: "newsletter-subscribers",
        title: "Newsletter subscribers",
        columns: [
          { header: "Email", value: (s) => s.email },
          { header: "Subscribed", value: (s) => D(s.subscribed_at) },
          { header: "Status", value: (s) => (s.is_active ? "Active" : "Unsubscribed") },
        ],
        rows: fSubscribers,
      },
    };
    return configs[tab] || null;
  }, [tab, stats, analytics, estimates, users, fProperties, fPlans, fInquiries, fPayments, fSubscribers, overview.totalRevenue]);

  const statCards = stats
    ? [
        { icon: Users, label: "Total Users", value: stats.userCount, trend: trends.userTrend },
        { icon: Building2, label: "Properties", value: stats.propertyCount },
        { icon: HardHat, label: `Experts (${stats.verifiedExpertCount ?? 0} verified)`, value: stats.expertCount },
        { icon: FileText, label: "Building Plans", value: stats.planCount },
        { icon: Calculator, label: "Estimates", value: stats.estimateCount, trend: trends.estimateTrend },
        { icon: Mail, label: "Newsletter Subscribers", value: stats.subscriberCount },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <Seo noindex title="Admin Dashboard" description="CivilBridge admin dashboard." path="/admin" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">{tab === "Overview" ? "Platform overview" : tab}</h1>
          {tab === "Overview" && (
            <p className="mt-1 text-slate-500">Real-time insights for CivilBridge operations across Rwanda.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {exportConfig && !loading && <ExportMenu {...exportConfig} />}
        {lastLoaded && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              System Live
            </span>
            <span className="text-xs text-slate-400">Last update: {formatRelativeTime(lastLoaded)}</span>
          </div>
        )}
        </div>
      </div>

      {!loading && ["Properties", "Plans", "Inquiries", "Payments", "Newsletter"].includes(tab) && (
        <div className="mt-6">
          <TableToolbar
            search={tableQuery}
            onSearch={setTableQuery}
            placeholder={{ Properties: "Search properties", Plans: "Search plans", Inquiries: "Search inquiries", Payments: "Search payer or reference", Newsletter: "Search subscribers" }[tab]}
            active={tableChip}
            onChip={setTableChip}
            chips={
              tab === "Payments"
                ? ["all", "pending", "completed", "failed", "refunded"].map((v) => ({ value: v, label: v === "all" ? "All" : v[0].toUpperCase() + v.slice(1), count: v === "all" ? payments.length : payments.filter((p) => p.status === v).length }))
                : tab === "Inquiries"
                  ? ["all", "new", "contacted", "closed"].map((v) => ({ value: v, label: v === "all" ? "All" : v[0].toUpperCase() + v.slice(1), count: v === "all" ? inquiries.length : inquiries.filter((i) => i.status === v).length }))
                  : tab === "Properties"
                    ? [{ value: "all", label: "All", count: properties.length }, { value: "pending", label: "Awaiting approval", count: properties.filter((p) => p.is_approved === false).length }]
                    : undefined
            }
          />
        </div>
      )}

      {loading && (
        <div className="mt-6">
          <DashSkeleton />
        </div>
      )}
      {error && <p className="mt-8 text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="mt-6">
          {tab === "Overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                <Panel title="Needs your attention" subtitle={attention.length ? `${attention.length} thing${attention.length === 1 ? "" : "s"} waiting` : "Nothing is waiting"} className="min-w-0 lg:col-span-2">
                  {attention.length ? (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {attention.map((a) => (
                        <li key={a.label}>
                          <button
                            type="button"
                            onClick={() => setTab(a.tab)}
                            className="group flex w-full items-center gap-3 rounded-md border border-slate-200 p-3 text-left transition-colors hover:border-ink-700"
                          >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-accent-500 text-lg font-extrabold text-ink-900">{a.count}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-ink-900">{a.label}</span>
                              <span className="block text-xs text-slate-500">{a.hint}</span>
                            </span>
                            <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-ink-700" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-slate-500">
                      <ShieldCheck className="h-5 w-5 text-emerald-600" /> You're all caught up. Estimates, payments, inquiries, experts and listings are all handled.
                    </p>
                  )}
                </Panel>
                <QuickActions
                  actions={[
                    { icon: Calculator, label: "Assign estimates", onClick: () => setTab("Estimates") },
                    { icon: Building2, label: "Add property", onClick: () => { setTab("Properties"); setEditingProperty(null); setShowPropertyForm(true); } },
                    { icon: FileText, label: "Add plan", onClick: () => { setTab("Plans"); setEditingPlan(null); setShowPlanForm(true); } },
                    { icon: Mail, label: "Send newsletter", onClick: () => setTab("Newsletter") },
                  ]}
                />
              </div>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key numbers">
                <StatCard icon={Users} label="Total users" value={stats?.userCount ?? 0} delta={trends.userTrend} deltaSuffix="%" hint="vs previous month" tone="navy" spark={overview.userSpark} />
                <StatCard icon={Calculator} label="Estimates" value={stats?.estimateCount ?? 0} delta={trends.estimateTrend} deltaSuffix="%" hint="vs previous week" tone="amber" spark={overview.estimateSpark} />
                <StatCard icon={Wallet} label="Revenue, 6 months (RWF)" value={overview.totalRevenue.toLocaleString()} hint="Completed payments" tone="green" spark={overview.revenueSpark} />
                <StatCard icon={HardHat} label="Experts" value={stats?.expertCount ?? 0} hint={`${stats?.verifiedExpertCount ?? 0} verified`} tone="blue" />
              </section>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="More numbers">
                <StatCard icon={Building2} label="Properties" value={stats?.propertyCount ?? 0} tone="navy" />
                <StatCard icon={FileText} label="Building plans" value={stats?.planCount ?? 0} tone="navy" />
                <StatCard icon={LifeBuoy} label="New plan inquiries" value={overview.openInquiries} tone="amber" />
                <StatCard icon={Mail} label="Newsletter subscribers" value={stats?.subscriberCount ?? 0} tone="blue" />
              </section>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel title="Revenue" subtitle="Completed payments per month, RWF" className="min-w-0 lg:col-span-2">
                  <AreaTrend
                    data={overview.revenueSeries}
                    series={[{ key: "revenue", label: "Revenue (RWF)", color: CHART.navy }]}
                    format={fmtShort}
                  />
                </Panel>
                <Panel title="Users by role" className="min-w-0">
                  {overview.usersByRole.length ? <Donut data={overview.usersByRole} centerLabel="Users" /> : <p className="text-sm text-slate-400">No users yet.</p>}
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {analytics && (
                  <Panel title="Estimate volume" subtitle="Last 4 weeks" className="min-w-0">
                    <TrendBars data={analytics.weeklyEstimates} series={[{ key: "count", label: "Estimates", color: CHART.navy }]} height={220} />
                  </Panel>
                )}
                <Panel title="Platform health" subtitle="Share of records in good standing" className="min-w-0">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                    <Ring value={overview.rings.experts} label="Experts verified" color={CHART.navy} size={96} />
                    <Ring value={overview.rings.estimates} label="Estimates verified" color={CHART.amber} size={96} />
                    <Ring value={overview.rings.payments} label="Payments completed" color={CHART.mid} size={96} />
                    <Ring value={overview.rings.emails} label="Emails verified" color="#059669" size={96} />
                  </div>
                </Panel>
                <Panel title="Estimates by status" className="min-w-0">
                  {overview.estimatesByStatus.length ? <Donut data={overview.estimatesByStatus} centerLabel="Estimates" /> : <p className="text-sm text-slate-400">No estimates yet.</p>}
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel
                  title="Latest estimates"
                  bodyClassName=""
                  className="min-w-0 lg:col-span-2"
                  action={<button type="button" onClick={() => setTab("Estimates")} className="text-sm font-semibold text-ink-700 hover:underline">View all</button>}
                >
                  {overview.latestEstimates.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-left text-sm">
                        <thead className="bg-concrete-50 text-xs font-semibold text-slate-500">
                          <tr>
                            <th className="px-5 py-3">Project</th>
                            <th className="px-5 py-3">Client</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3">Submitted</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.latestEstimates.map((e) => (
                            <tr key={e.id} className="border-t border-slate-100">
                              <td className="px-5 py-3 font-semibold text-ink-900">{e.project_name}</td>
                              <td className="px-5 py-3 text-slate-500">{e.User?.full_name || "Guest"}</td>
                              <td className="px-5 py-3 text-slate-600">{{ draft: "Needs analysis", ai_generated: "Awaiting expert", under_review: "In review", verified: "Verified" }[e.status] || e.status}</td>
                              <td className="px-5 py-3 text-slate-400">{new Date(e.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="p-5 text-sm text-slate-400">No estimates yet.</p>
                  )}
                </Panel>
                <Panel
                  title="Latest payments"
                  className="min-w-0"
                  action={<button type="button" onClick={() => setTab("Payments")} className="text-sm font-semibold text-ink-700 hover:underline">View all</button>}
                >
                  {overview.latestPayments.length ? (
                    <ul className="space-y-4">
                      {overview.latestPayments.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink-900">{p.payer?.full_name || "Unknown payer"}</span>
                            <span className="block text-xs capitalize text-slate-400">
                              {(p.purpose || "").replace(/_/g, " ")} - {new Date(p.created_at).toLocaleDateString()}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-sm font-bold text-ink-900">{p.currency} {Number(p.amount).toLocaleString()}</span>
                            <span className={`inline-block rounded-sm px-1.5 py-0.5 text-xs font-semibold capitalize ${paymentStatusStyles[p.status]}`}>{p.status}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-400">No payments yet.</p>
                  )}
                </Panel>
              </div>

              {analytics && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <Leaderboard
                    title="Top rated experts"
                    items={analytics.topExperts}
                    render={(e) => (
                      <>
                        <p className="font-semibold text-ink-900">{e.full_name}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{e.specialty}</p>
                      </>
                    )}
                    metric={(e) => <RatingBadge variant="compact" rating={e.rating} reviewCount={e.review_count} emptyLabel="No reviews" />}
                  />
                  <Leaderboard
                    title="Most viewed properties"
                    items={analytics.topProperties}
                    render={(p) => (
                      <>
                        <p className="font-semibold text-ink-900">{p.title}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{formatLocation(p)}</p>
                      </>
                    )}
                    metric={(p) => (
                      <span className="flex items-center gap-1 text-sm font-semibold text-ink-700">
                        <Eye className="h-3.5 w-3.5" /> {p.view_count}
                      </span>
                    )}
                  />
                </div>
              )}
            </div>
          )}

          {tab === "Analytics" && analytics && (
            <div className="space-y-6">
              <p className="text-sm text-slate-500">
                Usage across every core section of the platform, and what's getting the most
                attention right now.
              </p>

              <div className="rounded-md border border-slate-200 p-6">
                <p className="font-bold text-ink-900">Feature Usage - Marketplace, Experts, Plans, Estimator, AI Studio</p>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.featureUsage}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} width={24} />
                      <Tooltip cursor={{ fill: "#f8fafc" }} />
                      <Bar dataKey="value" name="Records" fill="#0c2d6b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <Leaderboard
                  title="Most Viewed Properties"
                  items={analytics.topProperties}
                  render={(p) => (
                    <>
                      <p className="font-semibold text-ink-900">{p.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{formatLocation(p)}</p>
                    </>
                  )}
                  metric={(p) => (
                    <span className={`flex items-center gap-1 text-sm font-semibold ${theme.text}`}>
                      <Eye className="h-3.5 w-3.5" /> {p.view_count}
                    </span>
                  )}
                />
                <Leaderboard
                  title="Top Rated Experts"
                  items={analytics.topExperts}
                  render={(e) => (
                    <>
                      <p className="font-semibold text-ink-900">{e.full_name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{e.specialty}</p>
                    </>
                  )}
                  metric={(e) => (
                    <span className={`text-sm font-semibold ${theme.text}`}>
                      <RatingBadge variant="compact" rating={e.rating} reviewCount={e.review_count} emptyLabel="No reviews" />
                    </span>
                  )}
                />
                <Leaderboard
                  title="Most Viewed Plans"
                  items={analytics.topPlans}
                  render={(p) => (
                    <>
                      <p className="font-semibold text-ink-900">{p.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <RatingBadge variant="compact" rating={p.rating} reviewCount={p.review_count} emptyLabel="No reviews" />
                      </p>
                    </>
                  )}
                  metric={(p) => (
                    <span className={`flex items-center gap-1 text-sm font-semibold ${theme.text}`}>
                      <Eye className="h-3.5 w-3.5" /> {p.view_count}
                    </span>
                  )}
                />
              </div>
            </div>
          )}

          {tab === "Estimates" && (
            <EstimatesTab
              estimates={estimates}
              onPatch={(id, patch) => setEstimates((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)))}
              filter={estimateFilter}
              onFilter={setEstimateFilter}
              updatingId={updatingId}
              assigningId={assigningEstimateId}
              onStatusChange={handleStatusChange}
              onAssign={handleAssignEstimate}
            />
          )}

          {tab === "Users" && (
            <div>
              <div className="mb-4 flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                >
                  <option value="all">All Roles</option>
                  <option value="client">Client</option>
                  <option value="expert">Expert</option>
                  <option value="property_owner">Property Owner</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="button"
                  onClick={() => setAddingUser(true)}
                  className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-accent-400"
                >
                  <UserPlus className="h-4 w-4" /> Add user
                </button>
              </div>

              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">{u.full_name}</td>
                        <td className="px-4 py-3 text-slate-500">{u.email}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                u.email_verified ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {u.email_verified ? "Verified" : "Unverified"}
                            </span>
                            {u.is_suspended && (
                              <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
                                Suspended
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            disabled={updatingUserId === u.id}
                            onChange={(ev) => handleRoleChange(u.id, ev.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs capitalize focus:border-brand-400 focus:outline-none"
                          >
                            <option value="client">Client</option>
                            <option value="expert">Expert</option>
                            <option value="property_owner">Property Owner</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.plan}
                            disabled={updatingUserId === u.id}
                            onChange={(ev) => handlePlanChange(u.id, ev.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs capitalize focus:border-brand-400 focus:outline-none"
                          >
                            <option value="starter">Starter</option>
                            <option value="professional">Professional</option>
                            <option value="business">Business</option>
                          </select>
                          {u.requested_plan && (
                            <span
                              title={`Requested upgrade to ${u.requested_plan}`}
                              className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-600"
                            >
                              <Clock className="h-3 w-3" /> Wants {u.requested_plan}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingUserId(u.id)}
                              title="View details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSuspendToggle(u)}
                              disabled={updatingUserId === u.id}
                              title={u.is_suspended ? "Unsuspend" : "Suspend"}
                              className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            >
                              {u.is_suspended ? <CheckCircle2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                            </button>
                            {u.id !== currentUser?.id && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                disabled={updatingUserId === u.id}
                                title="Delete account"
                                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!users.length && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No users match your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Experts" && <ExpertsPanel />}
          {tab === "Tours" && <ToursPanel />}
          {tab === "Integrations" && <IntegrationsPanel />}

          {tab === "Properties" && (
            <div>
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(null);
                    setShowPropertyForm(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-md active:translate-y-0"
                >
                  <Plus className="h-4 w-4" /> Add Property
                </button>
              </div>
              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Views</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fProperties.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">
                          {p.title}
                          {!p.is_approved && (
                            <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                              Pending Approval
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{formatLocation(p)}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.currency} {Number(p.price).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-500">{p.status}</td>
                        <td className="px-4 py-3 text-slate-400">{p.view_count}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {!p.is_approved && (
                              <button
                                type="button"
                                onClick={() => handleApproveProperty(p)}
                                title="Approve"
                                className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProperty(p);
                                setShowPropertyForm(true);
                              }}
                              title="Edit"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProperty(p)}
                              title="Delete"
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!properties.length && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No properties yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Plans" && (
            <div>
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPlan(null);
                    setShowPlanForm(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-md active:translate-y-0"
                >
                  <Plus className="h-4 w-4" /> Add Plan
                </button>
              </div>
              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Rating</th>
                      <th className="px-4 py-3">Views</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fPlans.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">{p.title}</td>
                        <td className="px-4 py-3 text-slate-500">{formatLocation(p)}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.currency} {Number(p.price).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          <RatingBadge variant="compact" rating={p.rating} reviewCount={p.review_count} emptyLabel="-" />
                        </td>
                        <td className="px-4 py-3 text-slate-400">{p.view_count}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlan(p);
                                setShowPlanForm(true);
                              }}
                              title="Edit"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlan(p)}
                              title="Delete"
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!plans.length && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No plans yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Inquiries" && (
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {fInquiries.map((i) => (
                    <tr key={i.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 font-semibold text-ink-900">{i.full_name}</td>
                      <td className="px-4 py-3 text-slate-500">{i.Plan?.title || "—"}</td>
                      <td className="px-4 py-3 text-slate-500">{i.email}</td>
                      <td className="px-4 py-3 text-slate-500">
                        <a
                          href={`https://wa.me/${i.whatsapp.replace(/[^\d]/g, "")}`}
                          className="text-brand-500 hover:underline"
                        >
                          {i.whatsapp}
                        </a>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-500" title={i.message || ""}>
                        {i.message || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={i.status}
                          disabled={updatingInquiryId === i.id}
                          onChange={(ev) => handleInquiryStatusChange(i.id, ev.target.value)}
                          className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs capitalize focus:border-brand-400 focus:outline-none"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={i.assigned_expert_id || ""}
                          disabled={updatingAssignId === i.id}
                          onChange={(ev) => handleAssignInquiry(i.id, ev.target.value || null)}
                          className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                        >
                          <option value="">Unassigned</option>
                          {experts.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.full_name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{new Date(i.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {!inquiries.length && (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                        No "Talk to an Expert" requests yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Payments" && analytics && (
            <div className="space-y-6">
              <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                No payment gateway is connected yet - these are pending/manually-reconciled
                records, not real charges. See the README for how to connect Flutterwave.
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-md border border-slate-200 p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-3xl font-extrabold text-ink-900">
                    RWF {analytics.totalRevenue.toLocaleString()}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">Total Revenue (Completed)</p>
                </div>
                <div className="rounded-md border border-slate-200 p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Clock className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-3xl font-extrabold text-ink-900">{analytics.pendingPaymentsCount}</p>
                  <p className="mt-1 text-sm text-slate-500">Pending Payments</p>
                </div>
                <div className="rounded-md border border-slate-200 p-6">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${theme.iconChip}`}>
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-3xl font-extrabold text-ink-900">{payments.length}</p>
                  <p className="mt-1 text-sm text-slate-500">Total Transactions</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel title="Revenue" subtitle="Completed payments per month, RWF" className="min-w-0 lg:col-span-2">
                  <AreaTrend data={overview.revenueSeries} series={[{ key: "revenue", label: "Revenue (RWF)", color: CHART.navy }]} format={fmtShort} height={220} />
                </Panel>
                <Panel title="Payments by status" className="min-w-0">
                  {overview.paymentsByStatus.length ? <Donut data={overview.paymentsByStatus} centerLabel="Payments" /> : <p className="text-sm text-slate-400">No payments yet.</p>}
                </Panel>
              </div>

              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Payer</th>
                      <th className="px-4 py-3">For</th>
                      <th className="px-4 py-3">Method / Reference</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fPayments.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">
                          {p.payer?.full_name || "—"}
                          {p.payer?.email && <span className="block text-xs font-normal text-slate-400">{p.payer.email}</span>}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.notes || <span className="capitalize">{p.purpose.replace(/_/g, " ")}</span>}
                          {(p.purpose === "plan_upgrade" || p.purpose === "plan_license") && (
                            <span className="block text-xs text-ink-700">Unlocks automatically when completed</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          <span className="capitalize">{p.payment_method ? p.payment_method.replace(/_/g, " ") : "—"}</span>
                          {p.provider_reference && <span className="block text-xs text-slate-400">Ref: {p.provider_reference}</span>}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.currency} {Number(p.amount).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={p.status}
                            disabled={updatingPaymentId === p.id}
                            onChange={(ev) => handlePaymentStatusChange(p.id, ev.target.value)}
                            className={`rounded-lg border-0 px-2 py-1.5 text-xs font-semibold capitalize focus:outline-none ${paymentStatusStyles[p.status]}`}
                          >
                            <option value="pending">Pending</option>
                            <option value="completed">Completed</option>
                            <option value="failed">Failed</option>
                            <option value="refunded">Refunded</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-slate-400">{new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {!payments.length && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                          No payments yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Conversations" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                Read-only visibility into direct conversations between clients, experts, and property owners -
                for policy and compliance oversight, not for participating.
              </p>
              <div className="overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Participants</th>
                      <th className="px-4 py-3">Last Message</th>
                      <th className="px-4 py-3">Messages</th>
                      <th className="px-4 py-3">Updated</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {conversations.map((c) => (
                      <tr key={c.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-semibold text-ink-900">
                          {c.userA?.full_name || "Deleted user"} <span className="font-normal text-slate-400">&harr;</span>{" "}
                          {c.userB?.full_name || "Deleted user"}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-slate-500">{c.lastMessage || "—"}</td>
                        <td className="px-4 py-3 text-slate-500">{c.messageCount}</td>
                        <td className="px-4 py-3 text-slate-400">{new Date(c.updatedAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleViewConversation(c.id)}
                            className={`rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 ${theme.text}`}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!conversations.length && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                          No conversations yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Newsletter" && (
            <div className="space-y-8">
              <div className="rounded-md border border-slate-200 p-6">
                <p className="font-bold text-ink-900">Compose Newsletter</p>
                <p className="mt-1 text-sm text-slate-500">
                  Sends to all {stats?.subscriberCount || 0} active subscribers.
                </p>
                {campaignNotice && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{campaignNotice}</p>
                )}
                <form onSubmit={handleSendCampaign} className="mt-4 space-y-3">
                  <input
                    required
                    placeholder="Subject"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                    value={campaignForm.subject}
                    onChange={(e) => setCampaignForm({ ...campaignForm, subject: e.target.value })}
                  />
                  <textarea
                    required
                    rows={5}
                    placeholder="Write your update..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                    value={campaignForm.body}
                    onChange={(e) => setCampaignForm({ ...campaignForm, body: e.target.value })}
                  />
                  <button
                    disabled={sendingCampaign}
                    className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition-[background-color,opacity,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-md active:translate-y-0 disabled:opacity-60"
                  >
                    {sendingCampaign ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {sendingCampaign ? "Sending…" : "Send Newsletter"}
                  </button>
                </form>
              </div>

              {campaigns.length > 0 && (
                <div>
                  <p className="font-bold text-ink-900">Past Campaigns</p>
                  <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Sent To</th>
                          <th className="px-4 py-3">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {campaigns.map((c) => (
                          <tr key={c.id} className="border-t border-slate-100">
                            <td className="px-4 py-3 font-semibold text-ink-900">{c.subject}</td>
                            <td className="px-4 py-3 text-slate-500">{c.sent_count} subscribers</td>
                            <td className="px-4 py-3 text-slate-400">{new Date(c.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <p className="font-bold text-ink-900">Subscribers</p>
                <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Subscribed</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fSubscribers.map((s) => (
                        <tr key={s.id} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-semibold text-ink-900">{s.email}</td>
                          <td className="px-4 py-3 text-slate-500">
                            {new Date(s.subscribed_at).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                s.is_active ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {s.is_active ? "Active" : "Unsubscribed"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {!subscribers.length && (
                        <tr>
                          <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                            No subscribers yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showPropertyForm && (
        <PropertyFormModal
          property={editingProperty}
          onClose={() => {
            setShowPropertyForm(false);
            setEditingProperty(null);
          }}
          onSaved={handlePropertySaved}
        />
      )}
      {showPlanForm && (
        <PlanFormModal
          plan={editingPlan}
          onClose={() => {
            setShowPlanForm(false);
            setEditingPlan(null);
          }}
          onSaved={handlePlanSaved}
        />
      )}
      {addingUser && (
        <AddUserModal
          onClose={() => setAddingUser(false)}
          onCreated={(u) => {
            setUsers((prev) => [u, ...prev]);
            setAllUsers((prev) => [u, ...prev]);
            setStats((prev) => (prev ? { ...prev, userCount: (prev.userCount ?? 0) + 1 } : prev));
          }}
        />
      )}
      {viewingUserId && <UserDetailModal userId={viewingUserId} onClose={() => setViewingUserId(null)} />}

      {viewingConversationId && (
        <Modal
          title={
            conversationDetail
              ? `${conversationDetail.userA?.full_name || "Deleted user"} & ${conversationDetail.userB?.full_name || "Deleted user"}`
              : "Conversation"
          }
          onClose={() => setViewingConversationId(null)}
        >
          {loadingConversation ? (
            <div className="flex items-center justify-center py-10 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : conversationDetail ? (
            <div className="max-h-[60vh] space-y-3 overflow-y-auto">
              {conversationDetail.messages.map((m) => {
                const isA = m.sender_id === conversationDetail.userA?.id;
                const sender = isA ? conversationDetail.userA : conversationDetail.userB;
                return (
                  <div key={m.id} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      {sender?.full_name || "Deleted user"} ({sender?.role || "unknown"}) ·{" "}
                      {new Date(m.created_at).toLocaleString()}
                    </p>
                    <p className="mt-1 text-sm text-ink-900">{m.content}</p>
                  </div>
                );
              })}
              {!conversationDetail.messages.length && (
                <p className="py-6 text-center text-sm text-slate-400">No messages in this conversation yet.</p>
              )}
            </div>
          ) : null}
        </Modal>
      )}
    </div>
  );
}

function Leaderboard({ title, items, render, metric }) {
  return (
    <div className="rounded-md border border-slate-200 p-6">
      <p className="font-bold text-ink-900">{title}</p>
      {items?.length ? (
        <ol className="mt-4 space-y-3">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                  {i + 1}
                </span>
                <div className="min-w-0">{render(item)}</div>
              </div>
              {metric(item)}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-slate-400">No data yet.</p>
      )}
    </div>
  );
}

// Estimates, with the team's core job on them: handing each one to an expert.
// Rows that still need an expert are highlighted and listed first; the client
// only ever hears "we're on it" - who was picked stays in here.
const needsExpert = (e) => ["draft", "ai_generated"].includes(e.status) && !e.assigned_expert_id;

function engineNote(e) {
  if (e.status !== "draft") return "Analysed";
  if (e.job_status === "running") return "Engine working";
  if (e.job_status === "failed") return "Engine failed - needs an expert";
  return "Needs an expert to analyse it";
}

const NUDGE_COOLDOWN_MS = 30 * 60 * 1000; // mirrors the server's follow-up allowance

function EstimatesTab({ estimates, onPatch, filter, onFilter, updatingId, assigningId, onStatusChange, onAssign }) {
  const { token } = useAuth();
  // Experts with live presence + workload, most available first, so the person
  // assigning can see who is actually here and how busy they are.
  const { experts: liveExperts, reload: reloadExperts } = useAdminExperts();
  const sortedExperts = useMemo(() => [...(liveExperts || [])].sort(byAvailability), [liveExperts]);
  const [nudgingId, setNudgingId] = useState(null);
  const [notes, setNotes] = useState({}); // estimate id -> { text, error }
  // Professional/Business clients (priority) come first, then oldest first -
  // the queue is worked from the top.
  const byUrgency = (a, b) =>
    Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || new Date(a.created_at) - new Date(b.created_at);
  const waiting = estimates.filter(needsExpert).sort(byUrgency);
  const rows = filter === "attention" ? waiting : estimates;

  async function assign(estimateId, expertId) {
    await onAssign(estimateId, expertId);
    reloadExperts(); // their open-work count just changed
  }

  async function nudge(e) {
    setNudgingId(e.id);
    try {
      const result = await api.adminNudgeEstimate(e.id, token);
      onPatch(e.id, { last_nudged_at: result.last_nudged_at, expert_presence: result.presence });
      setNotes((n) => ({
        ...n,
        [e.id]: { text: result.emailed ? "Sent - they're offline, so it went by email too." : "Reminder sent." },
      }));
    } catch (err) {
      setNotes((n) => ({ ...n, [e.id]: { text: err.message, error: true } }));
    } finally {
      setNudgingId(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-slate-500">
          You're alerted when an estimate needs an expert. Assign one here - only that expert can see it, and the client is
          simply told to wait and is notified once everything is done. The picker shows who's on the site right now and how
          busy they are; use <strong>Follow up</strong> to chase assigned work.
        </p>
        <div className="flex gap-2">
          {[
            ["attention", `Needs assignment (${waiting.length})`],
            ["all", "All estimates"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => onFilter(value)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                filter === value ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Expert</th>
              <th className="px-4 py-3">Follow-up</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className={`border-t border-slate-100 ${needsExpert(e) ? "bg-amber-50/60" : ""}`}>
                <td className="px-4 py-3 font-semibold text-ink-900">
                  <Link to={`/estimates/${e.id}`} className="hover:underline">
                    {e.project_name}
                  </Link>
                  {formatLocation(e) && <span className="block text-xs font-normal text-slate-400">{formatLocation(e)}</span>}
                  <span className="mt-1 flex flex-wrap gap-1">
                    {e.priority && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">Priority</span>
                    )}
                    {e.drawings_requested && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">+ Drawings</span>
                    )}
                    {e.funding === "paid" && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Paid</span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{e.User?.full_name || "Guest"}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{engineNote(e)}</td>
                <td className="px-4 py-3">
                  <select
                    value={e.status}
                    disabled={updatingId === e.id}
                    onChange={(ev) => onStatusChange(e.id, ev.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                  >
                    <option value="draft">Received</option>
                    <option value="ai_generated">Analysed</option>
                    <option value="under_review">Under Review</option>
                    <option value="verified">Verified</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={e.assigned_expert_id || ""}
                    disabled={assigningId === e.id || e.status === "verified"}
                    onChange={(ev) => assign(e.id, ev.target.value)}
                    aria-label={`Assign an expert to ${e.project_name}`}
                    className={`max-w-[190px] rounded-lg border px-2 py-1.5 text-xs focus:outline-none ${
                      e.assigned_expert_id ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-amber-300 bg-white text-slate-700"
                    }`}
                  >
                    <option value="">Unassigned</option>
                    {sortedExperts.map((x) => (
                      <option key={x.id} value={x.id} disabled={!x.is_verified && x.id !== e.assigned_expert_id}>
                        {x.is_verified ? PRESENCE_TEXT[x.presence] : "Not verified"} · {x.full_name} ({x.specialty}) · {x.open_tasks} open
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-xs">
                  {e.assigned_expert_id && e.status !== "verified" ? (
                    <div className="space-y-1">
                      <p className="text-slate-500">Assigned {e.assigned_at ? formatRelativeTime(e.assigned_at) : "earlier"}</p>
                      <PresenceDot status={e.expert_presence || "offline"} />
                      <div>
                        {e.last_nudged_at && Date.now() - new Date(e.last_nudged_at).getTime() < NUDGE_COOLDOWN_MS ? (
                          <span className="text-slate-400">Reminded {formatRelativeTime(e.last_nudged_at)}</span>
                        ) : (
                          <button
                            type="button"
                            disabled={nudgingId === e.id}
                            onClick={() => nudge(e)}
                            className="rounded-lg border border-slate-300 bg-concrete-50 px-2.5 py-1 font-semibold text-ink-900 hover:bg-concrete-100 disabled:opacity-60"
                          >
                            {nudgingId === e.id ? "Sending…" : "Follow up"}
                          </button>
                        )}
                      </div>
                      {notes[e.id] && (
                        <p className={notes[e.id].error ? "text-red-600" : "text-emerald-600"}>{notes[e.id].text}</p>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-300">-</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-400">{new Date(e.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  {filter === "attention" ? "Nothing is waiting for an expert." : "No estimates yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
