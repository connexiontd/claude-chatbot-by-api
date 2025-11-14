#!/bin/bash

# Script de Restauración - Claude Chatbot Pro
# Uso: ./restore.sh [archivo-backup.tar.gz]

BACKUP_DIR="$HOME/claude-chatbot-backups"

if [ -z "$1" ]; then
    echo "📦 Backups disponibles:"
    echo ""
    ls -lh "$BACKUP_DIR" 2>/dev/null | grep claude-chatbot-backup
    echo ""
    echo "📖 Uso: ./restore.sh [nombre-del-backup.tar.gz]"
    echo "📖 Ejemplo: ./restore.sh claude-chatbot-backup-20251114-120000.tar.gz"
    exit 0
fi

BACKUP_FILE="$1"

# Buscar el archivo en varias ubicaciones
if [ -f "$BACKUP_FILE" ]; then
    BACKUP_PATH="$BACKUP_FILE"
elif [ -f "$BACKUP_DIR/$BACKUP_FILE" ]; then
    BACKUP_PATH="$BACKUP_DIR/$BACKUP_FILE"
else
    echo "❌ No se encontró el archivo: $BACKUP_FILE"
    exit 1
fi

echo "🔄 Restaurando proyecto desde backup..."
echo "📁 Archivo: $BACKUP_PATH"

# Extraer backup
cd "$HOME"
tar -xzf "$BACKUP_PATH"

if [ $? -eq 0 ]; then
    echo "✅ Proyecto restaurado exitosamente!"
    echo ""
    echo "📍 Ubicación: $HOME/claude-chatbot"
    echo ""
    echo "🔧 Próximos pasos:"
    echo "1. cd ~/claude-chatbot"
    echo "2. npm install"
    echo "3. npm run dev (Terminal 1)"
    echo "4. node server.js (Terminal 2)"
else
    echo "❌ Error al restaurar backup"
    exit 1
fi
