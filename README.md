# Claude Chatbot by API

Chatbot web moderno y elegante que utiliza la API de Claude (Anthropic) para conversaciones inteligentes con interfaz de usuario avanzada.

## 🚀 Características

- ✅ Interfaz de chat moderna y responsive
- ✅ Integración con Claude API (Anthropic)
- ✅ Gestión de conversaciones múltiples
- ✅ Títulos automáticos con IA
- ✅ Sistema de backup automático
- ✅ Herramientas integradas:
  - JSON Viewer
  - Flowchart Builder
  - System Admin
  - Web Crawler
- ✅ Almacenamiento local de conversaciones
- ✅ Modo oscuro/claro

## 📋 Requisitos

- Node.js (v16 o superior)
- npm o yarn
- API Key de Claude (Anthropic)

## 🔧 Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/connexiontd/claude-chatbot-by-api.git
cd claude-chatbot-by-api
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` y agrega tu API key de Claude:

```env
VITE_CLAUDE_API_KEY=tu-api-key-aqui
PORT=3000
```

### 4. Iniciar el servidor de desarrollo

```bash
npm run dev
```

El chatbot estará disponible en `http://localhost:5173`

## 🏗️ Estructura del Proyecto

```
claude-chatbot-by-api/
├── src/
│   ├── components/      # Componentes React
│   │   ├── Chat.jsx
│   │   ├── Settings.jsx
│   │   └── tools/       # Herramientas integradas
│   ├── services/        # Servicios API
│   │   ├── claudeApi.js
│   │   └── webCrawler.js
│   └── App.jsx
├── server/              # Backend Node.js
│   └── modules/
│       └── conversations/
├── dist/                # Build de producción
├── .env.example         # Plantilla de variables
└── package.json
```

## 🛠️ Tecnologías

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **API**: Claude (Anthropic)
- **Styling**: CSS moderno
- **Storage**: LocalStorage

## 📝 Uso

1. **Iniciar conversación**: Escribe tu mensaje en el chat
2. **Nueva conversación**: Click en el botón "+"
3. **Cambiar conversación**: Selecciona de la lista lateral
4. **Configuración**: Click en el ícono de ajustes
5. **Herramientas**: Accede desde el menú de herramientas

## 🔐 Seguridad

- **NUNCA** commitees tu archivo `.env` con API keys reales
- Usa `.env.example` como plantilla
- Las API keys deben estar en variables de entorno
- Lee `SECURITY.md` para más información

## 🚀 Deployment

### Build de producción

```bash
npm run build
```

Los archivos estarán en `dist/`

### Desplegar en servidor

```bash
npm start
```

## 🧪 Testing

```bash
npm test
```

## 📚 Documentación Adicional

- [FEATURES.md](FEATURES.md) - Lista completa de características
- [BACKUP_SYSTEM.md](BACKUP_SYSTEM.md) - Sistema de respaldo
- [GUIA-RESPALDO.md](GUIA-RESPALDO.md) - Guía de respaldo

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es de código abierto.

## 📧 Contacto

Para preguntas o sugerencias, abre un issue en GitHub.

---

**Nota**: Este proyecto requiere una API key válida de Claude (Anthropic). Obtén la tuya en https://console.anthropic.com/
