import type { StateStorage } from 'zustand/middleware';
import { getSession } from '@/services/session';

/**
 * localStorage that keeps one copy of a store per signed-in user, so two people
 * sharing a browser never see each other's chats or documents.
 * Nothing is written while signed out.
 */
let suspended = false;

/** Run `fn` without writing store changes to storage (used when switching users). */
export const withoutPersisting = (fn: () => void): void => {
  suspended = true;
  try {
    fn();
  } finally {
    suspended = false;
  }
};

const keyFor = (name: string): string | null => {
  const id = getSession()?.user.id;
  return id ? `${name}.${id}` : null;
};

export const userScopedStorage: StateStorage = {
  getItem: (name) => {
    const key = keyFor(name);
    if (!key) return null;

    const own = localStorage.getItem(key);
    if (own !== null) return own;

    // One-time adoption of data saved before accounts existed.
    const legacy = localStorage.getItem(name);
    if (legacy !== null) {
      localStorage.setItem(key, legacy);
      localStorage.removeItem(name);
      return legacy;
    }
    return null;
  },
  setItem: (name, value) => {
    const key = keyFor(name);
    if (key && !suspended) localStorage.setItem(key, value);
  },
  removeItem: (name) => {
    const key = keyFor(name);
    if (key && !suspended) localStorage.removeItem(key);
  },
};