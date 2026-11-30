import type React from 'react';

/** Icon component accepted by the rail (lucide-react icons). */
export type NavIcon = React.ComponentType<{ size?: number | string; strokeWidth?: number | string; className?: string }>;

/**
 * One destination in a portal rail (GOVSERVE UI standard, sidebar/types.ts).
 * `short` is an EduScholar addition: the label used in the phone bottom bar, where space is tight.
 */
export type NavItem = {
  to: string;
  label: string;
  short?: string;
  end?: boolean;
  icon?: NavIcon;
  group?: string;
  subtitle?: string;
  badge?: number | (() => number);
};

export type NavGroup = { name: string; items: NavItem[] };

/** Preserve declaration order while grouping rail items. */
export function groupItems(items: NavItem[]): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const item of items) {
    const name = item.group ?? '';
    const bucket = groups.find((g) => g.name === name);
    if (bucket) bucket.items.push(item);
    else groups.push({ name, items: [item] });
  }
  return groups;
}

/** Resolve a badge value whether it was passed as a number or a getter. */
export function badgeValue(item: NavItem): number | undefined {
  const value = typeof item.badge === 'function' ? item.badge() : item.badge;
  return value == null ? undefined : value;
}

/** Counts above 99 are shown as "99+". */
export function badgeLabel(count: number): string {
  return count > 99 ? '99+' : String(count);
}
