/**
 * Custom hook for managing keyboard shortcuts
 * Provides a centralized way to handle all keyboard shortcuts in the app
 */

import { useEffect } from 'react';

/**
 * List of all available keyboard shortcuts
 */
export const SHORTCUTS = {
  // General
  HELP: { key: '?', ctrl: false, alt: false, shift: true, description: 'Show help menu', category: 'General' },
  ESCAPE: { key: 'Escape', ctrl: false, alt: false, shift: false, description: 'Close dialogs/menus', category: 'General' },

  // Navigation
  NEW_CHAT: { key: 'n', ctrl: true, alt: false, shift: false, description: 'New conversation', category: 'Navigation' },
  SEARCH: { key: 'f', ctrl: true, alt: false, shift: false, description: 'Search in conversation', category: 'Navigation' },
  TOGGLE_SIDEBAR: { key: 'b', ctrl: true, alt: false, shift: false, description: 'Toggle sidebar', category: 'Navigation' },

  // Message Actions
  FOCUS_INPUT: { key: 'i', ctrl: true, alt: false, shift: false, description: 'Focus message input', category: 'Message Actions' },
  SEND_MESSAGE: { key: 'Enter', ctrl: false, alt: false, shift: false, description: 'Send message', category: 'Message Actions' },
  NEW_LINE: { key: 'Enter', ctrl: false, alt: false, shift: true, description: 'New line in input', category: 'Message Actions' },
  STOP_STREAMING: { key: 'Escape', ctrl: false, alt: false, shift: false, description: 'Stop AI response', category: 'Message Actions' },

  // Settings
  OPEN_SETTINGS: { key: ',', ctrl: true, alt: false, shift: false, description: 'Open settings', category: 'Settings' },
  TOGGLE_ADVANCED: { key: 'a', ctrl: true, alt: false, shift: true, description: 'Toggle advanced options', category: 'Settings' },

  // Search Navigation
  SEARCH_NEXT: { key: 'Enter', ctrl: false, alt: false, shift: false, description: 'Next search result', category: 'Search' },
  SEARCH_PREV: { key: 'Enter', ctrl: false, alt: false, shift: true, description: 'Previous search result', category: 'Search' },
};

/**
 * Check if a keyboard event matches a shortcut definition
 */
const matchesShortcut = (event, shortcut) => {
  return (
    event.key === shortcut.key &&
    event.ctrlKey === shortcut.ctrl &&
    event.altKey === shortcut.alt &&
    event.shiftKey === shortcut.shift
  );
};

/**
 * Format shortcut for display
 */
export const formatShortcut = (shortcut) => {
  const parts = [];

  if (shortcut.ctrl) parts.push('Ctrl');
  if (shortcut.alt) parts.push('Alt');
  if (shortcut.shift) parts.push('Shift');

  // Format key name
  let keyName = shortcut.key;
  if (keyName === ' ') keyName = 'Space';
  else if (keyName.length === 1) keyName = keyName.toUpperCase();

  parts.push(keyName);

  return parts.join(' + ');
};

/**
 * Hook to register keyboard shortcuts
 * @param {Object} handlers - Object mapping shortcut names to handler functions
 * @param {boolean} enabled - Whether shortcuts are enabled
 */
export const useKeyboardShortcuts = (handlers = {}, enabled = true) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event) => {
      // Don't trigger shortcuts when typing in inputs (except for specific ones)
      const isInputFocused =
        event.target.tagName === 'INPUT' ||
        event.target.tagName === 'TEXTAREA' ||
        event.target.isContentEditable;

      // Check each registered handler
      for (const [shortcutName, handler] of Object.entries(handlers)) {
        const shortcut = SHORTCUTS[shortcutName];
        if (!shortcut) continue;

        // Skip if matches
        if (matchesShortcut(event, shortcut)) {
          // Allow some shortcuts even when input is focused
          const allowInInput = ['SEND_MESSAGE', 'NEW_LINE', 'ESCAPE', 'STOP_STREAMING', 'SEARCH'];

          if (isInputFocused && !allowInInput.includes(shortcutName)) {
            continue;
          }

          event.preventDefault();
          handler(event);
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers, enabled]);
};

/**
 * Group shortcuts by category
 */
export const getShortcutsByCategory = () => {
  const categories = {};

  for (const [name, shortcut] of Object.entries(SHORTCUTS)) {
    const category = shortcut.category;
    if (!categories[category]) {
      categories[category] = [];
    }
    categories[category].push({ name, ...shortcut });
  }

  return categories;
};
