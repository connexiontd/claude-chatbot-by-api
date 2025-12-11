/**
 * Conversations Module - Export Index
 * Punto de entrada único para todo el módulo de conversaciones
 */

const { router, initializeServices, conversationService, autoTitleService, exportService } = require('./routes.cjs');
const { ConversationService } = require('./conversationService.cjs');
const { AutoTitleService } = require('./autoTitleService.cjs');
const { ExportService } = require('./exportService.cjs');

module.exports = {
  // Router principal
  router,

  // Función de inicialización
  initializeServices,

  // Servicios (instancias únicas)
  conversationService,
  autoTitleService,
  exportService,

  // Clases (para crear nuevas instancias si es necesario)
  ConversationService,
  AutoTitleService,
  ExportService
};
