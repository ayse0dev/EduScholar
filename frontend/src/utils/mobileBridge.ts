import api from '../api/axios';

export const isMobileApp = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppMySite = /AppMySite/i.test(ua) || Boolean((window as any).appmysite) || Boolean((window as any).Android);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
  return isAppMySite || Boolean(isStandalone);
};

export const registerDeviceFcmToken = async (fcmToken: string): Promise<boolean> => {
  if (!fcmToken) return false;
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      localStorage.setItem('pending_fcm_token', fcmToken);
      return false;
    }
    await api.post('/auth/fcm-token', { fcmToken });
    localStorage.removeItem('pending_fcm_token');
    console.log('📱 [MobileBridge] FCM Token registered with EduScholar backend');
    return true;
  } catch (error) {
    console.warn('📱 [MobileBridge] Failed to register FCM token with backend:', error);
    return false;
  }
};

export const initMobileBridge = (): void => {
  if (typeof window === 'undefined') return;

  const pendingToken = localStorage.getItem('pending_fcm_token');
  if (pendingToken && localStorage.getItem('token')) {
    registerDeviceFcmToken(pendingToken);
  }

  (window as any).onAppMySiteTokenReceived = (fcmToken: string) => {
    console.log('📱 [MobileBridge] Received token from AppMySite bridge');
    registerDeviceFcmToken(fcmToken);
  };

  window.addEventListener('appmysite_token', ((event: CustomEvent) => {
    if (event.detail?.token) {
      registerDeviceFcmToken(event.detail.token);
    }
  }) as EventListener);
};
