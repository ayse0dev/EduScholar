import api from './axios';

export interface MobileAppRelease {
  success: boolean;
  version: string;
  name: string;
  publishedAt: string;
  fileName: string;
  size: number;
  notes: string[];
  minAndroid: string;
  downloadPath: string;
}

export const getMobileAppRelease = () => api.get<MobileAppRelease>('/mobile-app');

export const mobileAppDownloadHref = (path = '/mobile-app/download') =>
  `${String(api.defaults.baseURL || '/api').replace(/\/+$/, '')}${path}`;
