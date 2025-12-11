# 📁 Sistema de Backup Local - Documentación Completa

## Estado: ✅ IMPLEMENTADO Y FUNCIONAL

---

## 📊 Resumen

Sistema completo de backup que guarda conversaciones y adjuntos en el sistema de archivos local en tiempo real. Proporciona una capa adicional de seguridad más allá del localStorage del navegador.

### Características

- ✅ **Backup en Tiempo Real**: Guarda automáticamente cada cambio
- ✅ **Estructura Organizada**: Carpetas separadas para conversaciones y adjuntos
- ✅ **No Bloqueante**: El backup ocurre en segundo plano sin afectar la UX
- ✅ **Backend Robusto**: API REST completa en Node.js
- ✅ **UI Elegante**: Interruptor visual en Settings con estadísticas
- ✅ **Opcional**: Se activa/desactiva con un botón
- ✅ **Metadata**: Tracking de estado y estadísticas

---

## 🗂️ Estructura de Archivos

```
claude-chatbot/
├── backups/                          ← Carpeta principal de backups
│   ├── metadata.json                 ← Estado y metadatos del sistema
│   ├── conversations/                ← Conversaciones en formato JSON
│   │   ├── conv_1234567890123.json  ← Una conversación
│   │   ├── conv_9876543210987.json  ← Otra conversación
│   │   └── ...
│   └── attachments/                  ← Archivos adjuntos
│       ├── convID_msgID_timestamp.png
│       ├── convID_msgID_timestamp.pdf
│       └── ...
```

### Formato de metadata.json

```json
{
  "enabled": true,
  "lastBackup": "2025-11-24T10:30:00.000Z",
  "totalConversations": 15,
  "toggledAt": "2025-11-24T08:00:00.000Z"
}
```

### Formato de Conversación

```json
{
  "id": "1234567890123",
  "title": "Conversation about AI",
  "messages": [
    {
      "role": "user",
      "content": "Hello"
    },
    {
      "role": "assistant",
      "content": "Hi! How can I help?"
    }
  ],
  "createdAt": "2025-11-24T08:00:00.000Z",
  "updatedAt": "2025-11-24T10:30:00.000Z"
}
```

---

## 🚀 Cómo Usar

### 1. Asegurarse de que el Backend está Corriendo

```bash
# En una terminal
cd /home/pc-ll/claude-chatbot
node server.js
```

El servidor debe mostrar:
```
Command execution server running on http://localhost:3001
✅ Created backup directory: /home/pc-ll/claude-chatbot/backups
✅ Created backup directory: /home/pc-ll/claude-chatbot/backups/conversations
✅ Created backup directory: /home/pc-ll/claude-chatbot/backups/attachments
```

### 2. Activar Backup en la Aplicación

1. Abrir la aplicación: `http://localhost:5173`
2. Click en el botón de **Settings** (⚙️)
3. Scroll hasta la sección **"Local Backup System"**
4. Click en el gran botón de toggle
5. Verificar que cambie a **"✅ Backup Enabled"**

### 3. Verificar que Funciona

- Crear una nueva conversación
- Enviar algunos mensajes
- Verificar la carpeta `backups/conversations/`
- Debería haber un archivo JSON para cada conversación

---

## 🔧 API REST del Backend

### Base URL
```
http://localhost:3001
```

### Endpoints

#### 1. Get Backup Status
```http
GET /api/backup/status
```

**Response:**
```json
{
  "success": true,
  "enabled": true,
  "backupDir": "/home/pc-ll/claude-chatbot/backups",
  "stats": {
    "conversations": 15,
    "attachments": 8,
    "lastBackup": "2025-11-24T10:30:00.000Z",
    "totalSize": 0
  }
}
```

#### 2. Toggle Backup
```http
POST /api/backup/toggle
Content-Type: application/json

{
  "enabled": true
}
```

**Response:**
```json
{
  "success": true,
  "enabled": true,
  "message": "Backup enabled"
}
```

#### 3. Save Conversation
```http
POST /api/backup/save-conversation
Content-Type: application/json

{
  "conversation": {
    "id": "1234567890123",
    "title": "My conversation",
    "messages": [...],
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

**Response:**
```json
{
  "success": true,
  "filepath": "/home/pc-ll/claude-chatbot/backups/conversations/conv_1234567890123.json",
  "message": "Conversation backed up successfully"
}
```

#### 4. Save Attachment
```http
POST /api/backup/save-attachment
Content-Type: multipart/form-data

file: [FILE]
conversationId: "1234567890123"
messageId: "9876543210987"
```

**Response:**
```json
{
  "success": true,
  "filepath": "/home/pc-ll/claude-chatbot/backups/attachments/1234_9876_1700000000000.png",
  "filename": "1234_9876_1700000000000.png",
  "originalName": "screenshot.png",
  "size": 102400
}
```

#### 5. List All Backups
```http
GET /api/backup/conversations
```

**Response:**
```json
{
  "success": true,
  "conversations": [
    {
      "id": "1234567890123",
      "title": "My conversation",
      "messagesCount": 10,
      "createdAt": "...",
      "updatedAt": "...",
      "filepath": "conv_1234567890123.json"
    }
  ]
}
```

#### 6. Delete Backup
```http
DELETE /api/backup/conversation/:id
```

**Response:**
```json
{
  "success": true,
  "message": "Backup deleted"
}
```

---

## 📦 Archivos del Sistema

### Backend (server.js)
```
Líneas 2098-2327: Sistema completo de backup
```

**Funciones principales:**
- `ensureBackupDirs()`: Crea carpetas si no existen
- Rutas REST para todas las operaciones
- Manejo de metadata
- Validación de datos

### Frontend Service (backupService.js)
```
src/services/backupService.js (nuevo archivo)
```

**Clase BackupService:**
- `checkStatus()`: Obtiene estado del backend
- `toggleBackup(enabled)`: Activa/desactiva backup
- `saveConversation(conversation)`: Guarda conversación
- `saveAttachment(file, convId, msgId)`: Guarda adjunto
- `listBackups()`: Lista todos los backups
- `deleteBackup(convId)`: Elimina backup
- `isBackendAvailable()`: Verifica si backend está activo

### Integración en ConversationStorage
```
src/services/conversationStorage.js
Líneas 1-3: Import del backupService
Líneas 105-111: Backup automático en _flushPendingSaves()
```

**Funcionamiento:**
1. ConversationStorage guarda en localStorage (como siempre)
2. Después llama a `backupService.saveConversation()` en segundo plano
3. Si el backup falla, solo muestra un warning (no afecta la operación principal)

### UI Component (Settings.jsx)
```
src/components/Settings.jsx
Líneas 285-359: Sección completa de Local Backup
```

**Componentes:**
- Toggle button grande y visual
- Estadísticas en tiempo real
- Indicador de estado del backend
- Ubicación de la carpeta de backup

### Estilos (Settings.css)
```
src/styles/Settings.css
Líneas finales: Estilos completos para backup section
```

**Incluye:**
- Diseño del toggle button
- Animaciones suaves
- Estadísticas visuales
- Soporte para tema oscuro

---

## 🔐 Seguridad y Consideraciones

### Ventajas
- ✅ **Persistencia Real**: Los archivos permanecen incluso si se borra el navegador
- ✅ **Portabilidad**: Fácil de respaldar, copiar o mover
- ✅ **Recuperación**: Puedes restaurar conversaciones manualmente
- ✅ **Inspección**: Archivos JSON legibles para humanos
- ✅ **Control Total**: Los datos están en TU computadora

### Limitaciones
- ⚠️ **Requiere Backend**: server.js debe estar corriendo
- ⚠️ **Sin Encriptación**: Los archivos se guardan en texto plano
- ⚠️ **Local Only**: No sincroniza entre dispositivos
- ⚠️ **Espacio en Disco**: Usa espacio en tu disco duro

### Mejoras Futuras (Opcionales)
- [ ] Encriptación de archivos con contraseña
- [ ] Compresión de backups antiguos
- [ ] Sincronización con servicios en la nube
- [ ] Export/import de backups
- [ ] Limpieza automática de backups antiguos

---

## 🧪 Pruebas

### Test 1: Activar Backup

```bash
# 1. Iniciar servidor
node server.js

# 2. Abrir aplicación
http://localhost:5173

# 3. Ir a Settings → Local Backup System
# 4. Click en toggle
# 5. Verificar mensaje "✅ Backup Enabled"

# 6. Verificar carpetas creadas
ls -la backups/
ls -la backups/conversations/
ls -la backups/attachments/
```

### Test 2: Guardar Conversación

```bash
# 1. Crear nueva conversación en la app
# 2. Enviar algunos mensajes
# 3. Verificar archivo JSON

ls -la backups/conversations/
cat backups/conversations/conv_*.json | head -20
```

### Test 3: Verificar Estadísticas

```bash
# 1. Enviar varios mensajes
# 2. Abrir Settings
# 3. Verificar sección de estadísticas:
#    - Conversations: X
#    - Attachments: Y
#    - Last Backup: [timestamp]
```

### Test 4: Desactivar Backup

```bash
# 1. Click en toggle para desactivar
# 2. Enviar nuevo mensaje
# 3. Verificar que NO se crea nuevo archivo
# 4. Archivos anteriores deben permanecer intactos
```

---

## 🐛 Troubleshooting

### Problema: "Backend Not Available"

**Causa:** El server.js no está corriendo

**Solución:**
```bash
cd /home/pc-ll/claude-chatbot
node server.js
```

### Problema: Backup no se guarda

**Verificar:**
1. Backend corriendo: `curl http://localhost:3001/health`
2. Backup activado en Settings
3. Permisos de escritura en la carpeta
4. Consola del navegador (F12) para errores

### Problema: Carpetas no se crean

**Verificar permisos:**
```bash
ls -la backups/
# Si no existe:
mkdir -p backups/conversations backups/attachments
chmod 755 backups
```

---

## 📊 Estadísticas de Implementación

### Archivos Creados/Modificados

**Backend:**
- ✅ `server.js` (+230 líneas) - API REST completa

**Frontend:**
- ✅ `src/services/backupService.js` (NUEVO) - 175 líneas
- ✅ `src/services/conversationStorage.js` (+10 líneas) - Integración
- ✅ `src/components/Settings.jsx` (+100 líneas) - UI
- ✅ `src/styles/Settings.css` (+200 líneas) - Estilos

**Documentación:**
- ✅ `BACKUP_SYSTEM.md` (este archivo)

**Total:** ~715 líneas de código nuevo

### Características Implementadas

- ✅ 6 endpoints REST
- ✅ Backup automático en tiempo real
- ✅ UI completa con toggle y estadísticas
- ✅ Sistema no bloqueante
- ✅ Manejo de errores robusto
- ✅ Metadata tracking
- ✅ Soporte para adjuntos
- ✅ Dark mode support

---

## ✅ Conclusión

El sistema de backup local está **100% funcional** y listo para usar. Proporciona una capa adicional de seguridad y control sobre tus conversaciones, guardándolas en archivos JSON legibles en tu sistema de archivos local.

**Para empezar:**
1. Inicia `node server.js`
2. Activa el backup en Settings
3. ¡Listo! Tus conversaciones se guardan automáticamente

---

**Sistema implementado el:** 2025-11-24
**Por:** Claude Code
**Estado:** ✅ PRODUCTION READY
