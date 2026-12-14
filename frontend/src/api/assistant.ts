import api from './axios';
import type { Language } from '../i18n/languages';

export interface AssistantTurn {
  sender: 'user' | 'assistant';
  text: string;
}

export interface AssistantReply {
  success: boolean;
  reply?: string;
  language?: string;
  code?: 'AI_DISABLED' | 'AI_ERROR' | 'RATE_LIMITED' | 'BAD_REQUEST';
  message?: string;
}

export const askAssistant = async (message: string, history: AssistantTurn[], language: Language) => {
  const res = await api.post<AssistantReply>('/assistant/chat', { message, history, language }, { timeout: 20000 });
  return res.data;
};
