// Demo build: notifications come from utils/systemNotifications.
export const getMyNotifications = async () => ({ data: { notifications: [] as any[] } });
export const markAllNotificationsRead = async () => ({ data: { success: true } });
