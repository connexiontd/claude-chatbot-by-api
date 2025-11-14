import React, { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Code, FileText, X, Copy, Download, Play, CheckCircle, Image as ImageIcon, Volume2 } from 'lucide-react';
import '../styles/ArtifactsPanel.css';

const ArtifactsPanel = ({ artifact, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [htmlPreview, setHtmlPreview] = useState(null);

  // Auto-show preview for HTML artifacts (like claude.ai does)
  useEffect(() => {
    if (artifact && artifact.type === 'html') {
      setHtmlPreview(artifact.content);
    } else {
      setHtmlPreview(null);
    }
  }, [artifact]);

  if (!artifact) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(artifact.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    let blob, filename, mimeType;

    if (artifact.type === 'image') {
      // Convert base64 to blob
      const base64 = artifact.content;
      const byteCharacters = atob(base64);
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
      blob = new Blob(byteArrays, { type: 'image/png' });
      filename = (artifact.title || 'image').replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.png';
    } else if (artifact.type === 'audio') {
      // Convert base64 to blob
      const base64 = artifact.content;
      const byteCharacters = atob(base64);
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
      blob = new Blob(byteArrays, { type: 'audio/mpeg' });
      filename = (artifact.title || 'audio').replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.mp3';
    } else {
      blob = new Blob([artifact.content], { type: 'text/plain' });
      filename = artifact.title || 'artifact.txt';
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePreview = () => {
    if (artifact.type === 'html' || artifact.language === 'html') {
      setHtmlPreview(artifact.content);
    } else if (artifact.type === 'react' || artifact.language === 'jsx') {
      // For React components, show a message
      alert('React component preview requires a build step. Copy the code to use it in your project.');
    }
  };

  const getLanguage = () => {
    if (artifact.language) return artifact.language;
    if (artifact.type === 'code') return 'javascript';
    if (artifact.type === 'html') return 'html';
    if (artifact.type === 'react') return 'jsx';
    return 'text';
  };

  const getIcon = () => {
    switch (artifact.type) {
      case 'code':
      case 'html':
      case 'react':
        return <Code size={20} />;
      case 'image':
        return <ImageIcon size={20} />;
      case 'audio':
        return <Volume2 size={20} />;
      default:
        return <FileText size={20} />;
    }
  };

  return (
    <div className="artifacts-panel">
      <div className="artifacts-header">
        <div className="artifacts-title">
          {getIcon()}
          <span>{artifact.title || 'Artifact'}</span>
          {artifact.type === 'html' && (
            <span className="artifact-badge">Live Preview</span>
          )}
        </div>
        <div className="artifacts-actions">
          {artifact.type === 'html' && (
            <button
              className={`artifact-btn ${htmlPreview ? 'active' : ''}`}
              onClick={htmlPreview ? () => setHtmlPreview(null) : handlePreview}
              title={htmlPreview ? 'Show Code' : 'Show Preview'}
            >
              {htmlPreview ? <Code size={16} /> : <Play size={16} />}
            </button>
          )}
          <button
            className="artifact-btn"
            onClick={handleCopy}
            title={copied ? 'Copied!' : 'Copy'}
          >
            {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
          </button>
          <button className="artifact-btn" onClick={handleDownload} title="Download">
            <Download size={16} />
          </button>
          <button className="artifact-btn close-btn" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="artifacts-content">
        {artifact.type === 'image' ? (
          <div className="media-content">
            <img
              src={`data:image/png;base64,${artifact.content}`}
              alt={artifact.title}
              className="artifact-image"
            />
            {artifact.metadata && (
              <div className="media-metadata">
                <p><strong>Prompt:</strong> {artifact.metadata.prompt}</p>
                {artifact.metadata.revised_prompt && (
                  <p><strong>Revised Prompt:</strong> {artifact.metadata.revised_prompt}</p>
                )}
                <p><strong>Size:</strong> {artifact.metadata.size} | <strong>Quality:</strong> {artifact.metadata.quality}</p>
              </div>
            )}
          </div>
        ) : artifact.type === 'audio' ? (
          <div className="media-content">
            <audio
              controls
              className="artifact-audio"
              src={`data:audio/mpeg;base64,${artifact.content}`}
            >
              Your browser does not support the audio element.
            </audio>
            {artifact.metadata && (
              <div className="media-metadata">
                <p><strong>Text:</strong> {artifact.metadata.text}</p>
                <p><strong>Voice:</strong> {artifact.metadata.voice} | <strong>Speed:</strong> {artifact.metadata.speed}x</p>
              </div>
            )}
          </div>
        ) : htmlPreview ? (
          <iframe
            srcDoc={htmlPreview}
            className="html-preview-iframe"
            sandbox="allow-scripts allow-same-origin"
            title="HTML Preview"
          />
        ) : artifact.type === 'text' || artifact.type === 'document' ? (
          <div className="text-content">
            <pre>{artifact.content}</pre>
          </div>
        ) : (
          <SyntaxHighlighter
            language={getLanguage()}
            style={vscDarkPlus}
            showLineNumbers
            wrapLines={false}
            wrapLongLines={false}
            customStyle={{
              margin: 0,
              height: '100%',
              background: '#1e1e1e',
              maxWidth: '100%',
              overflowX: 'auto'
            }}
          >
            {artifact.content}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
};

export default ArtifactsPanel;
