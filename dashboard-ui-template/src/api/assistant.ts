// Demo build: no AI server. Returning AI_DISABLED makes Kiko use its built-in answers.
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

export const askAssistant = async (_message: string, _history: AssistantTurn[], _language: Language): Promise<AssistantReply> => {
  await new Promise((r) => setTimeout(r, 450));
  return { success: false, code: 'AI_DISABLED' };
};
