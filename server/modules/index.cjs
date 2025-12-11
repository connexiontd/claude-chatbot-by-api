/**
 * Modules Index - Registry de todos los módulos del sistema
 * Facilita la carga y gestión de módulos
 */

const conversationsModule = require('./conversations/index.cjs');

/**
 * Inicializa todos los módulos
 */
async function initializeAllModules() {
  console.log('🚀 Initializing all modules...');

  try {
    // Inicializar módulo de conversaciones
    await conversationsModule.initializeServices();

    console.log('✅ All modules initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing modules:', error);
    throw error;
  }
}

/**
 * Obtiene todos los routers de módulos
 * @returns {Array} Array de { path, router }
 */
function getAllRouters() {
  return [
    {
      path: '/api/v2/conversations',
      router: conversationsModule.router
    }
    // Aquí se pueden añadir más módulos en el futuro:
    // { path: '/api/v2/images', router: imagesModule.router },
    // { path: '/api/v2/users', router: usersModule.router },
  ];
}

module.exports = {
  initializeAllModules,
  getAllRouters,

  // Módulos individuales
  conversations: conversationsModule
};
