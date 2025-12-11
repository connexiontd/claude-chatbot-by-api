/**
 * Conversation Routes - API REST endpoints modulares
 * Expone todas las funcionalidades del sistema de conversaciones
 */

const express = require('express');
const { ConversationService } = require('./conversationService.cjs');
const { AutoTitleService } = require('./autoTitleService.cjs');
const { ExportService } = require('./exportService.cjs');

const router = express.Router();

// Initialize services
const conversationService = new ConversationService();
const autoTitleService = new AutoTitleService();
const exportService = new ExportService();

/**
 * Initialize all services
 */
async function initializeServices() {
  await conversationService.init();
  autoTitleService.init();
  console.log('✅ Conversation module services initialized');
}

// ============================================================================
// CRUD Endpoints
// ============================================================================

/**
 * GET /api/v2/conversations
 * Obtiene todas las conversaciones
 */
router.get('/', (req, res) => {
  try {
    const conversations = conversationService.getAll();

    res.json({
      success: true,
      count: conversations.length,
      conversations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/v2/conversations/:id
 * Obtiene una conversación específica
 */
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const conversation = conversationService.getById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/v2/conversations
 * Crea una nueva conversación
 */
router.post('/', async (req, res) => {
  try {
    const { title, messages, metadata, autoGenerateTitle } = req.body;

    // Crear conversación
    const conversation = await conversationService.create({
      title: title || 'New Chat',
      messages: messages || [],
      metadata: metadata || {}
    });

    // Auto-generar título si se solicita y hay mensajes
    if (autoGenerateTitle && messages && messages.length > 0) {
      const firstUserMessage = messages.find(m => m.role === 'user');

      if (firstUserMessage && autoTitleService.isAvailable()) {
        const generatedTitle = await autoTitleService.generateTitle(firstUserMessage.content);
        await conversationService.update(conversation.id, { title: generatedTitle });
        conversation.title = generatedTitle;
      }
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/v2/conversations/:id
 * Actualiza una conversación
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const conversation = await conversationService.update(id, updates);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/v2/conversations/:id
 * Elimina una conversación
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await conversationService.delete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      message: 'Conversation deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// Message Management
// ============================================================================

/**
 * POST /api/v2/conversations/:id/messages
 * Añade un mensaje a una conversación
 */
router.post('/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const message = req.body;

    const conversation = await conversationService.addMessage(id, message);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// Auto-Title Generation
// ============================================================================

/**
 * POST /api/v2/conversations/:id/auto-title
 * Genera un título automático para la conversación
 */
router.post('/:id/auto-title', async (req, res) => {
  try {
    const { id } = req.params;
    const conversation = conversationService.getById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    if (!autoTitleService.isAvailable()) {
      return res.status(503).json({
        success: false,
        error: 'Auto-title service not available'
      });
    }

    // Generar título desde el primer mensaje del usuario
    const firstUserMessage = conversation.messages.find(m => m.role === 'user');

    if (!firstUserMessage) {
      return res.status(400).json({
        success: false,
        error: 'No user message found in conversation'
      });
    }

    const title = await autoTitleService.generateTitle(firstUserMessage.content);
    const updated = await conversationService.update(id, { title });

    res.json({
      success: true,
      title,
      conversation: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// Export & Download
// ============================================================================

/**
 * GET /api/v2/conversations/:id/export
 * Exporta una conversación a TXT (devuelve el contenido)
 */
router.get('/:id/export', (req, res) => {
  try {
    const { id } = req.params;
    const conversation = conversationService.getById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    const txtContent = exportService.exportToTXT(conversation);

    res.json({
      success: true,
      content: txtContent,
      filename: exportService.generateFileName(conversation)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/v2/conversations/:id/download
 * Descarga una conversación como archivo TXT
 */
router.get('/:id/download', (req, res) => {
  try {
    const { id } = req.params;
    const conversation = conversationService.getById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    const txtContent = exportService.exportToTXT(conversation);
    const filename = exportService.generateFileName(conversation);

    // Set headers for download
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    res.send(txtContent);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/v2/conversations/export-multiple
 * Exporta múltiples conversaciones a un solo archivo TXT
 */
router.post('/export-multiple', (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Array of conversation IDs is required'
      });
    }

    const conversations = ids
      .map(id => conversationService.getById(id))
      .filter(c => c !== null);

    if (conversations.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No conversations found'
      });
    }

    const txtContent = exportService.exportMultipleToTXT(conversations);
    const filename = `conversations_export_${Date.now()}.txt`;

    // Set headers for download
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    res.send(txtContent);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// Search & Statistics
// ============================================================================

/**
 * GET /api/v2/conversations/search/:query
 * Busca conversaciones por término
 */
router.get('/search/:query', (req, res) => {
  try {
    const { query } = req.params;
    const results = conversationService.search(query);

    res.json({
      success: true,
      count: results.length,
      query,
      conversations: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/v2/conversations/stats
 * Obtiene estadísticas del sistema
 */
router.get('/stats', (req, res) => {
  try {
    const stats = conversationService.getStats();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// Module Exports
// ============================================================================

module.exports = {
  router,
  initializeServices,
  conversationService,
  autoTitleService,
  exportService
};
