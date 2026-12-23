import { MessageSquare } from 'lucide-react';

export const chatSupportSkill = {
  id: 'chatSupport',
  label: 'Chat Support',
  Icon: MessageSquare,
  defaultColor: 'cyan',
  group: 'Write',
  key: 4,
  keywords: 'live conversation sessions',
  load: () => import('./ChatSupport').then(m => ({ default: m.ChatSupport })),
  newSession: { label: 'New chat', event: 'tsr:new-chat' },
} as const;
