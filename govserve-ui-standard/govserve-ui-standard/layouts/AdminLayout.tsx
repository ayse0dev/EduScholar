import {
  Activity,
  Award,
  BadgeCheck,
  CalendarClock,
  Gavel,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
} from "lucide-react";
import PortalShell from "./PortalShell";
import { useAuth } from "../lib/eprovider/auth-context";
import { isOversightRole } from "../lib/eprovider/roles";
import { AUDIT_PERMISSIONS } from "../components/navigation/navGates";
import type { NavItem } from "../components/navigation/types";

/**
 * Administration layout for system administrators.
 *
 * The sidebar is the navigation system (the dashboard is a pure intelligence
 * landing page), ordered so the mobile bottom bar — which takes the first four
 * entries — shows Dashboard, Manage Account, Service status and Reports.
 * Every entry is gated by the same permission the original shell used.
 *
 * An account lands here from StaffLayout when its primary module is `admin`,
 * so `/staff/*` keeps the administration rail exactly as before.
 */
export default function AdminLayout() {
  const { can, profile } = useAuth();
  const oversight = isOversightRole(profile?.staff_account?.role);

  const adminItems: NavItem[] = [
    { to: "/staff/admin/dashboard", label: "Dashboard", end: true, icon: LayoutDashboard, group: "Overview" },
    ...(can("admin.users")
      ? [{ to: "/staff/admin", label: "Manage Account", end: true, icon: Users, group: "Administration" }]
      : []),
    ...(can("admin.config")
      ? [{ to: "/staff/admin/status", label: "Service status", icon: Activity, group: "Administration" }]
      : []),
    ...(can("admin.config")
      ? [{ to: "/staff/admin/dispatch-rules", label: "Dispatch rules", icon: CalendarClock, group: "Administration" }]
      : []),
    ...(can("oversight.department_metrics") || can("oversight.aggregate_metrics")
      ? [{ to: "/staff/reports", label: "Reports & analytics", icon: ScrollText, group: "Intelligence" }]
      : []),
    // Every staff account gets their own accomplishment report; admins get
    // the officer picker on the page itself so they can pull one for
    // anyone on the team.
    { to: "/staff/accomplishment", label: "Accomplishment report", icon: Award, group: "Intelligence" },
    ...(can("admin.users")
      ? [{ to: "/staff/admin/archives", label: "Account archives", icon: Users, group: "Administration" }]
      : []),
    ...(can("registration.review") || can("admin.users")
      ? [{ to: "/staff/identity-review", label: "Identity review", icon: BadgeCheck, group: "Administration" }]
      : []),
    ...(can("moderation.policy")
      ? [{ to: "/staff/admin/moderation", label: "Moderation policy", icon: ShieldCheck, group: "Administration" }]
      : []),
    ...(can("moderation.view")
      ? [{ to: "/staff/admin/moderation-center", label: "Moderation centre", icon: Gavel, group: "Administration" }]
      : []),
    ...(can("mobile.release.view")
      ? [{ to: "/staff/admin/mobile", label: "Mobile releases", icon: Smartphone, group: "Administration" }]
      : []),
    ...(oversight && AUDIT_PERMISSIONS.some((p) => can(p))
      ? [{ to: "/staff/audit", label: "Audit trail", icon: ScrollText, group: "Intelligence" }]
      : []),
    { to: "/staff/profile", label: "My profile", icon: UserRound, group: "Account" },
  ];
  return <PortalShell title="Staff portal" items={adminItems} />;
}
