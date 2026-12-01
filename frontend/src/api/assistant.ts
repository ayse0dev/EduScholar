import api from './axios';

export interface AssistantTurn {
  sender: 'user' | 'assistant';
  text: string;
}

export interface AssistantReply {
  success: boolean;
  reply?: string;
  code?: 'AI_DISABLED' | 'AI_ERROR' | 'RATE_LIMITED' | 'BAD_REQUEST';
  message?: string;
}

export const askAssistant = async (message: string, history: AssistantTurn[], language: 'en' | 'tl') => {
  const res = await api.post<AssistantReply>('/assistant/chat', { message, history, language }, { timeout: 12000 });
  return res.data;
};
