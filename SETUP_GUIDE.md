# Claude Chatbot Pro - Guía de Configuración 🚀

Esta es tu guía completa para guardar, restaurar y usar este proyecto.

## 📦 Guardar el Proyecto

### Opción 1: Git + GitHub (Recomendado)

```bash
# 1. Inicializar Git (si no lo has hecho)
cd ~/claude-chatbot
git init

# 2. Agregar todos los archivos
git add .

# 3. Hacer el primer commit
git commit -m "Initial commit: Claude Chatbot Pro with all features"

# 4. Crear un repositorio en GitHub (https://github.com/new)
# Luego conectarlo:
git remote add origin https://github.com/TU-USUARIO/claude-chatbot.git
git branch -M main
git push -u origin main
```

### Opción 2: Backup Local

```bash
# Crear un archivo comprimido
cd ~
tar -czf claude-chatbot-backup-$(date +%Y%m%d).tar.gz claude-chatbot/

# El archivo se guardará como: claude-chatbot-backup-YYYYMMDD.tar.gz
# Cópialo a una USB, Google Drive, etc.
```

### Opción 3: Repositorio Privado

```bash
# Si quieres mantenerlo privado
# 1. Crea un repo privado en GitHub/GitLab/Bitbucket
# 2. Sigue los pasos de la Opción 1
```

---

## 🔄 Restaurar el Proyecto

### Desde Git/GitHub

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU-USUARIO/claude-chatbot.git
cd claude-chatbot

# 2. Instalar dependencias
npm install

# 3. Configurar API keys (ver sección abajo)

# 4. Iniciar el proyecto
npm run dev        # Terminal 1 - Frontend
node server.js     # Terminal 2 - Backend
```

### Desde Backup Local

```bash
# 1. Extraer el backup
cd ~
tar -xzf claude-chatbot-backup-YYYYMMDD.tar.gz

# 2. Instalar dependencias
cd claude-chatbot
npm install

# 3. Configurar API keys (ver sección abajo)

# 4. Iniciar el proyecto
npm run dev        # Terminal 1 - Frontend
node server.js     # Terminal 2 - Backend
```

---

## 🔑 Configurar API Keys

Necesitas configurar tus claves API la primera vez:

1. **Abrir la aplicación:** http://localhost:5173 (o el puerto que indique)

2. **Hacer clic en el botón "Configure API Keys"** en la pantalla de bienvenida

3. **Ingresar tus claves:**
   - **Anthropic API Key:** Para usar Claude (requerido)
     - Obtén una en: https://console.anthropic.com/
   - **OpenAI API Key:** Para DALL-E, TTS y Whisper (opcional)
     - Obtén una en: https://platform.openai.com/api-keys

4. **Las claves se guardan en localStorage del navegador** (no en código)

---

## 🚀 Iniciar el Proyecto

Necesitas 2 terminales:

### Terminal 1: Frontend (React + Vite)
```bash
cd ~/claude-chatbot
npm run dev
```
- Se abrirá en: http://localhost:5173 (o siguiente puerto disponible)

### Terminal 2: Backend (Express)
```bash
cd ~/claude-chatbot
node server.js
```
- Se ejecuta en: http://localhost:3001

---

## ✨ Funcionalidades Disponibles

### 🧠 Modos de Claude
- **Normal Mode:** Claude estándar
- **Thinking Mode:** Claude Sonnet con pensamiento extendido
- **PC Tools Mode:** Ejecutar comandos en tu computadora
- **Self-Improvement Mode:** Claude puede modificar su propio código

### 🎨 Generación AI
- **DALL-E 3:** Generación de imágenes
- **TTS (Text-to-Speech):** 6 voces disponibles
- **Auto TTS:** Convierte respuestas de Claude a audio automáticamente

### 🌐 Web Search
- Búsqueda web con DuckDuckGo
- Deep Search: Analiza contenido completo de páginas
- Caché inteligente (5 minutos)

### ⌨️ Keyboard Shortcuts
- `?` - Abrir menú de ayuda
- `Ctrl+N` - Nueva conversación
- `Ctrl+F` - Buscar en conversación
- `Ctrl+B` - Toggle sidebar
- `Ctrl+I` - Focus en input
- `Ctrl+,` - Abrir settings
- `Escape` - Cerrar diálogos / Detener streaming

### 💬 Mensajes
- **Editar:** Hover sobre mensaje de usuario → Click "Edit"
- **Regenerar:** Hover sobre última respuesta → Click "Regenerate"
- **Búsqueda:** Ctrl+F para buscar en conversación
- **Auto-scroll inteligente:** No te empuja si estás leyendo arriba

### 📝 Artefactos
- **Snippets pequeños (<20 líneas):** Vista inline expandible
- **Código grande (>20 líneas):** Panel lateral completo
- Syntax highlighting automático
- Botón de copiar código

---

## 📁 Estructura del Proyecto

```
claude-chatbot/
├── src/
│   ├── components/      # Componentes React
│   ├── services/        # Lógica de negocio
│   ├── hooks/          # Custom React hooks
│   └── styles/         # CSS
├── server.js           # Backend Express
├── package.json        # Dependencias
└── logs/              # Logs del servidor (auto-creado)
```

---

## 🛠️ Dependencias Principales

### Frontend
- React 18
- Vite
- Anthropic SDK
- OpenAI SDK
- Lucide Icons
- React Markdown

### Backend
- Express
- Axios
- Cheerio (web scraping)
- duck-duck-scrape

---

## 🐛 Troubleshooting

### Error: "Port 5173 is in use"
- Vite automáticamente usa el siguiente puerto disponible
- Mira la terminal para ver qué puerto está usando

### Error: "Web search not working"
- DuckDuckGo tiene rate limiting
- Espera 1-4 horas o reinicia tu router para nueva IP
- El sistema tiene fallback a Google automáticamente

### Error: "API key invalid"
- Verifica que copiaste la clave completa
- Asegúrate de tener créditos en tu cuenta
- Para Anthropic: https://console.anthropic.com/
- Para OpenAI: https://platform.openai.com/

### Error: "node_modules not found"
```bash
npm install
```

---

## 💾 Datos Guardados

### Conversaciones
- Se guardan en `localStorage` del navegador
- Persisten entre reinicios
- Usa Export para backup

### API Keys
- Se guardan en `localStorage` del navegador
- **NUNCA se suben a Git** (están en .gitignore)
- Debes reconfigurarlas en cada nuevo navegador/computadora

### Logs del Servidor
- Se guardan en `logs/` (excluido de Git)
- Un archivo por día: `server-YYYY-MM-DD.log`

---

## 🔒 Seguridad

1. **NUNCA** compartas tus API keys
2. **NUNCA** subas archivos con API keys a GitHub
3. El `.gitignore` ya protege archivos sensibles
4. Las claves están en localStorage, no en código

---

## 📞 Soporte

Si necesitas ayuda:
1. Revisa esta guía primero
2. Revisa el menú de ayuda en la app (presiona `?`)
3. Verifica los logs en `logs/`

---

## 🎉 Características Destacadas

✅ Auto-scroll inteligente (no interrumpe tu lectura)  
✅ Artefactos inline para snippets pequeños  
✅ Panel lateral solo para código grande  
✅ Sistema completo de keyboard shortcuts  
✅ Editar y regenerar mensajes  
✅ Búsqueda en conversaciones  
✅ Web search con deep research  
✅ Auto TTS con configuración de voz/velocidad  
✅ Modo thinking para razonamiento complejo  
✅ PC Tools para operaciones del sistema  

---

**¡Disfruta tu chatbot de Claude! 🚀**
