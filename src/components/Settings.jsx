import React, { useState, useEffect } from 'react';
import { X, Key, Check, Cpu, Lock, AlertTriangle, HardDrive, FolderOpen, Upload } from 'lucide-react';
import '../styles/Settings.css';
import { backupService } from '../services/backupService';
import { ConversationStorage } from '../services/conversationStorage';

const CLAUDE_MODELS = [
  {
    id: 'claude-sonnet-4-20250514',
    name: 'Claude Sonnet 4.5',
    description: 'Best balance of speed and intelligence'
  },
  {
    id: 'claude-opus-4-20250514',
    name: 'Claude Opus 4',
    description: 'Most capable model, best for complex tasks'
  },
  {
    id: 'claude-3-5-sonnet-20241022',
    name: 'Claude 3.5 Sonnet',
    description: 'Previous generation, very capable'
  },
  {
    id: 'claude-3-5-haiku-20241022',
    name: 'Claude 3.5 Haiku',
    description: 'Fastest model, great for simple tasks'
  }
];

const Settings = ({ isOpen, onClose, onSaveKeys }) => {
  const [claudeApiKey, setClaudeApiKey] = useState('');
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState('claude-sonnet-4-20250514');
  const [sudoPassword, setSudoPassword] = useState('');
  const [temperature, setTemperature] = useState(1.0);
  const [topP, setTopP] = useState(1.0);
  const [saved, setSaved] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [localBackupEnabled, setLocalBackupEnabled] = useState(false);
  const [backupStatus, setBackupStatus] = useState(null);
  const [isBackendAvailable, setIsBackendAvailable] = useState(false);
  const [isBackingUpAll, setIsBackingUpAll] = useState(false);
  const [backupAllResult, setBackupAllResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      // Load saved keys from localStorage
      const savedClaudeKey = localStorage.getItem('claude_api_key') || '';
      const savedOpenaiKey = localStorage.getItem('openai_api_key') || '';
      const savedSystemPrompt = localStorage.getItem('system_prompt') || '';
      const savedModel = localStorage.getItem('claude_model') || 'claude-sonnet-4-20250514';
      const savedTemperature = localStorage.getItem('claude_temperature');
      const savedTopP = localStorage.getItem('claude_top_p');
      setClaudeApiKey(savedClaudeKey);
      setOpenaiApiKey(savedOpenaiKey);
      setSystemPrompt(savedSystemPrompt);
      setSelectedModel(savedModel);
      setTemperature(savedTemperature ? parseFloat(savedTemperature) : 1.0);
      setTopP(savedTopP ? parseFloat(savedTopP) : 1.0);
      setSaved(false);
      setValidationError('');

      // Check backup status
      loadBackupStatus();
    }
  }, [isOpen]);

  const loadBackupStatus = async () => {
    // Check if backend is available
    const available = await backupService.isBackendAvailable();
    setIsBackendAvailable(available);

    if (available) {
      const status = await backupService.checkStatus();
      if (status) {
        setBackupStatus(status);
        setLocalBackupEnabled(status.enabled);
      }
    }
  };

  const handleToggleBackup = async (enabled) => {
    const success = await backupService.toggleBackup(enabled);
    if (success) {
      setLocalBackupEnabled(enabled);
      await loadBackupStatus();
    }
  };

  const handleBackupAllExisting = async () => {
    setIsBackingUpAll(true);
    setBackupAllResult(null);

    try {
      // Get all conversations from localStorage
      const conversations = ConversationStorage.getAllConversations();

      if (conversations.length === 0) {
        setBackupAllResult({ success: true, message: 'No conversations to backup' });
        setIsBackingUpAll(false);
        return;
      }

      // Backup all at once
      const result = await backupService.backupAllConversations(conversations);
      setBackupAllResult(result);

      // Reload status to show updated stats
      await loadBackupStatus();
    } catch (error) {
      setBackupAllResult({ success: false, error: error.message });
    } finally {
      setIsBackingUpAll(false);

      // Clear result after 5 seconds
      setTimeout(() => setBackupAllResult(null), 5000);
    }
  };

  const handleSave = () => {
    // Reset previous validation error
    setValidationError('');

    // Validate Claude API key
    if (claudeApiKey && !claudeApiKey.startsWith('sk-ant-')) {
      setValidationError('Invalid Claude API key. It should start with "sk-ant-"');
      return;
    }

    // Validate OpenAI API key (if provided)
    if (openaiApiKey && !openaiApiKey.startsWith('sk-')) {
      setValidationError('Invalid OpenAI API key. It should start with "sk-"');
      return;
    }

    // Validate temperature and top_p ranges
    if (temperature < 0 || temperature > 1) {
      setValidationError('Temperature must be between 0 and 1');
      return;
    }

    if (topP < 0 || topP > 1) {
      setValidationError('Top P must be between 0 and 1');
      return;
    }

    // All validations passed, save settings
    localStorage.setItem('claude_api_key', claudeApiKey);
    localStorage.setItem('openai_api_key', openaiApiKey);
    localStorage.setItem('system_prompt', systemPrompt);
    localStorage.setItem('claude_model', selectedModel);
    localStorage.setItem('claude_temperature', temperature.toString());
    localStorage.setItem('claude_top_p', topP.toString());
    // NOTE: sudoPassword is NOT saved to localStorage for security
    onSaveKeys(claudeApiKey, openaiApiKey, systemPrompt, selectedModel, sudoPassword, temperature, topP);
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="settings-content">
          <div className="settings-section">
            <label htmlFor="claude-key">
              <Key size={16} />
              Claude API Key
            </label>
            <input
              id="claude-key"
              type="password"
              value={claudeApiKey}
              onChange={(e) => setClaudeApiKey(e.target.value)}
              placeholder="sk-ant-..."
              className="settings-input"
            />
            <p className="settings-help">
              Get your API key from{' '}
              <a href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer">
                console.anthropic.com
              </a>
            </p>
          </div>

          <div className="settings-section">
            <label htmlFor="claude-model">
              <Cpu size={16} />
              Claude Model
            </label>
            <select
              id="claude-model"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="settings-select"
            >
              {CLAUDE_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} - {model.description}
                </option>
              ))}
            </select>
            <p className="settings-help">
              Choose the Claude model to use for conversations
            </p>
          </div>

          <div className="settings-section">
            <label htmlFor="temperature">
              Temperature: {temperature.toFixed(2)}
            </label>
            <input
              id="temperature"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="settings-slider"
            />
            <p className="settings-help">
              Controls randomness: 0 is focused and deterministic, 1 is more creative and varied (default: 1.0)
            </p>
          </div>

          <div className="settings-section">
            <label htmlFor="top-p">
              Top P: {topP.toFixed(2)}
            </label>
            <input
              id="top-p"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={topP}
              onChange={(e) => setTopP(parseFloat(e.target.value))}
              className="settings-slider"
            />
            <p className="settings-help">
              Nucleus sampling: lower values are more focused, higher values allow more diversity (default: 1.0)
            </p>
          </div>

          <div className="settings-section">
            <label htmlFor="openai-key">
              <Key size={16} />
              OpenAI API Key (for voice transcription)
            </label>
            <input
              id="openai-key"
              type="password"
              value={openaiApiKey}
              onChange={(e) => setOpenaiApiKey(e.target.value)}
              placeholder="sk-..."
              className="settings-input"
            />
            <p className="settings-help">
              Get your API key from{' '}
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">
                platform.openai.com
              </a>
            </p>
          </div>

          <div className="settings-section sudo-section">
            <label htmlFor="sudo-password">
              <Lock size={16} />
              Sudo Password (optional, for PC Tools)
            </label>
            <input
              id="sudo-password"
              type="password"
              value={sudoPassword}
              onChange={(e) => setSudoPassword(e.target.value)}
              placeholder="Your sudo password"
              className="settings-input"
            />
            <div className="settings-security-warning">
              <AlertTriangle size={14} />
              <p className="settings-help">
                <strong>Security Note:</strong> Your sudo password is stored in memory only (NOT saved to disk).
                You'll need to re-enter it each time you reload the page. Used for system operations
                that require elevated privileges.
              </p>
            </div>
          </div>

          <div className="settings-section">
            <label htmlFor="system-prompt">
              System Prompt (optional)
            </label>
            <textarea
              id="system-prompt"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="You are a helpful assistant..."
              className="settings-textarea"
              rows={4}
            />
            <p className="settings-help">
              Custom instructions for Claude's behavior
            </p>
          </div>

          <div className="settings-section backup-section">
            <label>
              <HardDrive size={16} />
              Local Backup System
            </label>

            {!isBackendAvailable ? (
              <div className="backup-unavailable">
                <AlertTriangle size={16} />
                <div>
                  <p><strong>Backend Not Available</strong></p>
                  <p className="settings-help">
                    The backup backend (server.js) is not running. Start it with:
                    <code>node server.js</code>
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="backup-toggle-container">
                  <button
                    className={`backup-toggle-btn ${localBackupEnabled ? 'enabled' : 'disabled'}`}
                    onClick={() => handleToggleBackup(!localBackupEnabled)}
                  >
                    <div className="backup-toggle-icon">
                      <FolderOpen size={18} />
                    </div>
                    <div className="backup-toggle-content">
                      <div className="backup-toggle-title">
                        {localBackupEnabled ? '✅ Backup Enabled' : '⚪ Backup Disabled'}
                      </div>
                      <div className="backup-toggle-description">
                        {localBackupEnabled
                          ? 'Conversations are being saved to local file system'
                          : 'Click to enable automatic backup of conversations'}
                      </div>
                    </div>
                    <div className="backup-toggle-switch">
                      <div className={`backup-toggle-slider ${localBackupEnabled ? 'on' : 'off'}`} />
                    </div>
                  </button>
                </div>

                {localBackupEnabled && (
                  <div className="backup-action-container">
                    <button
                      className="backup-all-btn"
                      onClick={handleBackupAllExisting}
                      disabled={isBackingUpAll}
                    >
                      <Upload size={16} />
                      {isBackingUpAll ? 'Backing up...' : 'Backup All Existing Conversations'}
                    </button>

                    {backupAllResult && (
                      <div className={`backup-result ${backupAllResult.success ? 'success' : 'error'}`}>
                        {backupAllResult.success ? (
                          <>
                            <Check size={14} />
                            {backupAllResult.message || `✅ Backed up ${backupAllResult.successCount} conversations`}
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={14} />
                            {backupAllResult.error || 'Backup failed'}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {localBackupEnabled && backupStatus && (
                  <div className="backup-stats">
                    <div className="backup-stat">
                      <span className="backup-stat-label">Conversations:</span>
                      <span className="backup-stat-value">{backupStatus.stats.conversations}</span>
                    </div>
                    <div className="backup-stat">
                      <span className="backup-stat-label">Attachments:</span>
                      <span className="backup-stat-value">{backupStatus.stats.attachments}</span>
                    </div>
                    {backupStatus.stats.lastBackup && (
                      <div className="backup-stat">
                        <span className="backup-stat-label">Last Backup:</span>
                        <span className="backup-stat-value">
                          {new Date(backupStatus.stats.lastBackup).toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="backup-location">
                      <code>{backupStatus.backupDir}</code>
                    </div>
                  </div>
                )}

                <p className="settings-help">
                  <strong>📁 Local Backup:</strong> When enabled, all conversations and attachments
                  are automatically saved to your file system in real-time. This provides an additional
                  layer of data security beyond browser localStorage.
                </p>
              </>
            )}
          </div>

          {validationError && (
            <div className="settings-validation-error">
              <AlertTriangle size={16} />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        <div className="settings-footer">
          <button className="cancel-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className={`save-btn ${saved ? 'saved' : ''}`}
            onClick={handleSave}
            disabled={!claudeApiKey}
          >
            {saved ? (
              <>
                <Check size={16} />
                Saved!
              </>
            ) : (
              'Save'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
