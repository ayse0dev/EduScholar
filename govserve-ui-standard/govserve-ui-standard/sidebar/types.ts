import type { LucideIcon } from "lucide-react";

/**
 * One destination in a portal rail (citizen / staff / admin).
 *
 * `badge` accepts a live value or a getter so a rail item can render a count
 * that the shell already subscribes to (for example the unread notification
 * badge), without the navigation layer owning that data.
 */
export type NavItem = {
  to: string;
  label: string;
  end?: boolean;
  icon?: LucideIcon;
  group?: string;
  subtitle?: string;
  badge?: number | (() => number);
};

/** Historic name of {@link NavItem}; kept for consumers written before the split. */
export type Item = NavItem;

export type NavGroup = { name: string; items: NavItem[] };

/** Preserve declaration order while grouping rail items. */
export function groupItems(items: NavItem[]): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const item of items) {
    const name = item.group ?? "";
    const bucket = groups.find((g) => g.name === name);
    if (bucket) bucket.items.push(item);
    else groups.push({ name, items: [item] });
  }
  return groups;
}

/** Resolve a badge value whether it was passed as a number or a getter. */
export function badgeValue(item: NavItem): number | undefined {
  const value = typeof item.badge === "function" ? item.badge() : item.badge;
  return value == null ? undefined : value;
}
