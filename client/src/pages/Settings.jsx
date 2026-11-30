import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Lock,
  CreditCard,
  Briefcase,
  Camera,
  Loader2,
  Check,
  Mail,
  ShieldCheck,
  LogOut,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import Seo from "../components/Seo";
import LocationSelect from "../components/LocationSelect";
import { PlanBadge } from "../components/PlanBadge";
import UserAvatar from "../components/dash/UserAvatar";
import Panel from "../components/dash/Panel";
import ProfileCompletion from "../components/dash/ProfileCompletion";

const FIELD =
  "mt-1.5 w-full rounded-sm border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-slate-400 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200 disabled:cursor-not-allowed disabled:bg-concrete-100 disabled:text-slate-500";
const LABEL = "block text-sm font-semibold text-ink-900";
const PRIMARY =
  "inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-accent-500 px-6 text-sm font-bold text-ink-900 transition-colors duration-200 hover:bg-accent-400 disabled:opacity-60";

const CATEGORIES = [
  { value: "engineer", label: "Engineer" },
  { value: "architect", label: "Architect" },
  { value: "contractor", label: "Contractor" },
  { value: "surveyor", label: "Surveyor" },
  { value: "interior_designer", label: "Interior Designer" },
];

const ROLE_LABEL = { client: "Client", expert: "Expert", property_owner: "Property owner", admin: "Administrator" };

function Notice({ state }) {
  if (!state) return null;
  const ok = state.type === "ok";
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`flex items-center gap-2 rounded-sm px-3 py-2 text-sm ${ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}
    >
      {ok && <Check className="h-4 w-4" />}
      {state.text}
    </p>
  );
}

function ProfileTab() {
  const { user, token, updateUser } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    company: user?.company || "",
    district: user?.district || "",
    sector: user?.sector || "",
    bio: user?.bio || "",
  });
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const fileRef = useRef(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function save(payload, doneText) {
    const data = await api.updateProfile(payload, token);
    updateUser(data);
    setNotice({ type: "ok", text: doneText });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await save(form, "Profile saved.");
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setNotice({ type: "error", text: "Choose an image file (JPG or PNG)." });
    if (file.size > 5 * 1024 * 1024) return setNotice({ type: "error", text: "That photo is over 5 MB. Choose a smaller one." });
    setPhotoBusy(true);
    setNotice(null);
    try {
      const uploaded = await api.uploadImage(file, token);
      await save({ avatar_url: uploaded.url }, "Photo updated.");
    } catch (err) {
      setNotice({ type: "error", text: `Couldn't upload the photo: ${err.message}` });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    setPhotoBusy(true);
    setNotice(null);
    try {
      await save({ avatar_url: "" }, "Photo removed.");
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setPhotoBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Panel title="Photo" subtitle="Shown on your messages and, for experts, on your public profile.">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <UserAvatar user={user} className="h-24 w-24" textClassName="text-3xl" />
            {photoBusy && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
                <Loader2 className="h-5 w-5 animate-spin text-ink-900" />
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:bg-concrete-50 disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {user?.avatar_url ? "Change photo" : "Upload photo"}
            </button>
            {user?.avatar_url && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={photoBusy}
                className="inline-flex h-10 items-center gap-2 rounded-sm px-3 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
            <p className="w-full text-xs text-slate-400">JPG or PNG, up to 5 MB. A clear head-and-shoulders photo works best.</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        </div>
      </Panel>

      <Panel title="Personal details">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="s-name" className={LABEL}>Full name</label>
            <input id="s-name" required className={FIELD} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
          </div>
          <div>
            <label htmlFor="s-email" className={LABEL}>Email</label>
            <input id="s-email" disabled className={FIELD} value={user?.email || ""} readOnly />
          </div>
          <div>
            <label htmlFor="s-phone" className={LABEL}>Phone number</label>
            <input id="s-phone" type="tel" placeholder="+250 788 000 000" className={FIELD} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <label htmlFor="s-company" className={LABEL}>Company or organisation</label>
            <input id="s-company" placeholder="Optional" className={FIELD} value={form.company} onChange={(e) => set("company", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <LocationSelect
              district={form.district}
              sector={form.sector}
              onChange={(loc) => setForm((f) => ({ ...f, ...loc }))}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-bio" className={LABEL}>About you</label>
            <textarea
              id="s-bio"
              rows={4}
              maxLength={600}
              placeholder="A few lines about you and the kind of projects you work on."
              className={FIELD}
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
            />
            <p className="mt-1 text-right text-xs text-slate-400">{form.bio.length} / 600</p>
          </div>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-4">
        <button disabled={saving} className={PRIMARY}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving..." : "Save changes"}
        </button>
        <Notice state={notice} />
      </div>
    </form>
  );
}

function ProfessionalTab() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api
      .getMyExpertProfile(token)
      .then((p) => {
        setProfile(p);
        if (p) {
          setForm({
            category: p.category,
            specialty: p.specialty || "",
            specialization: p.specialization || "",
            years_experience: p.years_experience ?? 0,
            bio: p.bio || "",
            district: p.district || "",
            sector: p.sector || "",
          });
        }
      })
      .catch((err) => setNotice({ type: "error", text: err.message }))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await api.createExpertProfile({ ...form, years_experience: Number(form.years_experience) || 0 }, token);
      setNotice({ type: "ok", text: "Professional profile saved. It's live in the Expert Directory." });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <Panel title="Professional profile">
        <p className="text-slate-600">You haven't created an expert profile yet.</p>
        <Link to="/join-as-expert" className={`${PRIMARY} mt-4`}>
          Create your expert profile
        </Link>
      </Panel>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Panel
        title="Professional profile"
        subtitle="This is what clients see in the Expert Directory."
        action={
          <Link to={`/experts/${profile.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">
            View public page <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="p-cat" className={LABEL}>Category</label>
            <select id="p-cat" className={FIELD} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-spec" className={LABEL}>Title</label>
            <input id="p-spec" required placeholder="e.g. Structural Engineer" className={FIELD} value={form.specialty} onChange={(e) => set("specialty", e.target.value)} />
          </div>
          <div>
            <label htmlFor="p-focus" className={LABEL}>Specialization</label>
            <input id="p-focus" placeholder="e.g. Residential and commercial" className={FIELD} value={form.specialization} onChange={(e) => set("specialization", e.target.value)} />
          </div>
          <div>
            <label htmlFor="p-years" className={LABEL}>Years of experience</label>
            <input id="p-years" type="number" min="0" className={FIELD} value={form.years_experience} onChange={(e) => set("years_experience", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <LocationSelect required district={form.district} sector={form.sector} onChange={(loc) => setForm((f) => ({ ...f, ...loc }))} />
            <p className="mt-1.5 text-xs text-slate-400">Where you mainly work. Clients filter experts by district and sector.</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-bio" className={LABEL}>Professional bio</label>
            <textarea id="p-bio" rows={6} placeholder="Your experience, the projects you've delivered and how you work with clients." className={FIELD} value={form.bio} onChange={(e) => set("bio", e.target.value)} />
          </div>
        </div>
      </Panel>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={saving} className={PRIMARY}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving..." : "Save professional profile"}
        </button>
        <Notice state={notice} />
      </div>
      <p className="text-sm text-slate-500">
        Add photos of your recent work from your <Link to="/expert-dashboard" className="font-semibold text-ink-700 hover:underline">dashboard</Link>.
      </p>
    </form>
  );
}

function SecurityTab() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);
    if (form.new_password.length < 8) return setNotice({ type: "error", text: "New password must be at least 8 characters." });
    if (form.new_password !== form.confirm) return setNotice({ type: "error", text: "The two new passwords don't match." });
    setSaving(true);
    try {
      await api.changePassword({ current_password: form.current_password, new_password: form.new_password }, token);
      setForm({ current_password: "", new_password: "", confirm: "" });
      setNotice({ type: "ok", text: "Password changed." });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel title="Email">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm text-slate-700">
            <Mail className="h-4 w-4 text-ink-700" />
            {user?.email}
          </span>
          {user?.has_verifiable_email && (
            <span className={`rounded-sm px-2 py-1 text-xs font-semibold ${user?.email_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
              {user?.email_verified ? "Verified" : "Not verified"}
            </span>
          )}
        </div>
        {user?.has_verifiable_email && !user?.email_verified && (
          <Link to="/verify-email" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-ink-700 hover:underline">
            <ShieldCheck className="h-4 w-4" /> Verify your email
          </Link>
        )}
      </Panel>

      {user?.has_verifiable_email && (
        <form onSubmit={handleSubmit}>
          <Panel title="Change password" subtitle="Use at least 8 characters.">
            <div className="grid max-w-md gap-5">
              <div>
                <label htmlFor="pw-current" className={LABEL}>Current password</label>
                <input id="pw-current" type="password" autoComplete="current-password" required className={FIELD} value={form.current_password} onChange={(e) => set("current_password", e.target.value)} />
                <Link to="/forgot-password" className="mt-1.5 inline-block text-xs font-semibold text-ink-700 hover:underline">
                  Forgot your current password?
                </Link>
              </div>
              <div>
                <label htmlFor="pw-new" className={LABEL}>New password</label>
                <input id="pw-new" type="password" autoComplete="new-password" required className={FIELD} value={form.new_password} onChange={(e) => set("new_password", e.target.value)} />
              </div>
              <div>
                <label htmlFor="pw-confirm" className={LABEL}>Confirm new password</label>
                <input id="pw-confirm" type="password" autoComplete="new-password" required className={FIELD} value={form.confirm} onChange={(e) => set("confirm", e.target.value)} />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button disabled={saving} className={PRIMARY}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Update password"}
              </button>
              <Notice state={notice} />
            </div>
          </Panel>
        </form>
      )}

      <Panel title="Sign out" subtitle="End your session on this device.">
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-sm border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </Panel>
    </div>
  );
}

function PlanTab() {
  const { user } = useAuth();
  const a = user?.allowance;
  return (
    <div className="space-y-6">
      <Panel title="Your plan" action={<PlanBadge plan={user?.plan} />}>
        <dl className="grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-500">Estimates this month</dt>
            <dd className="mt-1 text-2xl font-extrabold text-ink-900">
              {a ? (a.unlimited ? "Unlimited" : `${a.used} / ${a.monthly_limit}`) : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Paid estimate credits</dt>
            <dd className="mt-1 text-2xl font-extrabold text-ink-900">{a ? a.paid_credits : "-"}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Drawing credits</dt>
            <dd className="mt-1 text-2xl font-extrabold text-ink-900">{a ? a.drawing_credits : "-"}</dd>
          </div>
        </dl>
        {user?.requested_plan && (
          <p className="mt-5 rounded-sm bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Your request to move to the {user.requested_plan} plan is waiting for our team to confirm.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/pricing" className={PRIMARY}>
            {user?.plan === "starter" ? "Upgrade your plan" : "See plans and prices"}
          </Link>
          <Link to="/payments" className="inline-flex h-11 items-center gap-2 rounded-sm border border-slate-300 bg-white px-5 text-sm font-semibold text-ink-900 hover:bg-concrete-50">
            <CreditCard className="h-4 w-4" /> Payment history
          </Link>
        </div>
      </Panel>
    </div>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    ...(user?.role === "expert" ? [{ id: "professional", label: "Professional profile", icon: Briefcase }] : []),
    { id: "security", label: "Security", icon: Lock },
    { id: "plan", label: "Plan and credits", icon: CreditCard },
  ];
  const active = tabs.find((t) => t.id === params.get("tab"))?.id || "profile";

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6">
      <Seo noindex title="Settings" description="Your CivilBridge account settings." path="/settings" />

      <div>
        <h1 className="text-2xl font-extrabold text-ink-900">Settings</h1>
        <p className="mt-1 text-slate-500">Manage your profile, security and plan.</p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-card-rest">
            <div className="h-16 bg-ink-900" />
            <div className="-mt-10 px-5 pb-5">
              <UserAvatar user={user} className="h-20 w-20" textClassName="text-2xl" ring="ring-4 ring-white" />
              <p className="mt-3 text-lg font-bold text-ink-900">{user?.full_name}</p>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-sm bg-concrete-100 px-2 py-1 text-xs font-semibold text-ink-900">
                  {ROLE_LABEL[user?.role] || user?.role}
                </span>
                <PlanBadge plan={user?.plan} />
              </div>
            </div>
          </div>
          <Panel title="Profile strength">
            <ProfileCompletion user={user} />
          </Panel>
        </aside>

        <div className="min-w-0">
          <div role="tablist" aria-label="Settings sections" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
            {tabs.map((t) => {
              const on = t.id === active;
              return (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  onClick={() => setParams(t.id === "profile" ? {} : { tab: t.id }, { replace: true })}
                  className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                    on ? "border-accent-500 text-ink-900" : "border-transparent text-slate-500 hover:text-ink-900"
                  }`}
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {active === "profile" && <ProfileTab />}
          {active === "professional" && <ProfessionalTab />}
          {active === "security" && <SecurityTab />}
          {active === "plan" && <PlanTab />}
        </div>
      </div>
    </div>
  );
}
