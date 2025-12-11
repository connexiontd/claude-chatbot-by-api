/**
 * Export Service - Exportación de conversaciones a formato TXT simple
 * Genera archivos TXT legibles por humanos y descargables
 */

class ExportService {
  constructor() {
    this.encoding = 'utf-8';
  }

  /**
   * Exporta una conversación a formato TXT
   * @param {Object} conversation - Conversación a exportar
   * @returns {string} Contenido en formato TXT
   */
  exportToTXT(conversation) {
    if (!conversation) {
      throw new Error('Conversation is required');
    }

    const lines = [];

    // Header
    lines.push('='.repeat(70));
    lines.push(`CONVERSACIÓN: ${conversation.title}`);
    lines.push('='.repeat(70));
    lines.push('');

    // Metadata
    lines.push(`ID: ${conversation.id}`);
    lines.push(`Fecha de creación: ${this.formatDate(conversation.createdAt)}`);
    lines.push(`Última actualización: ${this.formatDate(conversation.updatedAt)}`);
    lines.push(`Total de mensajes: ${conversation.messages.length}`);
    lines.push('');
    lines.push('='.repeat(70));
    lines.push('');

    // Messages
    if (conversation.messages.length === 0) {
      lines.push('[No hay mensajes en esta conversación]');
      lines.push('');
    } else {
      conversation.messages.forEach((message, index) => {
        // Message header
        const role = this.formatRole(message.role);
        const timestamp = message.timestamp
          ? this.formatTime(message.timestamp)
          : '';

        lines.push(`[${role}${timestamp ? ' - ' + timestamp : ''}]`);

        // Message content
        const content = message.content || '[Sin contenido]';
        lines.push(content);
        lines.push('');

        // Separator between messages (except last one)
        if (index < conversation.messages.length - 1) {
          lines.push('-'.repeat(70));
          lines.push('');
        }
      });
    }

    // Footer
    lines.push('='.repeat(70));
    lines.push('FIN DE LA CONVERSACIÓN');
    lines.push('='.repeat(70));
    lines.push('');
    lines.push(`Exportado el: ${this.formatDate(Date.now())}`);

    return lines.join('\n');
  }

  /**
   * Exporta múltiples conversaciones a un solo archivo TXT
   * @param {Array} conversations - Array de conversaciones
   * @returns {string} Contenido en formato TXT
   */
  exportMultipleToTXT(conversations) {
    if (!conversations || conversations.length === 0) {
      throw new Error('At least one conversation is required');
    }

    const lines = [];

    // Main header
    lines.push('*'.repeat(70));
    lines.push('EXPORTACIÓN DE CONVERSACIONES');
    lines.push('*'.repeat(70));
    lines.push('');
    lines.push(`Total de conversaciones: ${conversations.length}`);
    lines.push(`Fecha de exportación: ${this.formatDate(Date.now())}`);
    lines.push('');
    lines.push('*'.repeat(70));
    lines.push('');
    lines.push('');

    // Each conversation
    conversations.forEach((conv, index) => {
      lines.push(this.exportToTXT(conv));

      // Separator between conversations (except last one)
      if (index < conversations.length - 1) {
        lines.push('');
        lines.push('');
        lines.push('█'.repeat(70));
        lines.push('');
        lines.push('');
      }
    });

    return lines.join('\n');
  }

  /**
   * Genera nombre de archivo para una conversación
   * @param {Object} conversation - Conversación
   * @returns {string} Nombre de archivo
   */
  generateFileName(conversation) {
    // Limpiar título para nombre de archivo
    const cleanTitle = conversation.title
      .replace(/[^a-zA-Z0-9\s\-\_]/g, '') // Remover caracteres especiales
      .replace(/\s+/g, '_') // Espacios a guiones bajos
      .substring(0, 50); // Limitar longitud

    const date = new Date(conversation.createdAt);
    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD

    return `${cleanTitle}_${dateStr}_${conversation.id}.txt`;
  }

  /**
   * Formatea una fecha a string legible
   * @param {number} timestamp - Timestamp en milisegundos
   * @returns {string} Fecha formateada
   */
  formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Formatea solo la hora
   * @param {number} timestamp - Timestamp en milisegundos
   * @returns {string} Hora formateada
   */
  formatTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Formatea el rol del mensaje
   * @param {string} role - Rol del mensaje
   * @returns {string} Rol formateado
   */
  formatRole(role) {
    const roleMap = {
      'user': 'Usuario',
      'assistant': 'Asistente',
      'system': 'Sistema'
    };

    return roleMap[role] || role;
  }

  /**
   * Exporta a formato JSON (por si se necesita)
   * @param {Object} conversation - Conversación
   * @returns {string} JSON string
   */
  exportToJSON(conversation) {
    return JSON.stringify(conversation, null, 2);
  }

  /**
   * Exporta estadísticas de una conversación
   * @param {Object} conversation - Conversación
   * @returns {Object} Estadísticas
   */
  getStatistics(conversation) {
    const userMessages = conversation.messages.filter(m => m.role === 'user');
    const assistantMessages = conversation.messages.filter(m => m.role === 'assistant');

    const totalChars = conversation.messages.reduce(
      (sum, m) => sum + (m.content ? m.content.length : 0),
      0
    );

    const avgMessageLength = conversation.messages.length > 0
      ? Math.round(totalChars / conversation.messages.length)
      : 0;

    return {
      totalMessages: conversation.messages.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      totalCharacters: totalChars,
      averageMessageLength: avgMessageLength,
      duration: conversation.updatedAt - conversation.createdAt,
      durationHours: ((conversation.updatedAt - conversation.createdAt) / (1000 * 60 * 60)).toFixed(2)
    };
  }
}

module.exports = { ExportService };
