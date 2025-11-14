import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { User, Bot, Image, FileText, Copy, Check, Volume2, Edit2, RotateCw } from 'lucide-react';
import ArtifactButton from './ArtifactButton';
import { parseArtifacts } from '../services/artifactParser';
import '../styles/ChatMessage.css';

// Code block component with copy button
const CodeBlock = ({ language, children }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(String(children));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-language">{language || 'code'}</span>
        <button className="code-copy-btn" onClick={handleCopy} title={copied ? 'Copied!' : 'Copy code'}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={language || 'text'}
        PreTag="div"
        wrapLines={false}
        wrapLongLines={false}
        customStyle={{
          margin: 0,
          borderRadius: '0 0 8px 8px',
          fontSize: '13px',
          maxWidth: '100%',
          overflowX: 'auto'
        }}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    </div>
  );
};

const ChatMessage = ({
  message,
  isStreaming = false,
  onArtifactClick,
  onEdit,
  onRegenerate,
  isLastAssistantMessage = false
}) => {
  const isUser = message.role === 'user';
  const [showActions, setShowActions] = useState(false);
  const [showInlineArtifact, setShowInlineArtifact] = useState(false);

  // Extract text content (memoized to avoid recalculation)
  const text = useMemo(() => {
    return typeof message.content === 'string'
      ? message.content
      : message.content[0]?.text || '';
  }, [message.content]);

  // Detect artifacts in message (memoized to avoid expensive regex on every render)
  const artifacts = useMemo(() => {
    return !isUser ? parseArtifacts(text) : [];
  }, [isUser, text]);

  const hasArtifacts = artifacts.length > 0;

  // Check if artifact is large enough to auto-open panel
  const isArtifactLarge = (artifact) => {
    if (!artifact || !artifact.content) return false;

    const lines = artifact.content.split('\n').length;
    const chars = artifact.content.length;

    // Consider large if more than 20 lines or more than 500 characters
    return lines > 20 || chars > 500;
  };

  const renderContent = () => {
    // Handle user messages with mixed content (text + files)
    if (isUser && Array.isArray(message.content)) {
      return (
        <div className="message-content-mixed">
          {message.content.map((item, index) => {
            if (item.type === 'text') {
              return <div key={index} className="message-text">{item.text}</div>;
            } else if (item.type === 'image') {
              return (
                <div key={index} className="message-attachment">
                  <Image size={16} />
                  <span>Image attached</span>
                </div>
              );
            } else if (item.type === 'document') {
              return (
                <div key={index} className="message-attachment">
                  <FileText size={16} />
                  <span>Document attached</span>
                </div>
              );
            }
            return null;
          })}
        </div>
      );
    }

    // Regular text content with markdown
    const text = typeof message.content === 'string'
      ? message.content
      : message.content[0]?.text || '';

    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : null;

            return !inline && language ? (
              <CodeBlock language={language}>
                {children}
              </CodeBlock>
            ) : (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    );
  };

  return (
    <div
      className={`chat-message ${isUser ? 'user-message' : 'assistant-message'}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="message-avatar">
        {isUser ? <User size={20} /> : <Bot size={20} />}
      </div>
      <div className="message-content">
        {renderContent()}
        {isStreaming && <span className="streaming-cursor">▊</span>}
        {/* Auto-generated audio */}
        {!isUser && message.autoAudio && !isStreaming && (
          <div className="auto-audio-player">
            <div className="auto-audio-header">
              <Volume2 size={14} />
              <span className="auto-audio-label">
                Auto TTS ({message.autoAudio.voice}, {message.autoAudio.speed}x)
              </span>
            </div>
            <audio
              controls
              className="auto-audio-element"
              src={`data:audio/mpeg;base64,${message.autoAudio.base64}`}
            >
              Your browser does not support the audio element.
            </audio>
          </div>
        )}
        {hasArtifacts && !isStreaming && (
          <div className="artifact-container">
            <ArtifactButton
              artifact={artifacts[0]}
              onClick={() => {
                const artifact = artifacts[0];
                // Only open panel for large artifacts
                if (isArtifactLarge(artifact)) {
                  onArtifactClick && onArtifactClick(artifact);
                } else {
                  // Toggle inline view for small artifacts
                  setShowInlineArtifact(!showInlineArtifact);
                }
              }}
            />
            {!isArtifactLarge(artifacts[0]) && (
              <span className="artifact-size-badge">
                {showInlineArtifact ? 'Hide' : 'Show'} snippet
              </span>
            )}
          </div>
        )}
        {/* Inline artifact view for small snippets */}
        {hasArtifacts && !isStreaming && showInlineArtifact && !isArtifactLarge(artifacts[0]) && (
          <div className="inline-artifact">
            <CodeBlock language={artifacts[0].language || 'text'}>
              {artifacts[0].content}
            </CodeBlock>
          </div>
        )}
        {/* Message actions */}
        {!isStreaming && showActions && (
          <div className="message-actions">
            {isUser && onEdit && (
              <button
                className="message-action-btn"
                onClick={() => onEdit(message)}
                title="Edit message"
              >
                <Edit2 size={14} />
                <span>Edit</span>
              </button>
            )}
            {!isUser && isLastAssistantMessage && onRegenerate && (
              <button
                className="message-action-btn"
                onClick={onRegenerate}
                title="Regenerate response"
              >
                <RotateCw size={14} />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
// Only re-render if message content, streaming state, or position changes
export default React.memo(ChatMessage, (prevProps, nextProps) => {
  return (
    prevProps.message.content === nextProps.message.content &&
    prevProps.isStreaming === nextProps.isStreaming &&
    prevProps.isLastAssistantMessage === nextProps.isLastAssistantMessage &&
    prevProps.message.autoAudio === nextProps.message.autoAudio
  );
});
