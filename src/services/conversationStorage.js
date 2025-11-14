const STORAGE_KEY = 'claude_conversations';

export class ConversationStorage {
  static getAllConversations() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  static saveConversation(conversation) {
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
