import { ChatSession, ChatMessage, DistrictName } from '../types';

const STORAGE_KEY = 'sakaeo_ai_chat_sessions_v1';
const ACTIVE_SESSION_KEY = 'sakaeo_ai_active_session_id';
const THEME_KEY = 'sakaeo_ai_theme';

export function createNewSession(districtFilter: DistrictName | 'all' = 'all'): ChatSession {
  const id = 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  return {
    id,
    title: 'บทสนทนาใหม่',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    pinned: false,
    districtFilter
  };
}

export function loadStoredSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    console.error('Failed to load chat sessions from localStorage', e);
  }
  return [];
}

export function saveStoredSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save chat sessions to localStorage', e);
  }
}

export function loadActiveSessionId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, id);
  } catch {}
}

export function loadStoredTheme(): 'light' | 'dark' {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    if (theme === 'light' || theme === 'dark') return theme;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {}
  return 'dark'; // Open WebUI default dark look
}

export function saveStoredTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}
