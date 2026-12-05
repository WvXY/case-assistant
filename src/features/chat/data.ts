import type { ChatDialogueMessage } from '@/src/lib/gemini';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatDialogueMessage[];
}

export type ResponseLength = 'CONCISE' | 'BALANCED' | 'STEP_BY_STEP';
export type RefineAction = 'shorter' | 'steps' | 'hold' | 'regenerate';

/** Fixed tone for live chat replies. */
export const CHAT_DIRECTNESS = 85;
export const CHAT_EMPATHY = 55;

export const SAMPLE_DIALOGUES = [
  {
    title: 'Database / Connection Timeout',
    firstMsg: "Hi, our app can no longer connect to the database after yesterday's deployment. It's returning 'connection timed out'.",
    messages: [
      {
        role: 'customer' as const,
        text: "Hi, our app can no longer connect to the database after yesterday's deployment. It's returning 'connection timed out'.",
        delayMinAgo: 4
      },
      {
        role: 'agent' as const,
        text: "Hello! I'd be glad to help. A timeout right after a deployment usually points to a network or configuration change, such as a new host, a changed port, or a firewall rule. Did the deployment change where the app runs or how it reaches the database?",
        delayMinAgo: 3
      },
      {
        role: 'customer' as const,
        text: "Yes, we moved the app to a new private network. The database is on the old network, and we added a peering connection, but traffic still isn't getting through.",
        delayMinAgo: 1
      }
    ]
  },
  {
    title: 'Server / Disk Full (Cannot Log In)',
    firstMsg: "Hi support, I cannot log in to our production server 'web-prod-01'. SSH just hangs and then disconnects.",
    messages: [
      {
        role: 'customer' as const,
        text: "Hi support, I cannot log in to our production server 'web-prod-01'. SSH just hangs and then disconnects. This is urgent!",
        delayMinAgo: 6
      },
      {
        role: 'agent' as const,
        text: "Hi there, I'm actively looking into this with you. Could you check the server's console output or system logs to see if the operating system is reporting any kernel panic or disk space errors?",
        delayMinAgo: 5
      },
      {
        role: 'customer' as const,
        text: "Yes, I see 'EXT4-fs error: No space left on device' and /dev/sda1 is at 100% disk usage. What are the recovery steps?",
        delayMinAgo: 2
      }
    ]
  },
  {
    title: 'API / 403 Forbidden Access',
    firstMsg: "Hello! Our reporting integration started getting 403 Forbidden errors when uploading files through your API.",
    messages: [
      {
        role: 'customer' as const,
        text: "Hello! Our reporting integration started getting 403 Forbidden errors when uploading files through your API.",
        delayMinAgo: 5
      },
      {
        role: 'agent' as const,
        text: "Hello! I can help check the permissions. Could you please share which API key or integration user is making the requests, and confirm whether anyone recently changed its role?",
        delayMinAgo: 4
      },
      {
        role: 'customer' as const,
        text: "It's the 'reporting-bot' integration user. An admin cleaned up roles last week, so it may have lost write access. What role does it need?",
        delayMinAgo: 1
      }
    ]
  }
];

/** One-click reply styles above the composer. */
export const QUICK_STANCES = [
  { label: 'Direct Solution', directive: 'Give the answer or fix in the first sentence, then the steps or commands. Keep it brief.' },
  { label: 'Ask Diagnostics', directive: 'Ask for the one to three missing details that would change the next step (such as the resource ID, exact error text, time it started, or how to reproduce it).' },
  { label: 'Hold 2-3m', directive: 'Thank the customer, say you are looking into it, and ask them to hold for 2-3 minutes. Do not name specific tools or logs unless my notes do.' },
  { label: 'De-escalate', directive: 'Calm the customer by acknowledging the specific impact they described, then say what happens next. Commit only to what my notes support.' },
  { label: 'Wrap-up', directive: 'Summarize what was resolved or agreed, name any open next step and whose it is, and ask if they need anything else.' },
];


export const REFINE_DIRECTIVES: Record<RefineAction, string> = {
  shorter: 'Cut the reply to one or two sentences. Keep the answer and any action the customer must take; drop everything else.',
  steps: 'Rewrite the reply as numbered steps (1., 2., 3.), one action or command per step, with at most a one-line lead-in.',
  hold: 'Replace the reply with a short hold message: say you are looking into it and ask the customer to hold for 2-3 minutes. Do not name specific tools or logs unless my notes do.',
  regenerate: '',
};

export const formatTime = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function newMessage(role: ChatDialogueMessage['role'], text: string, idPrefix = role === 'customer' ? 'cust' : role): ChatDialogueMessage {
  return { id: `${idPrefix}-${Date.now()}`, role, text, timestamp: Date.now() };
}

export function emptySession(title = 'New Chat'): ChatSession {
  return { id: `chat-${Date.now()}`, title, createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
}
