import {
  Gauge,
  Inbox,
  CalendarClock,
  FileText,
  MessageSquareWarning,
  Megaphone,
  PackageCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon for a staff business module key — unchanged from the original portal
 * shell definition, including the shield used when a key has no icon.
 */
export const MODULE_ICONS: Record<string, LucideIcon> = {
  registry: Users,
  grievance: MessageSquareWarning,
  service: FileText,
  releasing: PackageCheck,
  inquiry: Inbox,
  appointment: CalendarClock,
  consultation: Vote,
  notification: Megaphone,
  oversight: Gauge,
  executive: Sparkles,
  admin: Settings,
};

export const FALLBACK_MODULE_ICON: LucideIcon = ShieldCheck;
