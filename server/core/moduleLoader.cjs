/**
 * Module Loader - Sistema de carga modular de funcionalidades
 * Permite registrar y cargar módulos dinámicamente sin acoplar el código
 */

class ModuleLoader {
  constructor() {
    this.modules = new Map();
    this.routes = new Map();
  }

  /**
   * Registra un nuevo módulo en el sistema
   * @param {string} name - Nombre del módulo
   * @param {Object} module - Instancia del módulo
   */
  register(name, module) {
    if (this.modules.has(name)) {
      console.warn(`⚠️ Module "${name}" already registered, overwriting...`);
    }

    this.modules.set(name, module);
    console.log(`✅ Module registered: ${name}`);

    return this;
  }

  /**
   * Obtiene un módulo por su nombre
   * @param {string} name - Nombre del módulo
   * @returns {Object|null} Instancia del módulo o null
   */
  get(name) {
    const module = this.modules.get(name);

    if (!module) {
      console.error(`❌ Module "${name}" not found`);
      return null;
    }

    return module;
  }

  /**
   * Registra rutas de un módulo
   * @param {string} basePath - Ruta base del módulo (ej: '/api/v2/conversations')
   * @param {Router} router - Express router con las rutas del módulo
   */
  registerRoutes(basePath, router) {
    this.routes.set(basePath, router);
    console.log(`🛣️ Routes registered: ${basePath}`);
    return this;
  }

  /**
   * Obtiene todas las rutas registradas
   * @returns {Map} Mapa de rutas
   */
  getRoutes() {
    return this.routes;
  }

  /**
   * Lista todos los módulos registrados
   * @returns {Array} Array de nombres de módulos
   */
  listModules() {
    return Array.from(this.modules.keys());
  }

  /**
   * Verifica si un módulo está registrado
   * @param {string} name - Nombre del módulo
   * @returns {boolean}
   */
  has(name) {
    return this.modules.has(name);
  }

  /**
   * Inicializa todos los módulos que tengan método init()
   */
  async initializeAll() {
    console.log('🚀 Initializing all modules...');

    for (const [name, module] of this.modules.entries()) {
      if (typeof module.init === 'function') {
        try {
          await module.init();
          console.log(`✅ Module initialized: ${name}`);
        } catch (error) {
          console.error(`❌ Error initializing module ${name}:`, error.message);
        }
      }
    }

    console.log('✨ All modules initialized');
  }
}

// Singleton instance
const moduleLoader = new ModuleLoader();

module.exports = { moduleLoader, ModuleLoader };
