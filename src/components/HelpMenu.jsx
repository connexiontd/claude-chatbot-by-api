/**
 * Help Menu Component
 * Shows all available keyboard shortcuts and commands
 */

import React from 'react';
import { X, Keyboard, Info, Zap } from 'lucide-react';
import { getShortcutsByCategory, formatShortcut } from '../hooks/useKeyboardShortcuts';
import '../styles/HelpMenu.css';

const HelpMenu = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcutsByCategory = getShortcutsByCategory();

  return (
    <div className="help-menu-overlay" onClick={onClose}>
      <div className="help-menu-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="help-menu-header">
          <div className="help-menu-title">
            <Keyboard size={24} />
            <h2>Keyboard Shortcuts & Commands</h2>
          </div>
          <button className="help-menu-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="help-menu-content">
          {/* Keyboard Shortcuts Section */}
          <div className="help-section">
            <div className="help-section-header">
              <Keyboard size={18} />
              <h3>Keyboard Shortcuts</h3>
            </div>

            <div className="shortcuts-grid">
              {Object.entries(shortcutsByCategory).map(([category, shortcuts]) => (
                <div key={category} className="shortcuts-category">
                  <h4 className="category-title">{category}</h4>
                  <div className="shortcuts-list">
                    {shortcuts.map((shortcut) => (
                      <div key={shortcut.name} className="shortcut-item">
                        <span className="shortcut-description">{shortcut.description}</span>
                        <kbd className="shortcut-key">{formatShortcut(shortcut)}</kbd>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Special Commands Section */}
          <div className="help-section">
            <div className="help-section-header">
              <Zap size={18} />
              <h3>Special Features</h3>
            </div>

            <div className="features-list">
              <div className="feature-item">
                <div className="feature-icon">🎨</div>
                <div className="feature-content">
                  <strong>Image Generation</strong>
                  <p>Enable in Advanced Options. Claude can generate images using DALL-E 3.</p>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">🔊</div>
                <div className="feature-content">
                  <strong>Text-to-Speech</strong>
                  <p>Enable Auto TTS to hear Claude's responses. Configure voice and speed in settings.</p>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">🌐</div>
                <div className="feature-content">
                  <strong>Web Search</strong>
                  <p>Enable in Advanced Options. Claude can search the web for current information. Use deep_search for detailed analysis.</p>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">🧠</div>
                <div className="feature-content">
                  <strong>Thinking Mode</strong>
                  <p>Enable extended thinking for complex reasoning tasks.</p>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">🔍</div>
                <div className="feature-content">
                  <strong>Search in Conversation</strong>
                  <p>Use Ctrl+F to search through messages. Navigate with Enter (next) or Shift+Enter (previous).</p>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">⏹️</div>
                <div className="feature-content">
                  <strong>Stop Streaming</strong>
                  <p>Press Escape or click Stop button to cancel Claude's response.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tips Section */}
          <div className="help-section">
            <div className="help-section-header">
              <Info size={18} />
              <h3>Tips & Tricks</h3>
            </div>

            <div className="tips-list">
              <div className="tip-item">
                <strong>💡 Artifacts:</strong> Claude can create interactive code, documents, and visualizations that appear in a side panel.
              </div>
              <div className="tip-item">
                <strong>💡 Conversation Management:</strong> Click on a conversation title to rename it. Delete conversations from the sidebar.
              </div>
              <div className="tip-item">
                <strong>💡 Audio Playback:</strong> Messages with auto-generated audio show a play button. Control playback speed and voice in settings.
              </div>
              <div className="tip-item">
                <strong>💡 Deep Web Search:</strong> When Claude searches the web, it can fetch and analyze full page content for more detailed answers.
              </div>
              <div className="tip-item">
                <strong>💡 API Keys:</strong> Configure your Anthropic and OpenAI API keys in Settings to unlock all features.
              </div>
            </div>
          </div>
        </div>

        <div className="help-menu-footer">
          <p>Press <kbd>?</kbd> anytime to open this help menu</p>
        </div>
      </div>
    </div>
  );
};

export default HelpMenu;
