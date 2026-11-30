import { Link } from "react-router-dom";
import { Check, Circle } from "lucide-react";

// What makes a profile "complete" - the same list drives the meter on the
// dashboard banner and the checklist on the Settings page.
export function profileChecklist(user) {
  return [
    { key: "name", label: "Full name", done: !!user?.full_name },
    { key: "photo", label: "Profile photo", done: !!user?.avatar_url },
    { key: "phone", label: "Phone number", done: !!user?.phone },
    { key: "location", label: "District and sector", done: !!user?.district },
    { key: "bio", label: "Short bio", done: !!user?.bio },
    { key: "email", label: "Verified email", done: !!user?.email_verified || user?.has_verifiable_email === false },
  ];
}

export function profileScore(user) {
  const list = profileChecklist(user);
  return Math.round((list.filter((i) => i.done).length / list.length) * 100);
}

export default function ProfileCompletion({ user, compact = false }) {
  const list = profileChecklist(user);
  const score = profileScore(user);
  const missing = list.filter((i) => !i.done);

  if (compact) {
    return (
      <div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-white">Profile {score}% complete</span>
          {missing.length > 0 && (
            <Link to="/settings" className="font-semibold text-accent-400 hover:underline">
              Finish profile
            </Link>
          )}
        </div>
        <div className="mt-2 h-1.5 rounded-sm bg-white/15">
          <div className="h-1.5 rounded-sm bg-accent-500" style={{ width: `${score}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <p className="text-3xl font-extrabold text-ink-900">{score}%</p>
        <p className="text-sm text-slate-500">
          {missing.length ? `${missing.length} to go` : "All done"}
        </p>
      </div>
      <div className="mt-2 h-2 rounded-sm bg-concrete-100">
        <div className="h-2 rounded-sm bg-accent-500 transition-[width] duration-500" style={{ width: `${score}%` }} />
      </div>
      <ul className="mt-4 space-y-2">
        {list.map((i) => (
          <li key={i.key} className="flex items-center gap-2 text-sm">
            {i.done ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink-900 text-white">
                <Check className="h-3 w-3" />
              </span>
            ) : (
              <Circle className="h-5 w-5 text-slate-300" />
            )}
            <span className={i.done ? "text-slate-500" : "font-medium text-ink-900"}>{i.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
