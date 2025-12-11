/**
 * Auto Title Service - Generación automática de títulos usando Claude API
 * Analiza el primer mensaje del usuario y genera un título descriptivo
 */

const Anthropic = require('@anthropic-ai/sdk');

class AutoTitleService {
  constructor(apiKey = null) {
    this.apiKey = apiKey || process.env.ANTHROPIC_API_KEY;
    this.client = null;
    this.model = 'claude-3-5-haiku-20241022'; // Modelo rápido y económico para títulos
  }

  /**
   * Inicializa el servicio
   */
  init() {
    if (!this.apiKey) {
      console.warn('⚠️ AutoTitleService: No API key provided, auto-titling will be disabled');
      return;
    }

    this.client = new Anthropic({ apiKey: this.apiKey });
    console.log('✅ AutoTitleService initialized');
  }

  /**
   * Genera un título automático basado en el contenido del mensaje
   * @param {string} userMessage - Primer mensaje del usuario
   * @returns {Promise<string>} Título generado
   */
  async generateTitle(userMessage) {
    // Si no hay cliente configurado, retornar título por defecto
    if (!this.client) {
      console.warn('⚠️ AutoTitleService not initialized, using default title');
      return this.generateFallbackTitle(userMessage);
    }

    try {
      // Limitar longitud del mensaje para no desperdiciar tokens
      const truncatedMessage = userMessage.length > 500
        ? userMessage.substring(0, 500) + '...'
        : userMessage;

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 50, // Títulos cortos
        temperature: 0.3, // Menos creatividad, más consistencia
        messages: [{
          role: 'user',
          content: this.buildPrompt(truncatedMessage)
        }]
      });

      const title = response.content[0].text.trim();

      // Limpiar el título (remover comillas, puntos finales, etc.)
      const cleanTitle = this.cleanTitle(title);

      console.log(`✅ Auto-title generated: "${cleanTitle}"`);
      return cleanTitle;

    } catch (error) {
      console.error('❌ Error generating auto-title:', error.message);
      return this.generateFallbackTitle(userMessage);
    }
  }

  /**
   * Construye el prompt para generar el título
   * @param {string} message - Mensaje del usuario
   * @returns {string} Prompt para Claude
   */
  buildPrompt(message) {
    return `Based on this user message, generate a concise, descriptive title (max 6 words, no quotes):

User message: "${message}"

Title:`;
  }

  /**
   * Limpia el título generado
   * @param {string} title - Título a limpiar
   * @returns {string} Título limpio
   */
  cleanTitle(title) {
    let clean = title
      .replace(/^["']|["']$/g, '') // Remover comillas al inicio/fin
      .replace(/\.$/, '') // Remover punto final
      .trim();

    // Limitar longitud (máximo 60 caracteres)
    if (clean.length > 60) {
      clean = clean.substring(0, 57) + '...';
    }

    // Si está vacío, usar fallback
    if (!clean) {
      clean = 'New Chat';
    }

    return clean;
  }

  /**
   * Genera un título de respaldo basado en las primeras palabras del mensaje
   * @param {string} message - Mensaje del usuario
   * @returns {string} Título de respaldo
   */
  generateFallbackTitle(message) {
    if (!message || message.trim().length === 0) {
      return 'New Chat';
    }

    // Tomar las primeras 6 palabras
    const words = message.trim().split(/\s+/).slice(0, 6);
    let title = words.join(' ');

    // Limitar longitud
    if (title.length > 50) {
      title = title.substring(0, 47) + '...';
    }

    return title;
  }

  /**
   * Genera título para una conversación completa (análisis de contexto)
   * @param {Array} messages - Array de mensajes de la conversación
   * @returns {Promise<string>} Título generado
   */
  async generateTitleFromConversation(messages) {
    if (!this.client || messages.length === 0) {
      return 'New Chat';
    }

    // Usar solo los primeros mensajes para contexto
    const firstMessages = messages
      .slice(0, 3)
      .map(m => `${m.role}: ${m.content.substring(0, 200)}`)
      .join('\n');

    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 50,
        temperature: 0.3,
        messages: [{
          role: 'user',
          content: `Based on this conversation, generate a concise title (max 6 words, no quotes):

${firstMessages}

Title:`
        }]
      });

      const title = response.content[0].text.trim();
      return this.cleanTitle(title);

    } catch (error) {
      console.error('❌ Error generating title from conversation:', error.message);
      return 'Chat Conversation';
    }
  }

  /**
   * Configura la API key dinámicamente
   * @param {string} apiKey - Nueva API key
   */
  setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.client = new Anthropic({ apiKey: this.apiKey });
    console.log('✅ AutoTitleService API key updated');
  }

  /**
   * Verifica si el servicio está disponible
   * @returns {boolean} true si está disponible
   */
  isAvailable() {
    return this.client !== null;
  }
}

module.exports = { AutoTitleService };
