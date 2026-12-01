import {
  Activity,
  Archive,
  Award,
  BadgeCheck,
  CalendarClock,
  ClipboardList,
  FileText,
  Gauge,
  Gavel,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
} from "lucide-react";
import PortalShell from "./PortalShell";
import AdminLayout from "./AdminLayout";
import { useAuth } from "../lib/eprovider/auth-context";
import { usePrimaryModule } from "../lib/eprovider/role-modules";
import { isOversightRole, STAFF_MODULES } from "../lib/eprovider/roles";
import { FALLBACK_MODULE_ICON, MODULE_ICONS } from "../components/navigation/moduleIcons";
import { AUDIT_PERMISSIONS } from "../components/navigation/navGates";
import type { NavItem } from "../components/navigation/types";

/**
 * Staff portal layout.
 *
 * The rail is built from the permissions the account actually holds — the same
 * conditions, ordering and grouping as the original StaffShell, so the mobile
 * bottom bar still takes the same first four destinations.
 *
 * A system administrator operates the administration rail; that decision, and
 * the rail itself, live in AdminLayout.
 */
export default function StaffLayout() {
  const { can, profile } = useAuth();
  const { key: primaryKey, isAdmin } = usePrimaryModule();
  const oversight = isOversightRole(profile?.staff_account?.role);

  if (isAdmin) return <AdminLayout />;

  const items: NavItem[] = [
    { to: "/staff", label: "Dashboard", end: true, icon: LayoutDashboard },
    // "My modules" and the implementation tracker are oversight tooling for
    // non-admin oversight staff.
    ...(oversight
      ? [
          { to: "/staff/modules", label: "My modules", icon: BadgeCheck },
          { to: "/staff/progress", label: "Implementation progress", icon: Gauge },
          { to: "/staff/legal-progress", label: "Legals & registration progress", icon: Gauge },
          { to: "/staff/qcitizen-id", label: "QCitizen ID progress", icon: Gauge },
        ]
      : []),
    // Every officer already lands on their primary module, so it is dropped here.
    ...STAFF_MODULES.filter(
      (m) => can(m.permission) && m.key !== primaryKey && m.key !== "releasing",
    ).map((m) => ({
      to: m.to,
      label: m.label,
      icon: MODULE_ICONS[m.key] ?? FALLBACK_MODULE_ICON,
      group: "Modules",
    })),
    { to: "/staff/requests", label: "Service requests", icon: ClipboardList, group: "Operations" },
    ...(can("registry.sector.verify") || can("admin.users")
      ? [{ to: "/staff/sector-claims", label: "Senior & PWD claims", icon: ShieldCheck, group: "Operations" }]
      : []),
    ...(can("profile.change.review") || can("admin.users")
      ? [{ to: "/staff/profile-changes", label: "Profile change requests", icon: FileText, group: "Operations" }]
      : []),
    ...(can("registration.review") || can("registry.view")
      ? [{ to: "/staff/identity-review", label: "Identity review", icon: BadgeCheck, group: "Operations" }]
      : []),
    ...(can("registry.archive")
      ? [{ to: "/staff/registry/archives", label: "Archives", icon: Archive, group: "Registry" }]
      : []),
    // QCitizen ID review and Releasing & claiming are merged into the service
    // request form, so they no longer get their own sidebar entries.
    ...(oversight
      ? [{ to: "/staff/supervision", label: "Supervision", icon: Gauge, group: "Operations" }]
      : []),
    { to: "/staff/queue", label: "Work queue", icon: ListChecks, group: "Operations" },
    // Every officer gets their own accomplishment report, not just oversight roles.
    { to: "/staff/accomplishment", label: "Accomplishment report", icon: Award, group: "Operations" },
    // Reports stay with oversight roles even if a stray permission key exists.
    ...(oversight && (can("oversight.department_metrics") || can("oversight.aggregate_metrics"))
      ? [{ to: "/staff/reports", label: "Reports", icon: ScrollText, group: "Operations" }]
      : []),
    ...(oversight
      ? [{ to: "/staff/archives", label: "Archives", icon: ScrollText, group: "Operations" }]
      : []),
    ...(oversight && AUDIT_PERMISSIONS.some((p) => can(p))
      ? [{ to: "/staff/audit", label: "Audit trail", icon: ScrollText, group: "Operations" }]
      : []),
    ...(can("admin.users") || can("oversight.aggregate_metrics")
      ? [{ to: "/staff/admin/dashboard", label: "LGA overview", icon: Gauge, group: "Administration" }]
      : []),
    ...(can("admin.users")
      ? [{ to: "/staff/admin", label: "Accounts", end: true, icon: Users, group: "Administration" }]
      : []),
    ...(can("admin.users")
      ? [{ to: "/staff/admin/archives", label: "Account archives", icon: Users, group: "Administration" }]
      : []),
    ...(can("admin.config")
      ? [{ to: "/staff/admin/status", label: "Service status", icon: Activity, group: "Administration" }]
      : []),
    ...(can("admin.config")
      ? [{ to: "/staff/admin/dispatch-rules", label: "Dispatch rules", icon: CalendarClock, group: "Administration" }]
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
    { to: "/staff/profile", label: "My profile", icon: UserRound, group: "Account" },
  ];

  return <PortalShell title="Staff portal" items={items} />;
}
