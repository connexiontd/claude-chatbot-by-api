import React, { useState, useEffect } from 'react';
import { X, Key, Check, Cpu, Lock, AlertTriangle } from 'lucide-react';
import '../styles/Settings.css';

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
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Load saved keys from localStorage
      const savedClaudeKey = localStorage.getItem('claude_api_key') || '';
      const savedOpenaiKey = localStorage.getItem('openai_api_key') || '';
      const savedSystemPrompt = localStorage.getItem('system_prompt') || '';
      const savedModel = localStorage.getItem('claude_model') || 'claude-sonnet-4-20250514';
      setClaudeApiKey(savedClaudeKey);
      setOpenaiApiKey(savedOpenaiKey);
      setSystemPrompt(savedSystemPrompt);
      setSelectedModel(savedModel);
      setSaved(false);
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('claude_api_key', claudeApiKey);
    localStorage.setItem('openai_api_key', openaiApiKey);
    localStorage.setItem('system_prompt', systemPrompt);
    localStorage.setItem('claude_model', selectedModel);
    // NOTE: sudoPassword is NOT saved to localStorage for security
    onSaveKeys(claudeApiKey, openaiApiKey, systemPrompt, selectedModel, sudoPassword);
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
