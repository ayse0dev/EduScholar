import api from './axios';

export interface LiveChatMessage {
  id: number;
  session_id: number;
  sender_type: 'student' | 'guest' | 'admin' | 'system';
  sender_id?: number | null;
  sender_name: string;
  message: string;
  created_at: string;
}

export interface LiveChatSession {
  id: number;
  session_code: string;
  guest_name: string;
  guest_email?: string | null;
  user_id?: number | null;
  category: string;
  initial_message: string;
  status: 'Waiting' | 'Active' | 'Resolved' | 'Expired' | 'Closed' | 'Archived';
  assigned_admin_id?: number | null;
  assigned_admin_name?: string | null;
  queue_position?: number;
  message_count?: number;
  last_message_at: string;
  last_user_activity_at: string;
  ticket_code?: string | null;
  closed_at?: string | null;
  created_at: string;
  messages?: LiveChatMessage[];
  // Returned only when the chat is started. A guest sends it back to open their own chat.
  access_key?: string;
}

export interface LiveChatStats {
  active_count: number;
  waiting_count: number;
  resolved_count: number;
  expired_count: number;
  archived_count: number;
  total_count: number;
}

export const ALLOWED_CONCERN_CATEGORIES = [
  'Scholarship Application',
  'Requirements',
  'Application Status',
  'Scholarship Renewal',
  'Grant/Disbursement',
  'Account/Login',
  'Technical Support',
  'Other Concern',
];

export const startLiveChat = (data: {
  complete_name: string;
  guest_email?: string;
  category: string;
  initial_message: string;
}) => api.post('/live-chat/start', data);

export const getLiveChatSessions = (params?: { status?: string; search?: string }) =>
  api.get<{ success: boolean; data: LiveChatSession[]; stats: LiveChatStats }>('/live-chat/sessions', { params });

const chatKeyHeaders = (accessKey?: string | null) => (accessKey ? { headers: { 'X-Chat-Key': accessKey } } : undefined);

// Staff and the signed-in student who started a chat are recognised by their login;
// a guest passes the access key their chat was started with.
export const getLiveChatSession = (id: string | number, accessKey?: string | null) =>
  api.get<{ success: boolean; data: LiveChatSession }>(`/live-chat/sessions/${id}`, chatKeyHeaders(accessKey));

export const sendLiveChatMessage = (sessionId: number, data: { message: string }, accessKey?: string | null) =>
  api.post<{ success: boolean; data: LiveChatMessage }>(
    `/live-chat/sessions/${sessionId}/messages`,
    data,
    chatKeyHeaders(accessKey)
  );

export const acceptLiveChatSession = (sessionId: number) =>
  api.put<{ success: boolean; message: string; data: LiveChatSession }>(`/live-chat/sessions/${sessionId}/accept`);

export const updateLiveChatStatus = (sessionId: number, data: { status: string; remarks?: string }) =>
  api.put<{ success: boolean; message: string; data: LiveChatSession }>(`/live-chat/sessions/${sessionId}/status`, data);

export const checkLiveChatInactivity = () => api.post('/live-chat/check-inactivity');
