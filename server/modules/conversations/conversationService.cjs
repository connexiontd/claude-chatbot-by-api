/**
 * Conversation Service - Gestión de conversaciones (CRUD completo)
 * Sistema completamente nuevo, sin dependencias del código viejo
 */

const fs = require('fs').promises;
const path = require('path');

class ConversationService {
  constructor(storageDir = null) {
    // Directorio de almacenamiento
    this.storageDir = storageDir || path.join(__dirname, '../../../data/conversations');
    this.conversations = new Map(); // Cache en memoria
  }

  /**
   * Inicializa el servicio (crea directorios necesarios)
   */
  async init() {
    try {
      await fs.mkdir(this.storageDir, { recursive: true });
      console.log(`📁 Conversations storage initialized: ${this.storageDir}`);

      // Cargar conversaciones existentes
      await this.loadAll();
    } catch (error) {
      console.error('❌ Error initializing ConversationService:', error);
      throw error;
    }
  }

  /**
   * Carga todas las conversaciones desde el disco
   */
  async loadAll() {
    try {
      const files = await fs.readdir(this.storageDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));

      for (const file of jsonFiles) {
        const filePath = path.join(this.storageDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const conversation = JSON.parse(content);
        this.conversations.set(conversation.id, conversation);
      }

      console.log(`📚 Loaded ${this.conversations.size} conversations`);
    } catch (error) {
      console.error('❌ Error loading conversations:', error);
    }
  }

  /**
   * Obtiene todas las conversaciones
   * @returns {Array} Array de conversaciones
   */
  getAll() {
    return Array.from(this.conversations.values())
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Obtiene una conversación por ID
   * @param {string} id - ID de la conversación
   * @returns {Object|null} Conversación o null
   */
  getById(id) {
    return this.conversations.get(id) || null;
  }

  /**
   * Crea una nueva conversación
   * @param {Object} data - Datos iniciales de la conversación
   * @returns {Object} Conversación creada
   */
  async create(data = {}) {
    const conversation = {
      id: data.id || `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: data.title || 'New Chat',
      messages: data.messages || [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      metadata: data.metadata || {}
    };

    // Guardar en memoria
    this.conversations.set(conversation.id, conversation);

    // Guardar en disco
    await this.saveToDisk(conversation);

    console.log(`✅ Conversation created: ${conversation.id}`);
    return conversation;
  }

  /**
   * Actualiza una conversación existente
   * @param {string} id - ID de la conversación
   * @param {Object} updates - Datos a actualizar
   * @returns {Object|null} Conversación actualizada o null
   */
  async update(id, updates) {
    const conversation = this.conversations.get(id);

    if (!conversation) {
      console.error(`❌ Conversation not found: ${id}`);
      return null;
    }

    // Aplicar actualizaciones
    const updated = {
      ...conversation,
      ...updates,
      id: conversation.id, // Nunca cambiar el ID
      createdAt: conversation.createdAt, // Nunca cambiar createdAt
      updatedAt: Date.now()
    };

    // Actualizar en memoria
    this.conversations.set(id, updated);

    // Guardar en disco
    await this.saveToDisk(updated);

    console.log(`✅ Conversation updated: ${id}`);
    return updated;
  }

  /**
   * Añade un mensaje a una conversación
   * @param {string} id - ID de la conversación
   * @param {Object} message - Mensaje a añadir
   * @returns {Object|null} Conversación actualizada o null
   */
  async addMessage(id, message) {
    const conversation = this.conversations.get(id);

    if (!conversation) {
      console.error(`❌ Conversation not found: ${id}`);
      return null;
    }

    const newMessage = {
      id: message.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role: message.role,
      content: message.content,
      timestamp: message.timestamp || Date.now(),
      ...message
    };

    conversation.messages.push(newMessage);
    conversation.updatedAt = Date.now();

    // Actualizar en memoria
    this.conversations.set(id, conversation);

    // Guardar en disco
    await this.saveToDisk(conversation);

    return conversation;
  }

  /**
   * Elimina una conversación
   * @param {string} id - ID de la conversación
   * @returns {boolean} true si se eliminó, false si no existía
   */
  async delete(id) {
    const conversation = this.conversations.get(id);

    if (!conversation) {
      console.error(`❌ Conversation not found: ${id}`);
      return false;
    }

    // Eliminar de memoria
    this.conversations.delete(id);

    // Eliminar del disco
    const filePath = path.join(this.storageDir, `${id}.json`);
    try {
      await fs.unlink(filePath);
      console.log(`✅ Conversation deleted: ${id}`);
      return true;
    } catch (error) {
      console.error(`❌ Error deleting conversation file: ${error.message}`);
      return false;
    }
  }

  /**
   * Guarda una conversación en disco
   * @param {Object} conversation - Conversación a guardar
   */
  async saveToDisk(conversation) {
    const filePath = path.join(this.storageDir, `${conversation.id}.json`);

    try {
      await fs.writeFile(filePath, JSON.stringify(conversation, null, 2), 'utf-8');
    } catch (error) {
      console.error(`❌ Error saving conversation to disk: ${error.message}`);
      throw error;
    }
  }

  /**
   * Busca conversaciones por término
   * @param {string} query - Término de búsqueda
   * @returns {Array} Conversaciones que coinciden
   */
  search(query) {
    const lowerQuery = query.toLowerCase();

    return Array.from(this.conversations.values())
      .filter(conv => {
        // Buscar en título
        if (conv.title.toLowerCase().includes(lowerQuery)) {
          return true;
        }

        // Buscar en mensajes
        return conv.messages.some(msg =>
          msg.content.toLowerCase().includes(lowerQuery)
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Obtiene estadísticas
   * @returns {Object} Estadísticas del sistema
   */
  getStats() {
    const conversations = Array.from(this.conversations.values());
    const totalMessages = conversations.reduce((sum, conv) => sum + conv.messages.length, 0);

    return {
      totalConversations: conversations.length,
      totalMessages,
      averageMessagesPerConversation: conversations.length > 0
        ? (totalMessages / conversations.length).toFixed(2)
        : 0,
      storageDir: this.storageDir
    };
  }
}

module.exports = { ConversationService };
