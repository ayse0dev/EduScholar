import type { LucideIcon } from 'lucide-react';

export type Tone = 'danger' | 'warn' | 'info' | 'ok';
export type NumKind = 'number' | 'peso' | 'hours';

export interface DashTask {
  id: string;
  title: string;
  meta: string;
  to: string;
  tone: Tone;
  tag: string;
  icon: LucideIcon;
}

export interface ActivityItem {
  id: number;
  action: string;
  rationale?: string | null;
  actor_id?: string | null;
  actor_role?: string | null;
  entity_type?: string | null;
  timestamp: string;
}

export interface DayPoint {
  day: string;
  count: number;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

export function manilaNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
}

export function greeting() {
  const h = manilaNow().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function todayLabel() {
  return manilaNow().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.round(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function humanize(action: string) {
  const text = action.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatNum(n: number, kind: NumKind = 'number') {
  if (kind === 'peso') {
    const abs = Math.abs(n);
    if (abs >= 1e9) return `₱${(n / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `₱${(n / 1e6).toFixed(1)}M`;
    if (abs >= 1e4) return `₱${Math.round(n / 1e3).toLocaleString('en-US')}K`;
    return `₱${Math.round(n).toLocaleString('en-US')}`;
  }
  if (kind === 'hours') return `${(Math.round(n * 10) / 10).toLocaleString('en-US')}`;
  return Math.round(n).toLocaleString('en-US');
}

const ROLE_WORDS = /\b(officer|supervisor|coordinator|admin|administrator|desk|office|program|account|treasury|registrar)\b/i;

export function firstName(name?: string, fallback = 'there') {
  const clean = (name || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  if (ROLE_WORDS.test(clean)) return clean;
  const words = clean.split(' ');
  if (words[0].endsWith('.') && words[1]) return `${words[0]} ${words[1]}`;
  return words[0];
}
