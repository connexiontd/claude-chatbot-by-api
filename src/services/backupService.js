/**
 * Local Backup Service
 * Manages backup of conversations and attachments to local file system via backend
 */

const BACKEND_URL = 'http://localhost:3001';

export class BackupService {
  constructor() {
    this.enabled = false;
    this.checkStatus();
  }

  /**
   * Check if backup is enabled and get status
   */
  async checkStatus() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/status`);
      const data = await response.json();

      if (data.success) {
        this.enabled = data.enabled;
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error checking backup status:', error);
      return null;
    }
  }

  /**
   * Enable or disable local backup
   */
  async toggleBackup(enabled) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ enabled }),
      });

      const data = await response.json();

      if (data.success) {
        this.enabled = enabled;
        console.log(`📁 Local backup ${enabled ? 'enabled' : 'disabled'}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error toggling backup:', error);
      return false;
    }
  }

  /**
   * Save conversation to local file system
   * @param {Object} conversation - The conversation object to save
   */
  async saveConversation(conversation) {
    if (!this.enabled) {
      return { success: true, skipped: true };
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/save-conversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ conversation }),
      });

      const data = await response.json();

      if (data.success && !data.skipped) {
        console.log(`💾 Conversation backed up: ${conversation.title}`);
      }

      return data;
    } catch (error) {
      console.error('Error saving conversation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Save attachment to local file system
   * @param {File} file - The file to save
   * @param {string} conversationId - ID of the conversation
   * @param {string} messageId - ID of the message
   */
  async saveAttachment(file, conversationId, messageId) {
    if (!this.enabled) {
      return { success: true, skipped: true };
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('conversationId', conversationId);
      formData.append('messageId', messageId);

      const response = await fetch(`${BACKEND_URL}/api/backup/save-attachment`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success && !data.skipped) {
        console.log(`📎 Attachment backed up: ${file.name}`);
      }

      return data;
    } catch (error) {
      console.error('Error saving attachment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get list of all backed up conversations
   */
  async listBackups() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/conversations`);
      const data = await response.json();

      return data.success ? data.conversations : [];
    } catch (error) {
      console.error('Error listing backups:', error);
      return [];
    }
  }

  /**
   * Delete a conversation backup
   * @param {string} conversationId - ID of the conversation to delete
   */
  async deleteBackup(conversationId) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/conversation/${conversationId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        console.log(`🗑️ Backup deleted: ${conversationId}`);
      }

      return data;
    } catch (error) {
      console.error('Error deleting backup:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Backup all existing conversations at once
   * @param {Array} conversations - Array of all conversations to backup
   */
  async backupAllConversations(conversations) {
    if (!this.enabled) {
      return { success: false, error: 'Backup is not enabled' };
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/backup/backup-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ conversations }),
      });

      const data = await response.json();

      if (data.success && !data.skipped) {
        console.log(`📦 Bulk backup complete: ${data.successCount}/${data.total} conversations`);
      }

      return data;
    } catch (error) {
      console.error('Error in bulk backup:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if backend is available
   */
  async isBackendAvailable() {
    try {
      const response = await fetch(`${BACKEND_URL}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(2000), // 2 second timeout
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
export const backupService = new BackupService();
