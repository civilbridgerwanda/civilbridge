import { useState } from "react";
import { Eye, EyeOff, Loader2, RefreshCw } from "lucide-react";
import Modal from "../Modal";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";

const FIELD =
  "mt-1.5 w-full rounded-md border border-concrete-300 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-slate-400 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200";
const LABEL = "block text-sm font-medium text-ink-900";

// Readable temporary password: no look-alike characters (0/O, 1/l/I).
function generatePassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export default function AddUserModal({ onClose, onCreated }) {
  const { token } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    role: "client",
    plan: "starter",
    password: generatePassword(),
    email_verified: true,
    send_email: true,
  });
  const [show, setShow] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const user = await api.adminCreateUser(form, token);
      onCreated(user);
      setCreated(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <Modal title="User created" onClose={onClose} maxWidth="max-w-md">
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-ink-900">{created.full_name}</span> can now sign in with{" "}
          <span className="font-semibold text-ink-900">{created.email}</span>.
        </p>
        <div className="mt-4 rounded-md border border-concrete-200 bg-concrete-50 p-3 text-sm">
          <p className="text-slate-500">Temporary password (shown once, never emailed)</p>
          <p className="mt-1 select-all font-mono text-base font-semibold text-ink-900">{form.password}</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(form.password)}
            className="rounded-md border border-concrete-300 px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-concrete-50"
          >
            Copy password
          </button>
          <button type="button" onClick={onClose} className="rounded-md bg-ink-900 px-4 py-2 text-sm font-semibold text-white hover:bg-ink-800">
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Add user" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={LABEL}>Full name</label>
          <input className={FIELD} value={form.full_name} onChange={set("full_name")} required autoFocus />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label className={LABEL}>Email</label>
            <input type="email" className={FIELD} value={form.email} onChange={set("email")} required />
          </div>
          <div className="min-w-0">
            <label className={LABEL}>Phone (optional)</label>
            <input className={FIELD} value={form.phone} onChange={set("phone")} placeholder="+250 7xx xxx xxx" />
          </div>
          <div className="min-w-0">
            <label className={LABEL}>Role</label>
            <select className={FIELD} value={form.role} onChange={set("role")}>
              <option value="client">Client</option>
              <option value="expert">Expert</option>
              <option value="property_owner">Property owner</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className={LABEL}>Plan</label>
            <select className={FIELD} value={form.plan} onChange={set("plan")}>
              <option value="starter">Starter</option>
              <option value="professional">Professional</option>
              <option value="business">Business</option>
            </select>
          </div>
        </div>
        <div>
          <label className={LABEL}>Temporary password</label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <input
                type={show ? "text" : "password"}
                className={`${FIELD} mt-0 pr-10 font-mono`}
                value={form.password}
                onChange={set("password")}
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink-900"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, password: generatePassword() }))}
              className="inline-flex items-center gap-1.5 rounded-md border border-concrete-300 px-3 text-sm font-semibold text-ink-900 hover:bg-concrete-50"
            >
              <RefreshCw className="h-4 w-4" /> Generate
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">At least 8 characters. Share it with the person yourself; they can change it in Settings.</p>
        </div>
        <div className="space-y-2 text-sm text-ink-900">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.email_verified} onChange={set("email_verified")} className="h-4 w-4 rounded border-concrete-300" />
            Mark email as verified
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.send_email} onChange={set("send_email")} className="h-4 w-4 rounded border-concrete-300" />
            Email them that their account is ready
          </label>
        </div>
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-md border border-concrete-300 px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-concrete-50">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-accent-400 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Create user
          </button>
        </div>
      </form>
    </Modal>
  );
}
