import { useState } from "react";

// The signed-in person's avatar: their own photo when they have one,
// otherwise their initial in amber on navy (same pairing as the logo badge).
export default function UserAvatar({ user, className = "h-9 w-9", textClassName = "text-sm", ring = "" }) {
  const [failed, setFailed] = useState(false);
  const name = user?.full_name || "";
  if (user?.avatar_url && !failed) {
    return (
      <img
        src={user.avatar_url}
        alt={name}
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-full object-cover ${ring}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} ${textClassName} flex shrink-0 items-center justify-center rounded-full bg-ink-900 font-bold text-accent-500 ${ring}`}
    >
      {name[0]?.toUpperCase() || "?"}
    </span>
  );
}
