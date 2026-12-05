import type { LanguageType } from '@/src/types';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { withGeminiErrors } from './errors';
import { postJson, streamCleanText } from './http';

export interface ChatDialogueMessage {
  id: string;
  role: 'customer' | 'agent' | 'system';
  text: string;
  timestamp: number;
}

export interface ChatSupportParams {
  customerChat?: string;
  dialogueMessages?: ChatDialogueMessage[];
  agentNotes?: string;
  chatStance?: string;
  responseLength?: 'CONCISE' | 'BALANCED' | 'STEP_BY_STEP' | string;
  directness?: number;
  empathy?: number;
  language?: LanguageType;
  agentName?: string;
  userNamesByLanguage?: Partial<Record<LanguageType, string>>;
  customStyleDirective?: string;
  /** The reply to revise, when refining one. */
  previousReply?: string;
  model?: string;
  onChunk: (text: string) => void;
}

export function generateChatReplyStream(params: ChatSupportParams): Promise<string> {
  const { onChunk, ...body } = params;
  return withGeminiErrors('generateChatReplyStream', () =>
    streamCleanText('/chat-support-stream', { ...body, model: body.model || DEFAULT_MODEL }, onChunk)
  );
}

export interface ChatMessageChoice {
  id: string;
  title: string;
  badge: string;
  text: string;
  intent?: string;
}

export interface ChatChoicesParams {
  customerChat?: string;
  dialogueMessages?: ChatDialogueMessage[];
  agentNotes?: string;
  language?: LanguageType;
  agentName?: string;
  userNamesByLanguage?: Partial<Record<LanguageType, string>>;
  model?: string;
}

export function generateChatChoicesApi(params: ChatChoicesParams): Promise<ChatMessageChoice[]> {
  return withGeminiErrors('generateChatChoicesApi', async () => {
    const data = await postJson<{ choices?: unknown }>('/chat-choices', params, 'Failed to generate chat choices.');
    return Array.isArray(data.choices) ? (data.choices as ChatMessageChoice[]) : [];
  });
}
