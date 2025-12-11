import { backupService } from './backupService.js';

const STORAGE_KEY = 'claude_conversations';

// Debounce timer for batching saves
let saveTimeout = null;
let pendingSaves = new Map(); // conversation.id -> conversation

export class ConversationStorage {
  static getAllConversations() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return [];

      const conversations = JSON.parse(data);

      // Validate that it's an array
      if (!Array.isArray(conversations)) {
        console.error('Conversations data is not an array, resetting');
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
        return [];
      }

      // Validate each conversation has required fields
      const validConversations = conversations.filter(conv => {
        return conv &&
               typeof conv.id === 'string' &&
               typeof conv.title === 'string' &&
               Array.isArray(conv.messages);
      });

      // If some conversations were invalid, save the cleaned version
      if (validConversations.length !== conversations.length) {
        console.warn(`Removed ${conversations.length - validConversations.length} invalid conversations`);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(validConversations));
      }

      return validConversations;
    } catch (error) {
      console.error('Error reading conversations from localStorage:', error);
      // If JSON parse fails, reset storage
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
  }

  // Debounced save - batches multiple saves into one
  static saveConversation(conversation) {
    // Validate conversation before saving
    if (!conversation || !conversation.id || !conversation.title || !Array.isArray(conversation.messages)) {
      console.error('Invalid conversation data, skipping save:', conversation);
      return conversation;
    }

    // Store in pending saves
    pendingSaves.set(conversation.id, conversation);

    // Clear existing timeout
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }

    // Schedule batch save after 300ms of inactivity
    saveTimeout = setTimeout(() => {
      this._flushPendingSaves();
    }, 300);

    return conversation;
  }

  // Immediate save (use only when necessary, e.g., before page unload)
  static saveConversationImmediate(conversation) {
    const conversations = this.getAllConversations();
    const existingIndex = conversations.findIndex(c => c.id === conversation.id);

    if (existingIndex !== -1) {
      conversations[existingIndex] = conversation;
    } else {
      conversations.push(conversation);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    return conversation;
  }

  // Internal method to flush all pending saves at once
  static _flushPendingSaves() {
    if (pendingSaves.size === 0) return;

    const conversations = this.getAllConversations();

    // Apply all pending updates
    pendingSaves.forEach((conversation, id) => {
      const existingIndex = conversations.findIndex(c => c.id === id);
      if (existingIndex !== -1) {
        conversations[existingIndex] = conversation;
      } else {
        conversations.push(conversation);
      }
    });

    // Single localStorage write for all changes
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));

    // Backup updated conversations to file system (non-blocking)
    pendingSaves.forEach((conversation) => {
      backupService.saveConversation(conversation).catch(error => {
        // Silent fail - backup is optional
        console.warn('Backup failed (non-critical):', error.message);
      });
    });

    // Clear pending saves
    pendingSaves.clear();
    saveTimeout = null;
  }

  static deleteConversation(conversationId) {
    const conversations = this.getAllConversations();
    const filtered = conversations.filter(c => c.id !== conversationId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  }

  static getConversation(conversationId) {
    // Flush pending saves to ensure we get the latest version
    this._flushPendingSaves();

    const conversations = this.getAllConversations();
    return conversations.find(c => c.id === conversationId);
  }

  static createNewConversation() {
    return {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  static updateConversationTitle(conversationId, title) {
    const conversations = this.getAllConversations();
    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
      conversation.title = title;
      conversation.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    }
  }
}
