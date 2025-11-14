import React, { useState } from 'react';
import { Volume2, X, Play, Download, Loader2 } from 'lucide-react';
import '../styles/AudioGenerationDialog.css';

const AudioGenerationDialog = ({ isOpen, onClose, onGenerate }) => {
  const [text, setText] = useState('');
  const [voice, setVoice] = useState('alloy');
  const [speed, setSpeed] = useState(1.0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAudio, setGeneratedAudio] = useState(null);

  const voices = [
    { id: 'alloy', name: 'Alloy', description: 'Neutral and balanced' },
    { id: 'echo', name: 'Echo', description: 'Male voice' },
    { id: 'fable', name: 'Fable', description: 'Expressive and warm' },
    { id: 'onyx', name: 'Onyx', description: 'Deep male voice' },
    { id: 'nova', name: 'Nova', description: 'Female voice' },
    { id: 'shimmer', name: 'Shimmer', description: 'Soft female voice' }
  ];

  const handleGenerate = async () => {
    if (!text.trim()) {
      alert('Please enter text to convert to speech');
      return;
    }

    setIsGenerating(true);
    setGeneratedAudio(null);

    try {
      const result = await onGenerate({
        text: text.trim(),
        voice,
        speed: parseFloat(speed)
      });

      if (result.success) {
        setGeneratedAudio(result);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Audio generation error:', error);
      alert('Failed to generate audio. Check console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedAudio || !generatedAudio.base64) return;

    const byteCharacters = atob(generatedAudio.base64);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }

    const blob = new Blob(byteArrays, { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speech_${voice}_${Date.now()}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    setText('');
    setGeneratedAudio(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="audio-dialog-overlay" onClick={handleClose}>
      <div className="audio-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="audio-dialog-header">
          <div className="audio-dialog-title">
            <Volume2 size={24} />
            <span>Generate Speech (Text-to-Speech)</span>
          </div>
          <button className="audio-dialog-close" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        <div className="audio-dialog-content">
          {/* Text Input */}
          <div className="audio-input-section">
            <label className="audio-label">
              Text to Convert
              <span className="audio-char-count">{text.length} / 4096 characters</span>
            </label>
            <textarea
              className="audio-textarea"
              value={text}
              onChange={(e) => setText(e.target.value.substring(0, 4096))}
              placeholder="Enter the text you want to convert to speech..."
              rows={6}
              disabled={isGenerating}
            />
          </div>

          {/* Voice Selection */}
          <div className="audio-input-section">
            <label className="audio-label">Voice</label>
            <div className="voice-grid">
              {voices.map((v) => (
                <button
                  key={v.id}
                  className={`voice-option ${voice === v.id ? 'active' : ''}`}
                  onClick={() => setVoice(v.id)}
                  disabled={isGenerating}
                >
                  <div className="voice-name">{v.name}</div>
                  <div className="voice-description">{v.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Speed Control */}
          <div className="audio-input-section">
            <label className="audio-label">
              Speed: {speed}x
            </label>
            <div className="speed-control">
              <input
                type="range"
                min="0.25"
                max="4.0"
                step="0.25"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="speed-slider"
                disabled={isGenerating}
              />
              <div className="speed-marks">
                <span>0.25x</span>
                <span>1x</span>
                <span>2x</span>
                <span>4x</span>
              </div>
            </div>
          </div>

          {/* Generated Audio Player */}
          {generatedAudio && generatedAudio.base64 && (
            <div className="audio-preview-section">
              <label className="audio-label">Generated Audio</label>
              <div className="audio-player-container">
                <audio
                  controls
                  className="audio-player"
                  src={`data:audio/mpeg;base64,${generatedAudio.base64}`}
                >
                  Your browser does not support the audio element.
                </audio>
                <button className="download-audio-btn" onClick={handleDownload}>
                  <Download size={16} />
                  Download MP3
                </button>
              </div>
            </div>
          )}

          {/* Generate Button */}
          <div className="audio-actions">
            <button
              className="generate-audio-btn"
              onClick={handleGenerate}
              disabled={isGenerating || !text.trim()}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={18} className="spinning" />
                  Generating...
                </>
              ) : (
                <>
                  <Play size={18} />
                  Generate Speech
                </>
              )}
            </button>
          </div>

          {/* Info */}
          <div className="audio-info">
            <p><strong>Note:</strong> The generated audio is in MP3 format and can be downloaded for offline use.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioGenerationDialog;
