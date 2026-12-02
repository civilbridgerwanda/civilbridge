// Where each kind of account lands after signing in, and what its menu shows.
export function homeFor(user) {
  if (!user) return "/";
  if (user.role === "admin") return "/admin";
  if (user.role === "expert") return "/expert-dashboard";
  return "/dashboard";
}

export function dashboardLabel(user) {
  if (user?.role === "admin") return "Admin dashboard";
  if (user?.role === "expert") return "Expert dashboard";
  return "My dashboard";
}
