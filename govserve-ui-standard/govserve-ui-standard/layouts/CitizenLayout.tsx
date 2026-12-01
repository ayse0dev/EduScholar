import {
  BadgeCheck,
  CalendarClock,
  ClipboardList,
  FileText,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  UserRound,
} from "lucide-react";
import PortalShell from "./PortalShell";
import { useNotificationFeed } from "../hooks/useNotificationFeed";
import type { NavItem } from "../components/navigation/types";

/**
 * Citizen portal layout.
 *
 * Builds the citizen rail with a live notification badge so the sidebar
 * Notifications item stays in sync with the topbar bell and the dashboard card
 * (all three read the same useNotificationFeed hook). Destination list,
 * labels, groups and icons are unchanged from the original shell.
 */
export default function CitizenLayout() {
  const { unread } = useNotificationFeed();
  const citizenNav: NavItem[] = [
    { to: "/portal",               label: "Dashboard",     end: true,                                                    icon: LayoutDashboard },
    { to: "/portal/services",      label: "Services",      subtitle: "Apply for services",          icon: FileText,             group: "Services" },
    { to: "/portal/requests",      label: "Requests",      subtitle: "Track your requests",         icon: ClipboardList,        group: "Services" },
    { to: "/portal/id",            label: "QCitizen ID",   subtitle: "Your digital city ID",        icon: BadgeCheck,           group: "Services" },
    { to: "/portal/appointments",  label: "Appointments",  subtitle: "Book and manage",             icon: CalendarClock,        group: "Services" },
    { to: "/portal/engagement",    label: "Engagement",    subtitle: "Ask, report & give feedback", icon: MessageSquareWarning, group: "Community" },
    { to: "/portal/announcements", label: "Announcements", subtitle: "City updates & news",         icon: Megaphone,            group: "Community" },
    { to: "/portal/notifications", label: "Notifications", badge: unread || undefined,              icon: Inbox,                group: "Account" },
    { to: "/portal/profile",       label: "Profile",       subtitle: "Manage account",              icon: UserRound,            group: "Account" },
  ];
  return <PortalShell title="Citizen portal" items={citizenNav} />;
}
