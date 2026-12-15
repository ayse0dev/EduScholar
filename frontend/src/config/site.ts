const trim = (url: string | undefined) => (url || '').trim().replace(/\/+$/, '');

export const IS_HUB = String(import.meta.env.VITE_SITE || '').trim().toLowerCase() === 'hub';
export const EDUSCHOLAR_URL = trim(import.meta.env.VITE_EDUSCHOLAR_URL) || 'https://eduscholar-app.vercel.app';
export const HUB_URL = trim(import.meta.env.VITE_HUB_URL);

export const eduHref = (path: string) => (IS_HUB ? `${EDUSCHOLAR_URL}${path}` : path);

export const MOBILE_APP_URL =
  trim(import.meta.env.VITE_MOBILE_APP_URL) || 'https://github.com/tabanginarjay-sketch/EduScholar-Student-APK/releases/latest';
