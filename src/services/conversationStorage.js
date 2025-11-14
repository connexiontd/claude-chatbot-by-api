const STORAGE_KEY = 'claude_conversations';

// Debounce timer for batching saves
let saveTimeout = null;
let pendingSaves = new Map(); // conversation.id -> conversation

export class ConversationStorage {
  static getAllConversations() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  // Debounced save - batches multiple saves into one
  static saveConversation(conversation) {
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
