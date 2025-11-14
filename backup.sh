#!/bin/bash

# Script de Backup Automático - Claude Chatbot Pro
# Uso: ./backup.sh

BACKUP_DIR="$HOME/claude-chatbot-backups"
PROJECT_DIR="$HOME/claude-chatbot"
DATE=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="claude-chatbot-backup-$DATE.tar.gz"

# Crear directorio de backups si no existe
mkdir -p "$BACKUP_DIR"

echo "🔄 Creando backup del proyecto..."
echo "📁 Destino: $BACKUP_DIR/$BACKUP_NAME"

# Crear backup (excluyendo node_modules y logs)
cd "$HOME"
tar -czf "$BACKUP_DIR/$BACKUP_NAME" \
  --exclude='claude-chatbot/node_modules' \
  --exclude='claude-chatbot/logs' \
  --exclude='claude-chatbot/dist' \
  claude-chatbot/

# Verificar que se creó
if [ -f "$BACKUP_DIR/$BACKUP_NAME" ]; then
    SIZE=$(du -h "$BACKUP_DIR/$BACKUP_NAME" | cut -f1)
    echo "✅ Backup creado exitosamente!"
    echo "📊 Tamaño: $SIZE"
    echo "📍 Ubicación: $BACKUP_DIR/$BACKUP_NAME"
    
    # Mostrar backups existentes
    echo ""
    echo "📂 Backups disponibles:"
    ls -lh "$BACKUP_DIR" | grep claude-chatbot-backup
    
    # Contar backups
    COUNT=$(ls -1 "$BACKUP_DIR"/claude-chatbot-backup-*.tar.gz 2>/dev/null | wc -l)
    echo ""
    echo "📦 Total de backups: $COUNT"
else
    echo "❌ Error al crear backup"
    exit 1
fi
