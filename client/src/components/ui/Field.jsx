import { forwardRef, useState } from "react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, Lock, Pencil, Plus } from "lucide-react";
import Panel from "../dash/Panel";

// ---------------------------------------------------------------- formatting

// Live phone format for Rwanda: "0788123456" / "250788123456" / "+250 788 123 456"
// all become "+250 788 123 456" as the person types. Anything that isn't a
// Rwandan number (a "+" followed by another country code) is left readable.
export function formatPhone(raw) {
  const input = String(raw || "");
  const digits = input.replace(/\D/g, "");
  const plus = input.trim().startsWith("+");
  if (!digits) return plus ? "+" : "";
  // Typing or deleting inside the "+250" prefix: leave it exactly as typed.
  if (plus && "250".startsWith(digits)) return `+${digits}`;
  let national;
  if (digits.startsWith("250")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else if (plus) return `+${digits}`.replace(/(\+\d{1,3})(\d{3})(\d{3})(\d{0,4}).*/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(" "));
  else national = digits;
  national = national.slice(0, 9);
  return ["+250", national.slice(0, 3), national.slice(3, 6), national.slice(6, 9)].filter(Boolean).join(" ");
}

export const isValidPhone = (v) => !v || /^\+?[\d\s().-]{9,20}$/.test(v) && v.replace(/\D/g, "").length >= 9;

export function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

// ------------------------------------------------------------------- pieces

const BASE =
  "w-full rounded-md border bg-white text-sm text-ink-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-concrete-100 disabled:text-slate-500";
const OK = "border-concrete-300 focus:border-ink-700 focus:ring-concrete-200";
const BAD = "border-red-400 focus:border-red-500 focus:ring-red-100";

export const LABEL = "block text-sm font-semibold text-ink-900";

// Label, optional tag, the control, then one line of help or the error.
export function Field({ label, htmlFor, optional = false, hint, error, counter, children, className = "" }) {
  return (
    <div className={`min-w-0 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-2 text-sm font-semibold text-ink-900">
          <span>{label}</span>
          {optional && <span className="text-xs font-normal text-slate-400">Optional</span>}
        </label>
      )}
      <div className={label ? "mt-1.5" : ""}>{children}</div>
      {(error || hint || counter) && (
        <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
          {error ? (
            <p role="alert" className="flex items-center gap-1.5 text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
            </p>
          ) : (
            <p className="text-slate-500">{hint}</p>
          )}
          {counter && <span className="shrink-0 text-slate-400">{counter}</span>}
        </div>
      )}
    </div>
  );
}

// Single-line input with an optional leading icon and trailing element.
export const TextInput = forwardRef(function TextInput({ icon: Icon, trailing, error, className = "", ...props }, ref) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
      <input
        ref={ref}
        aria-invalid={!!error}
        {...props}
        className={`${BASE} h-11 ${Icon ? "pl-10" : "px-3"} ${trailing ? "pr-11" : "pr-3"} ${error ? BAD : OK} ${className}`}
      />
      {trailing && <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>}
    </div>
  );
});

export function PhoneInput({ value, onChange, icon, ...props }) {
  return (
    <TextInput
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder="+250 788 123 456"
      value={value}
      onChange={(e) => onChange(formatPhone(e.target.value))}
      icon={icon}
      {...props}
    />
  );
}

export function PasswordInput({ value, onChange, strength = false, error, ...props }) {
  const [show, setShow] = useState(false);
  const score = passwordStrength(value || "");
  const label = ["Too short", "Weak", "Fair", "Good", "Strong"][value ? score : 0];
  const color = ["bg-red-400", "bg-red-400", "bg-amber-400", "bg-emerald-400", "bg-emerald-500"][score];
  return (
    <>
      <TextInput
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        trailing={
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-concrete-100 hover:text-ink-900"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
        {...props}
      />
      {strength && value && (
        <div className="mt-2 flex items-center gap-3">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? color : "bg-concrete-200"}`} />
            ))}
          </div>
          <span className="w-16 text-right text-xs text-slate-500">{label}</span>
        </div>
      )}
    </>
  );
}

export function SelectInput({ error, className = "", children, ...props }) {
  return (
    <select aria-invalid={!!error} {...props} className={`${BASE} h-11 px-3 ${error ? BAD : OK} ${className}`}>
      {children}
    </select>
  );
}

export function TextArea({ error, className = "", ...props }) {
  return <textarea aria-invalid={!!error} {...props} className={`${BASE} px-3 py-2.5 leading-relaxed ${error ? BAD : OK} ${className}`} />;
}

// A field that exists but can't be edited here: dimmed, with a lock.
export function LockedInput({ value, badge, ...props }) {
  return (
    <TextInput
      readOnly
      disabled
      value={value}
      icon={Lock}
      trailing={badge}
      {...props}
    />
  );
}

export const PRIMARY_BTN =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent-500 px-6 text-sm font-semibold text-ink-950 transition-colors hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-50";
export const SECONDARY_BTN =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-concrete-300 bg-white px-5 text-sm font-semibold text-ink-900 hover:bg-concrete-50 disabled:opacity-60";

export function Notice({ state }) {
  if (!state) return null;
  const ok = state.type === "ok";
  return (
    <p role={ok ? "status" : "alert"} className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
      {ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
      {state.text}
    </p>
  );
}

// -------------------------------------------------------- edit-in-place card

// A dashboard section that reads like a profile card until you press Edit:
//   rows      [{ label, value, wide?, placeholder? }]  shown in read mode
//   children  the inputs, shown in edit mode
// Save stays disabled until something has actually changed.
export function EditableSection({ title, subtitle, rows, editing, onEdit, onCancel, onSave, saving, dirty, notice, saveLabel = "Save changes", children, extraAction }) {
  return (
    <Panel
      title={title}
      subtitle={subtitle}
      action={
        <div className="flex items-center gap-3">
          {extraAction}
          {!editing && (
            <button type="button" onClick={onEdit} className="inline-flex items-center gap-2 rounded-md border border-concrete-300 bg-white px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-concrete-50">
              <Pencil className="h-4 w-4" /> Edit
            </button>
          )}
        </div>
      }
    >
      {editing ? (
        <form onSubmit={(e) => { e.preventDefault(); onSave(); }} noValidate>
          {children}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-concrete-100 pt-5">
            <button type="submit" disabled={saving || !dirty} className={PRIMARY_BTN}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : saveLabel}
            </button>
            <button type="button" onClick={onCancel} disabled={saving} className={SECONDARY_BTN}>
              Cancel
            </button>
            {dirty && !saving && <span className="text-xs text-slate-400">Unsaved changes</span>}
            <Notice state={notice} />
          </div>
        </form>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {rows.map((r) => (
              <div key={r.label} className={`min-w-0 ${r.wide ? "sm:col-span-2" : ""}`}>
                <dt className="text-xs font-medium text-slate-500">{r.label}</dt>
                <dd className="mt-1 whitespace-pre-line break-words text-sm text-ink-900">
                  {r.value ? (
                    r.value
                  ) : (
                    <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 font-medium text-slate-400 hover:text-ink-900">
                      <Plus className="h-3.5 w-3.5" /> {r.placeholder || `Add ${r.label.toLowerCase()}`}
                    </button>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {notice && <div className="mt-5"><Notice state={notice} /></div>}
        </>
      )}
    </Panel>
  );
}
