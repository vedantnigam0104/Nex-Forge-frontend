import { useEffect, useState } from 'react';
import type { KeyboardShortcut } from './shortcutTypes';

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[]) => {
  const [keys] = useState(shortcuts);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      for (const shortcut of keys) {
        const metaOk = shortcut.meta ? e.metaKey || e.ctrlKey : true;
        const shiftOk = shortcut.shift ? e.shiftKey : true;
        if (
          e.key.toLowerCase() === shortcut.key.toLowerCase() &&
          metaOk &&
          shiftOk &&
          !(shortcut.meta === false && (e.metaKey || e.ctrlKey))
        ) {
          e.preventDefault();
          shortcut.handler();
          return;
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [keys]);
};
