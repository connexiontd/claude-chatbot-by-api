/**
 * Server V2 - Servidor modular con sistema de plugins
 * Carga dinámicamente todos los módulos y sus rutas
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { moduleLoader } = require('./core/moduleLoader.cjs');
const modules = require('./modules/index.cjs');

const app = express();
const PORT = process.env.PORT || 3002; // Puerto diferente para no conflictar

// ============================================================================
// Middleware
// ============================================================================

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// ============================================================================
// Health Check
// ============================================================================

app.get('/health', (req, res) => {
  res.json({
    success: true,
    server: 'claude-chatbot-v2',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    modules: moduleLoader.listModules()
  });
});

// ============================================================================
// Module Loading
// ============================================================================

/**
 * Carga todos los módulos y sus rutas
 */
async function loadModules() {
  console.log('📦 Loading modules...');

  try {
    // Inicializar todos los módulos
    await modules.initializeAllModules();

    // Registrar módulos en el module loader
    moduleLoader.register('conversations', modules.conversations);

    // Cargar rutas de todos los módulos
    const routers = modules.getAllRouters();

    routers.forEach(({ path, router }) => {
      app.use(path, router);
      moduleLoader.registerRoutes(path, router);
      console.log(`✅ Routes registered: ${path}`);
    });

    console.log('✨ All modules loaded successfully');
  } catch (error) {
    console.error('❌ Error loading modules:', error);
    throw error;
  }
}

// ============================================================================
// Server Startup
// ============================================================================

async function startServer() {
  try {
    // Cargar módulos primero
    await loadModules();

    // ============================================================================
    // Error Handling (DESPUÉS de cargar módulos)
    // ============================================================================

    // 404 handler
    app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.path
      });
    });

    // Global error handler
    app.use((error, req, res, next) => {
      console.error('❌ Server error:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error'
      });
    });

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log('');
      console.log('╔════════════════════════════════════════════════╗');
      console.log('║   🚀 Claude Chatbot Server V2 (Modular)       ║');
      console.log('╚════════════════════════════════════════════════╝');
      console.log('');
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(`✅ Health check: http://localhost:${PORT}/health`);
      console.log(`✅ API Base: http://localhost:${PORT}/api/v2`);
      console.log('');
      console.log('📚 Available endpoints:');
      console.log('   - GET    /api/v2/conversations');
      console.log('   - POST   /api/v2/conversations');
      console.log('   - GET    /api/v2/conversations/:id');
      console.log('   - PUT    /api/v2/conversations/:id');
      console.log('   - DELETE /api/v2/conversations/:id');
      console.log('   - POST   /api/v2/conversations/:id/messages');
      console.log('   - POST   /api/v2/conversations/:id/auto-title');
      console.log('   - GET    /api/v2/conversations/:id/export');
      console.log('   - GET    /api/v2/conversations/:id/download');
      console.log('');
      console.log('🎯 Modules loaded:');
      moduleLoader.listModules().forEach(name => {
        console.log(`   ✓ ${name}`);
      });
      console.log('');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Manejo de señales de terminación
process.on('SIGTERM', () => {
  console.log('⚠️ SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('⚠️ SIGINT received, shutting down gracefully...');
  process.exit(0);
});

// Iniciar servidor
startServer();

module.exports = app;
