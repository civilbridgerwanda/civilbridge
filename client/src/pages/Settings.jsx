import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Lock,
  CreditCard,
  Briefcase,
  Camera,
  Loader2,
  Mail,
  ShieldCheck,
  LogOut,
  Trash2,
  ExternalLink,
  Building2,
  BadgeCheck,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";
import Seo from "../components/Seo";
import LocationSelect from "../components/LocationSelect";
import { PlanBadge } from "../components/PlanBadge";
import UserAvatar from "../components/dash/UserAvatar";
import Panel from "../components/dash/Panel";
import ProfileCompletion from "../components/dash/ProfileCompletion";
import {
  Field,
  TextInput,
  PhoneInput,
  PasswordInput,
  SelectInput,
  TextArea,
  LockedInput,
  EditableSection,
  Notice,
  PRIMARY_BTN as PRIMARY,
  SECONDARY_BTN,
  isValidPhone,
} from "../components/ui/Field";

const CATEGORIES = [
  { value: "engineer", label: "Engineer" },
  { value: "architect", label: "Architect" },
  { value: "contractor", label: "Contractor" },
  { value: "surveyor", label: "Surveyor" },
  { value: "interior_designer", label: "Interior Designer" },
];

const ROLE_LABEL = { client: "Client", expert: "Expert", property_owner: "Property owner", admin: "Administrator" };

const placeLabel = (o) => [o.sector, o.district].filter(Boolean).join(", ");

function profileFormOf(user) {
  return {
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    company: user?.company || "",
    district: user?.district || "",
    sector: user?.sector || "",
    bio: user?.bio || "",
  };
}

function ProfileTab() {
  const { user, token, updateUser } = useAuth();
  const [form, setForm] = useState(() => profileFormOf(user));
  const [editing, setEditing] = useState(false);
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [photoNotice, setPhotoNotice] = useState(null);
  const fileRef = useRef(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  const saved = profileFormOf(user);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const errors = {
    full_name: form.full_name.trim().length < 2 ? "Enter your full name." : null,
    phone: isValidPhone(form.phone) ? null : "Enter a valid phone number, e.g. +250 788 123 456.",
    bio: form.bio.length > 600 ? "Keep it under 600 characters." : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const show = (k) => (touched[k] ? errors[k] : null);

  function startEdit() {
    setForm(profileFormOf(user));
    setTouched({});
    setNotice(null);
    setEditing(true);
  }
  function cancel() {
    setForm(saved);
    setTouched({});
    setNotice(null);
    setEditing(false);
  }

  async function save(payload) {
    const data = await api.updateProfile(payload, token);
    updateUser(data);
  }

  async function handleSave() {
    setTouched({ full_name: true, phone: true, bio: true });
    if (hasErrors) return setNotice({ type: "error", text: "Fix the highlighted fields first." });
    setSaving(true);
    setNotice(null);
    try {
      await save(form);
      setEditing(false);
      setNotice({ type: "ok", text: "Profile saved." });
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
    if (!file.type.startsWith("image/")) return setPhotoNotice({ type: "error", text: "Choose an image file (JPG or PNG)." });
    if (file.size > 5 * 1024 * 1024) return setPhotoNotice({ type: "error", text: "That photo is over 5 MB. Choose a smaller one." });
    setPhotoBusy(true);
    setPhotoNotice(null);
    try {
      const uploaded = await api.uploadImage(file, token);
      await save({ avatar_url: uploaded.url });
      setPhotoNotice({ type: "ok", text: "Photo updated." });
    } catch (err) {
      setPhotoNotice({ type: "error", text: `Couldn't upload the photo: ${err.message}` });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    setPhotoBusy(true);
    setPhotoNotice(null);
    try {
      await save({ avatar_url: "" });
      setPhotoNotice({ type: "ok", text: "Photo removed." });
    } catch (err) {
      setPhotoNotice({ type: "error", text: err.message });
    } finally {
      setPhotoBusy(false);
    }
  }

  const verified = user?.has_verifiable_email && user?.email_verified;

  return (
    <div className="space-y-6">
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
            <button type="button" onClick={() => fileRef.current?.click()} disabled={photoBusy} className={`${SECONDARY_BTN} !h-10`}>
              <Camera className="h-4 w-4" />
              {user?.avatar_url ? "Change photo" : "Upload photo"}
            </button>
            {user?.avatar_url && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={photoBusy}
                className="inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
            <p className="w-full text-xs text-slate-400">JPG or PNG, up to 5 MB. A clear head-and-shoulders photo works best.</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        </div>
        {photoNotice && <div className="mt-4"><Notice state={photoNotice} /></div>}
      </Panel>

      <EditableSection
        title="Personal details"
        subtitle={editing ? "Change what you need, then save." : "Press Edit to update your details."}
        editing={editing}
        onEdit={startEdit}
        onCancel={cancel}
        onSave={handleSave}
        saving={saving}
        dirty={dirty}
        notice={notice}
        rows={[
          { label: "Full name", value: user?.full_name },
          {
            label: "Email",
            value: user?.email && (
              <span className="inline-flex flex-wrap items-center gap-2">
                {user.email}
                {verified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>}
              </span>
            ),
          },
          { label: "Phone number", value: user?.phone, placeholder: "Add a phone number" },
          { label: "Company or organisation", value: user?.company, placeholder: "Add your company" },
          { label: "Location", value: placeLabel(user || {}), placeholder: "Add your district and sector", wide: true },
          { label: "About you", value: user?.bio, placeholder: "Add a short bio", wide: true },
        ]}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="s-name" error={show("full_name")}>
            <TextInput id="s-name" icon={User} autoComplete="name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} onBlur={blur("full_name")} error={show("full_name")} />
          </Field>
          <Field label="Email" htmlFor="s-email" hint={<>Your email is how you sign in. To change it, <Link to="/contact" className="font-semibold text-ink-900 underline">contact support</Link>.</>}>
            <LockedInput id="s-email" value={user?.email || ""} badge={verified ? <span className="mr-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Verified</span> : null} />
          </Field>
          <Field label="Phone number" htmlFor="s-phone" optional error={show("phone")} hint="Used by experts and owners to reach you.">
            <PhoneInput id="s-phone" value={form.phone} onChange={(v) => set("phone", v)} onBlur={blur("phone")} error={show("phone")} />
          </Field>
          <Field label="Company or organisation" htmlFor="s-company" optional>
            <TextInput id="s-company" icon={Building2} placeholder="e.g. Kigali Build Ltd" value={form.company} onChange={(e) => set("company", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <LocationSelect district={form.district} sector={form.sector} onChange={(loc) => setForm((f) => ({ ...f, ...loc }))} />
          </div>
          <Field className="sm:col-span-2" label="About you" htmlFor="s-bio" optional error={show("bio")} counter={`${form.bio.length} / 600`}>
            <TextArea id="s-bio" rows={4} maxLength={600} placeholder="A few lines about you and the kind of projects you work on." value={form.bio} onChange={(e) => set("bio", e.target.value)} onBlur={blur("bio")} error={show("bio")} />
          </Field>
        </div>
      </EditableSection>
    </div>
  );
}

function professionalFormOf(p) {
  return {
    category: p.category,
    specialty: p.specialty || "",
    specialization: p.specialization || "",
    years_experience: p.years_experience ?? 0,
    bio: p.bio || "",
    district: p.district || "",
    sector: p.sector || "",
  };
}

function ProfessionalTab() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(false);
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  useEffect(() => {
    api
      .getMyExpertProfile(token)
      .then((p) => {
        setProfile(p);
        if (p) setForm(professionalFormOf(p));
      })
      .catch((err) => setNotice({ type: "error", text: err.message }))
      .finally(() => setLoading(false));
  }, [token]);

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

  const saved = professionalFormOf(profile);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const errors = {
    specialty: form.specialty.trim() ? null : "Enter your professional title.",
    district: form.district ? null : "Choose the district where you mainly work.",
    years_experience: Number(form.years_experience) < 0 || Number(form.years_experience) > 70 ? "Enter a number between 0 and 70." : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const show = (k) => (touched[k] ? errors[k] : null);

  async function handleSave() {
    setTouched({ specialty: true, district: true, years_experience: true });
    if (hasErrors) return setNotice({ type: "error", text: "Fix the highlighted fields first." });
    setSaving(true);
    setNotice(null);
    try {
      const updated = await api.createExpertProfile({ ...form, years_experience: Number(form.years_experience) || 0 }, token);
      setProfile((p) => ({ ...p, ...(updated && typeof updated === "object" ? updated : {}), ...form, years_experience: Number(form.years_experience) || 0 }));
      setEditing(false);
      setNotice({ type: "ok", text: "Professional profile saved. It's live in the Expert Directory." });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  const categoryLabel = CATEGORIES.find((c) => c.value === profile.category)?.label || profile.category;

  return (
    <div className="space-y-6">
      <EditableSection
        title="Professional profile"
        subtitle="This is what clients see in the Expert Directory."
        editing={editing}
        onEdit={() => { setForm(saved); setTouched({}); setNotice(null); setEditing(true); }}
        onCancel={() => { setForm(saved); setTouched({}); setNotice(null); setEditing(false); }}
        onSave={handleSave}
        saving={saving}
        dirty={dirty}
        notice={notice}
        saveLabel="Save professional profile"
        extraAction={
          <Link to={`/experts/${profile.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">
            View public page <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
        rows={[
          { label: "Category", value: categoryLabel },
          { label: "Title", value: profile.specialty },
          { label: "Specialization", value: profile.specialization, placeholder: "Add a specialization" },
          { label: "Years of experience", value: profile.years_experience != null ? `${profile.years_experience} ${Number(profile.years_experience) === 1 ? "year" : "years"}` : "" },
          { label: "Where you work", value: placeLabel(profile), wide: true },
          { label: "Professional bio", value: profile.bio, placeholder: "Add your professional bio", wide: true },
        ]}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="p-cat">
            <SelectInput id="p-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Title" htmlFor="p-spec" error={show("specialty")}>
            <TextInput id="p-spec" placeholder="e.g. Structural Engineer" value={form.specialty} onChange={(e) => set("specialty", e.target.value)} onBlur={blur("specialty")} error={show("specialty")} />
          </Field>
          <Field label="Specialization" htmlFor="p-focus" optional>
            <TextInput id="p-focus" placeholder="e.g. Residential and commercial" value={form.specialization} onChange={(e) => set("specialization", e.target.value)} />
          </Field>
          <Field label="Years of experience" htmlFor="p-years" error={show("years_experience")}>
            <TextInput
              id="p-years"
              type="number"
              inputMode="numeric"
              min="0"
              max="70"
              value={form.years_experience}
              onChange={(e) => set("years_experience", e.target.value)}
              onBlur={blur("years_experience")}
              error={show("years_experience")}
              trailing={<span className="pr-2 text-xs text-slate-400">years</span>}
            />
          </Field>
          <Field className="sm:col-span-2" error={show("district")} hint="Where you mainly work. Clients filter experts by district and sector.">
            <LocationSelect required district={form.district} sector={form.sector} onChange={(loc) => setForm((f) => ({ ...f, ...loc }))} />
          </Field>
          <Field className="sm:col-span-2" label="Professional bio" htmlFor="p-bio" optional counter={`${form.bio.length} characters`}>
            <TextArea id="p-bio" rows={6} placeholder="Your experience, the projects you've delivered and how you work with clients." value={form.bio} onChange={(e) => set("bio", e.target.value)} />
          </Field>
        </div>
      </EditableSection>
      <p className="text-sm text-slate-500">
        Add photos of your recent work from your <Link to="/expert-dashboard" className="font-semibold text-ink-700 hover:underline">dashboard</Link>.
      </p>
    </div>
  );
}

function SecurityTab() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  const errors = {
    current_password: form.current_password ? null : "Enter your current password.",
    new_password: form.new_password.length >= 8 ? null : "Use at least 8 characters.",
    confirm: form.confirm && form.confirm === form.new_password ? null : "The two passwords don't match.",
  };
  const show = (k) => (touched[k] ? errors[k] : null);

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);
    setTouched({ current_password: true, new_password: true, confirm: true });
    if (Object.values(errors).some(Boolean)) return setNotice({ type: "error", text: "Fix the highlighted fields first." });
    setSaving(true);
    try {
      await api.changePassword({ current_password: form.current_password, new_password: form.new_password }, token);
      setForm({ current_password: "", new_password: "", confirm: "" });
      setTouched({});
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
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user?.email_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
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
        <form onSubmit={handleSubmit} noValidate>
          <Panel title="Change password" subtitle="Use at least 8 characters. A mix of letters, numbers and symbols is stronger.">
            <div className="grid max-w-md gap-5">
              <Field label="Current password" htmlFor="pw-current" error={show("current_password")} hint={<Link to="/forgot-password" className="font-semibold text-ink-700 hover:underline">Forgot your current password?</Link>}>
                <PasswordInput id="pw-current" autoComplete="current-password" icon={Lock} value={form.current_password} onChange={(v) => set("current_password", v)} onBlur={blur("current_password")} error={show("current_password")} />
              </Field>
              <Field label="New password" htmlFor="pw-new" error={show("new_password")}>
                <PasswordInput id="pw-new" autoComplete="new-password" icon={Lock} strength value={form.new_password} onChange={(v) => set("new_password", v)} onBlur={blur("new_password")} error={show("new_password")} />
              </Field>
              <Field label="Confirm new password" htmlFor="pw-confirm" error={show("confirm")}>
                <PasswordInput id="pw-confirm" autoComplete="new-password" icon={Lock} value={form.confirm} onChange={(v) => set("confirm", v)} onBlur={blur("confirm")} error={show("confirm")} />
              </Field>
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
          className={`${SECONDARY_BTN} !h-10 hover:!bg-red-50 hover:!text-red-600`}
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
          <p className="mt-5 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Your request to move to the {user.requested_plan} plan is waiting for our team to confirm.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/pricing" className={PRIMARY}>
            {user?.plan === "starter" ? "Upgrade your plan" : "See plans and prices"}
          </Link>
          <Link to="/payments" className="inline-flex h-11 items-center gap-2 rounded-md border border-slate-300 bg-white px-5 text-sm font-semibold text-ink-900 hover:bg-concrete-50">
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
                <span className="rounded-md bg-concrete-100 px-2 py-1 text-xs font-semibold text-ink-900">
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
