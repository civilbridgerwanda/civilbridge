import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Calculator,
  Building2,
  FileText,
  MessageSquare,
  Settings,
  Users,
  Mail,
  CreditCard,
  BarChart3,
  LifeBuoy,
  Contact,
  Home,
  HelpCircle,
  HardHat,
  MapPinned,
  Plug,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useUnreadMessagesCount } from "../lib/useUnreadMessages";
import DashboardLayout from "./DashboardLayout";
import PageLoader from "./PageLoader";

export default function DashboardShell() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const unreadMessages = useUnreadMessagesCount();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />;

  const messagesItem = { to: "/messages", label: "Messages", icon: MessageSquare, badge: unreadMessages, group: "Account" };
  const helpItem = { to: "/help", label: "Help center", icon: HelpCircle, group: "Account" };
  const settingsItem = { to: "/settings", label: "Settings", icon: Settings, group: "Account" };

  let navItems;
  let searchPlaceholder;
  let onSearch;
  let primaryAction = null;

  if (user.role === "admin") {
    navItems = [
      { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true, group: "Overview" },
      { to: "/admin?tab=Analytics", label: "Analytics", icon: BarChart3, group: "Overview" },
      { to: "/admin?tab=Estimates", label: "Estimates", icon: Calculator, group: "Work" },
      { to: "/admin?tab=Inquiries", label: "Inquiries", icon: LifeBuoy, group: "Work" },
      { to: "/admin?tab=Payments", label: "Payments", icon: CreditCard, group: "Work" },
      { to: "/admin?tab=Conversations", label: "Conversations", icon: MessageSquare, group: "Work" },
      { to: "/admin?tab=Users", label: "Users", icon: Users, group: "Content" },
      { to: "/admin?tab=Experts", label: "Experts", icon: HardHat, group: "Content" },
      { to: "/admin?tab=Properties", label: "Properties", icon: Building2, group: "Content" },
      { to: "/admin?tab=Tours", label: "Site tours", icon: MapPinned, group: "Content" },
      { to: "/admin?tab=Plans", label: "Plans", icon: FileText, group: "Content" },
      { to: "/admin?tab=Newsletter", label: "Newsletter", icon: Mail, group: "Content" },
      { to: "/admin?tab=Integrations", label: "Integrations", icon: Plug, group: "System" },
      messagesItem,
      settingsItem,
      helpItem,
    ];
    searchPlaceholder = "Search users by name or email...";
    onSearch = (q) => navigate(`/admin?tab=Users&search=${encodeURIComponent(q)}`);
  } else if (user.role === "expert") {
    // Property listing is deliberately not part of the expert role - see
    // properties.controller.js's create() guard.
    navItems = [
      { to: "/expert-dashboard", label: "Dashboard", icon: LayoutDashboard, end: true, group: "Workspace" },
      { to: "/estimator", label: "Cost Estimator", icon: Calculator, group: "Workspace" },
      { to: "/experts", label: "Expert Directory", icon: Contact, group: "Explore" },
      { to: "/plans", label: "Building Plans", icon: FileText, group: "Explore" },
      { to: "/payments", label: "Payments", icon: CreditCard, group: "Account" },
      messagesItem,
      settingsItem,
      helpItem,
    ];
    searchPlaceholder = "Search the expert directory...";
    onSearch = (q) => navigate(`/experts?search=${encodeURIComponent(q)}`);
  } else if (user.role === "property_owner") {
    // A client is upgraded to this role automatically the moment they list
    // their first property (see properties.controller.js's create()) -
    // property management only shows up here, never for plain clients or
    // experts.
    navItems = [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true, group: "Workspace" },
      { to: "/my-properties", label: "My Properties", icon: Home, group: "Workspace" },
      { to: "/estimator", label: "Cost Estimator", icon: Calculator, group: "Workspace" },
      { to: "/marketplace", label: "Marketplace", icon: Building2, group: "Explore" },
      { to: "/experts", label: "Expert Directory", icon: Contact, group: "Explore" },
      { to: "/plans", label: "Building Plans", icon: FileText, group: "Explore" },
      { to: "/payments", label: "Payments", icon: CreditCard, group: "Account" },
      messagesItem,
      settingsItem,
      helpItem,
    ];
    searchPlaceholder = "Search properties...";
    onSearch = (q) => navigate(`/marketplace?search=${encodeURIComponent(q)}`);
    primaryAction = { to: "/estimator", label: "New estimate" };
  } else {
    // Plain client - no property management here either; listing a
    // property is what upgrades them to property_owner in the first place.
    navItems = [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true, group: "Workspace" },
      { to: "/estimator", label: "Cost Estimator", icon: Calculator, group: "Workspace" },
      { to: "/marketplace", label: "Marketplace", icon: Building2, group: "Explore" },
      { to: "/experts", label: "Expert Directory", icon: Contact, group: "Explore" },
      { to: "/plans", label: "Building Plans", icon: FileText, group: "Explore" },
      { to: "/payments", label: "Payments", icon: CreditCard, group: "Account" },
      messagesItem,
      settingsItem,
      helpItem,
    ];
    searchPlaceholder = "Search properties...";
    onSearch = (q) => navigate(`/marketplace?search=${encodeURIComponent(q)}`);
    primaryAction = { to: "/estimator", label: "New estimate" };
  }

  return (
    <DashboardLayout
      navItems={navItems}
      searchPlaceholder={searchPlaceholder}
      onSearch={onSearch}
      primaryAction={primaryAction}
    />
  );
}
