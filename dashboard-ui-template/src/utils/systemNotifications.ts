// Demo notifications for the bell in the top bar.
import type { AppNotification, User } from '../types';

const KEY = 'demo.notifications';

const DEMO: AppNotification[] = [
  { id: 'n1', title: 'Your application moved to assessment', message: 'The evaluation board is now scoring your scholarship application.', date: 'Today', type: 'info', read: false },
  { id: 'n2', title: 'Bursary approved', message: 'Your emergency education bursary of ₱5,000 was approved.', date: 'Yesterday', type: 'success', read: false },
  { id: 'n3', title: 'Renewal reminder', message: 'Upload your Certificate of Registration before January 10.', date: 'Dec 9', type: 'warning', read: true },
];

export const getSystemNotifications = (_user?: User | null): AppNotification[] => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO;
};

export const saveSystemNotifications = (list: AppNotification[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
};

export const mergeNotifications = (local: AppNotification[], _remote: unknown[]): AppNotification[] => local;
