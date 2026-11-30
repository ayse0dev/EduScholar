import type React from 'react';

export type NavIcon = React.ComponentType<{ size?: number | string; strokeWidth?: number | string; className?: string }>;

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

export function badgeValue(item: NavItem): number | undefined {
  const value = typeof item.badge === 'function' ? item.badge() : item.badge;
  return value == null ? undefined : value;
}

export function badgeLabel(count: number): string {
  return count > 99 ? '99+' : String(count);
}
