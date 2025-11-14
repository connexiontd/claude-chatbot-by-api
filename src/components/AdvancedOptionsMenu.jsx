import React, { useState, useRef, useEffect } from 'react';
import { Settings, Brain, Image, Volume2, Search, ChevronDown, X, AlertCircle } from 'lucide-react';
import '../styles/AdvancedOptionsMenu.css';

const AdvancedOptionsMenu = ({
  options,
  onOptionsChange,
  onClose,
  hasOpenAIKey = false,
  onOpenSettings
}) => {
  const {
    thinkingMode = false,
    imageGeneration = false,
    audioGeneration = false,
    webSearch = false,
    model = 'claude-sonnet-4-20250514',
    autoTTS = false,
    autoTTSVoice = 'alloy',
    autoTTSSpeed = 1.0
  } = options;

  const handleToggle = (key) => {
    const newOptions = { ...options, [key]: !options[key] };
    console.log('🔧 Toggle', key, ':', newOptions[key]);
    console.log('📋 New Options:', newOptions);
    onOptionsChange(newOptions);
  };

  const handleModelChange = (newModel) => {
    onOptionsChange({ ...options, model: newModel });
  };

  const handleTTSVoiceChange = (voice) => {
    onOptionsChange({ ...options, autoTTSVoice: voice });
  };

  const handleTTSSpeedChange = (speed) => {
    onOptionsChange({ ...options, autoTTSSpeed: parseFloat(speed) });
  };

  const models = [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', thinking: false },
    { id: 'claude-3-7-sonnet-20250219', name: 'Claude 3.7 Sonnet (Extended Thinking)', thinking: true },
    { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', thinking: false },
  ];

  const voices = [
    { id: 'alloy', name: 'Alloy', description: 'Neutral' },
    { id: 'echo', name: 'Echo', description: 'Male' },
    { id: 'fable', name: 'Fable', description: 'Warm' },
    { id: 'onyx', name: 'Onyx', description: 'Deep' },
    { id: 'nova', name: 'Nova', description: 'Female' },
    { id: 'shimmer', name: 'Shimmer', description: 'Soft' }
  ];

  return (
    <div className="advanced-options-overlay" onClick={onClose}>
      <div className="advanced-options-menu" onClick={(e) => e.stopPropagation()}>
        <div className="advanced-options-header">
          <div className="advanced-options-title">
            <Settings size={20} />
            <span>Advanced Options</span>
          </div>
          <button className="advanced-options-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="advanced-options-content">
          {/* Model Selection */}
          <div className="options-section">
            <h3 className="options-section-title">Model Selection</h3>
            <div className="model-selector">
              {models.map((m) => (
                <button
                  key={m.id}
                  className={`model-option ${model === m.id ? 'active' : ''}`}
                  onClick={() => handleModelChange(m.id)}
                >
                  {m.thinking && <Brain size={14} />}
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Warning if no OpenAI key */}
          {!hasOpenAIKey && (
            <div className="options-warning">
              <AlertCircle size={16} />
              <div className="warning-text">
                <strong>⚠️ OpenAI API Key Not Configured</strong>
                <p>Image Generation, Audio Generation, and some models require an OpenAI API key. Add it in Settings to enable these features.</p>
              </div>
              <button className="warning-btn" onClick={onOpenSettings}>
                Configure Now
              </button>
            </div>
          )}

          {/* Thinking Mode */}
          <div className="options-section">
            <h3 className="options-section-title">Capabilities</h3>
            <div className="options-toggle-list">
              <div className="options-toggle-item">
                <div className="toggle-info">
                  <div className="toggle-icon thinking-icon">
                    <Brain size={18} />
                  </div>
                  <div className="toggle-text">
                    <div className="toggle-label">Extended Thinking Mode</div>
                    <div className="toggle-description">
                      Use Claude's extended thinking for complex reasoning
                    </div>
                  </div>
                </div>
                <button
                  className={`toggle-switch ${thinkingMode ? 'active' : ''}`}
                  onClick={() => handleToggle('thinkingMode')}
                >
                  <div className="toggle-slider" />
                </button>
              </div>

              <div className={`options-toggle-item ${!hasOpenAIKey ? 'disabled' : ''}`}>
                <div className="toggle-info">
                  <div className="toggle-icon image-icon">
                    <Image size={18} />
                  </div>
                  <div className="toggle-text">
                    <div className="toggle-label">
                      Image Generation (DALL-E)
                      {!hasOpenAIKey && <span className="requires-key"> - Requires OpenAI Key</span>}
                    </div>
                    <div className="toggle-description">
                      Generate images from text descriptions
                    </div>
                  </div>
                </div>
                <button
                  className={`toggle-switch ${imageGeneration ? 'active' : ''}`}
                  onClick={() => hasOpenAIKey && handleToggle('imageGeneration')}
                  disabled={!hasOpenAIKey}
                >
                  <div className="toggle-slider" />
                </button>
              </div>

              <div className={`options-toggle-item ${!hasOpenAIKey ? 'disabled' : ''}`}>
                <div className="toggle-info">
                  <div className="toggle-icon audio-icon">
                    <Volume2 size={18} />
                  </div>
                  <div className="toggle-text">
                    <div className="toggle-label">
                      Audio Generation (TTS)
                      {!hasOpenAIKey && <span className="requires-key"> - Requires OpenAI Key</span>}
                    </div>
                    <div className="toggle-description">
                      Convert text to speech with natural voices
                    </div>
                  </div>
                </div>
                <button
                  className={`toggle-switch ${audioGeneration ? 'active' : ''}`}
                  onClick={() => hasOpenAIKey && handleToggle('audioGeneration')}
                  disabled={!hasOpenAIKey}
                >
                  <div className="toggle-slider" />
                </button>
              </div>

              <div className="options-toggle-item">
                <div className="toggle-info">
                  <div className="toggle-icon search-icon">
                    <Search size={18} />
                  </div>
                  <div className="toggle-text">
                    <div className="toggle-label">Web Search</div>
                    <div className="toggle-description">
                      Search the web for up-to-date information
                    </div>
                  </div>
                </div>
                <button
                  className={`toggle-switch ${webSearch ? 'active' : ''}`}
                  onClick={() => handleToggle('webSearch')}
                >
                  <div className="toggle-slider" />
                </button>
              </div>
            </div>
          </div>

          {/* Auto TTS for Responses */}
          <div className={`options-section ${!hasOpenAIKey ? 'disabled' : ''}`}>
            <h3 className="options-section-title">
              Auto Text-to-Speech for Claude Responses
              {!hasOpenAIKey && <span className="requires-key"> - Requires OpenAI Key</span>}
            </h3>

            <div className="options-toggle-item">
              <div className="toggle-info">
                <div className="toggle-icon audio-icon">
                  <Volume2 size={18} />
                </div>
                <div className="toggle-text">
                  <div className="toggle-label">Enable Auto TTS</div>
                  <div className="toggle-description">
                    Automatically convert Claude's responses to speech (max 4096 chars, excludes artifacts)
                  </div>
                </div>
              </div>
              <button
                className={`toggle-switch ${autoTTS ? 'active' : ''}`}
                onClick={() => hasOpenAIKey && handleToggle('autoTTS')}
                disabled={!hasOpenAIKey}
              >
                <div className="toggle-slider" />
              </button>
            </div>

            {autoTTS && hasOpenAIKey && (
              <div className="tts-config">
                <div className="tts-config-item">
                  <label className="tts-config-label">Voice</label>
                  <div className="voice-selector-compact">
                    {voices.map((v) => (
                      <button
                        key={v.id}
                        className={`voice-btn-compact ${autoTTSVoice === v.id ? 'active' : ''}`}
                        onClick={() => handleTTSVoiceChange(v.id)}
                        title={`${v.name} - ${v.description}`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tts-config-item">
                  <label className="tts-config-label">Speed: {autoTTSSpeed}x</label>
                  <input
                    type="range"
                    min="0.25"
                    max="4.0"
                    step="0.25"
                    value={autoTTSSpeed}
                    onChange={(e) => handleTTSSpeedChange(e.target.value)}
                    className="tts-speed-slider"
                  />
                  <div className="speed-marks-compact">
                    <span>0.25x</span>
                    <span>1x</span>
                    <span>2x</span>
                    <span>4x</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="options-info">
            <p>These options enhance Claude's capabilities with additional features from OpenAI and web search.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedOptionsMenu;
