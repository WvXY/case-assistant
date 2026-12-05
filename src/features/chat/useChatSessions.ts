import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChatDialogueMessage } from '@/src/lib/gemini';
import { emptySession, type ChatSession } from './data';

const SESSIONS_KEY = 'tsr_chat_support_sessions_v2';
const ACTIVE_KEY = 'tsr_active_chat_session_id';
const LEGACY_THREAD_KEY = 'tsr_chat_dialogue_thread';
const GENERIC_TITLES = ['New Chat', 'Live Chat Session'];

function loadSessions(): ChatSession[] {
  try {
    const saved = localStorage.getItem(SESSIONS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }

    // Migrate the single-thread format used before sessions existed
    const oldThread = localStorage.getItem(LEGACY_THREAD_KEY);
    if (oldThread) {
      const parsedOld = JSON.parse(oldThread);
      if (Array.isArray(parsedOld) && parsedOld.length > 0) {
        return [
          {
            id: `chat-${Date.now()}`,
            title: parsedOld[0]?.text ? parsedOld[0].text.slice(0, 36) + '...' : 'Live Chat Session',
            createdAt: Date.now() - 1000 * 60 * 10,
            updatedAt: Date.now(),
            messages: parsedOld,
          },
        ];
      }
    }
  } catch (e) {
    console.error('Failed to load chat sessions:', e);
  }

  // Starter session
  return [
    {
      id: `chat-${Date.now()}`,
      title: 'Database connection timeout',
      createdAt: Date.now() - 1000 * 60 * 15,
      updatedAt: Date.now(),
      messages: [
        {
          id: 'init-msg-1',
          role: 'customer',
          text: "Hi, our app can no longer connect to the database after yesterday's deployment. It's returning 'connection timed out'.",
          timestamp: Date.now() - 1000 * 60 * 3,
        },
      ],
    },
  ];
}

/** Chat threads saved in localStorage, the active one, and helpers to change them. */
export function useChatSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const savedActive = localStorage.getItem(ACTIVE_KEY);
      if (savedActive && sessions.some((s) => s.id === savedActive)) return savedActive;
    } catch (_) {}
    return sessions[0]?.id || `chat-${Date.now()}`;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      localStorage.setItem(ACTIVE_KEY, activeSessionId);
    } catch (_) {}
  }, [sessions, activeSessionId]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0] || { ...emptySession(), id: 'fallback' },
    [sessions, activeSessionId]
  );

  /** Updates the active thread's messages; a generic title becomes the first customer message. */
  const updateActiveMessages = useCallback(
    (updater: (prev: ChatDialogueMessage[]) => ChatDialogueMessage[]) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSessionId) return s;
          const messages = updater(s.messages || []);
          let title = s.title;
          if (GENERIC_TITLES.includes(s.title) && messages.length > 0) {
            const firstCustomer = messages.find((m) => m.role === 'customer');
            if (firstCustomer?.text) {
              title = firstCustomer.text.trim().slice(0, 36) + (firstCustomer.text.length > 36 ? '...' : '');
            }
          }
          return { ...s, title, updatedAt: Date.now(), messages };
        })
      );
    },
    [activeSessionId]
  );

  const renameActive = (title: string) =>
    setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? { ...s, title: title.trim() || 'Live Chat' } : s)));

  /** Adds a session at the top of the list and makes it active. */
  const addSession = (session: ChatSession) => {
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(session.id);
  };

  /** Replaces the active session's title and messages. */
  const replaceActive = (title: string, messages: ChatDialogueMessage[]) =>
    setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? { ...s, title, messages, updatedAt: Date.now() } : s)));

  /** Deletes a session; deleting the last one leaves a fresh empty session. Returns true if one was removed. */
  const deleteSession = (id: string): boolean => {
    if (sessions.length <= 1) {
      const fresh = emptySession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      return false;
    }
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSessionId === id) setActiveSessionId(remaining[0].id);
    return true;
  };

  return {
    sessions,
    activeSession,
    activeSessionId,
    setActiveSessionId,
    updateActiveMessages,
    renameActive,
    addSession,
    replaceActive,
    deleteSession,
  };
}
