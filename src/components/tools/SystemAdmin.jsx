import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Send, AlertTriangle, CheckCircle, XCircle, Loader2, Shield, Info } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import '../../styles/SystemAdmin.css';

const SystemAdmin = () => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    // Check if Claude API key is configured
    const claudeApiKey = localStorage.getItem('claude_api_key');
    if (!claudeApiKey) {
      const errorMessage = {
        id: Date.now(),
        role: 'assistant',
        content: 'Please configure your Claude API key in Settings first.',
        isError: true,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: inputText,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setStreamingMessage('');

    try {
      // Create abort controller for streaming
      abortControllerRef.current = new AbortController();

      const response = await fetch('http://localhost:3001/api/system-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-claude-api-key': claudeApiKey
        },
        body: JSON.stringify({
          query: inputText,
          conversationHistory: messages.slice(-10) // Last 10 messages for context
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let commandResults = [];
      let explanation = '';
      let risks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));

              if (data.type === 'text') {
                fullResponse += data.content;
                setStreamingMessage(fullResponse);
              } else if (data.type === 'explanation') {
                explanation = data.content;
              } else if (data.type === 'risks') {
                risks = data.risks;
              } else if (data.type === 'command_result') {
                commandResults.push(data.result);
              } else if (data.type === 'error') {
                throw new Error(data.message);
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }

      const assistantMessage = {
        id: Date.now(),
        role: 'assistant',
        content: fullResponse,
        explanation,
        risks,
        commandResults,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMessage]);
      setStreamingMessage('');

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Request aborted');
      } else {
        console.error('Error:', error);
        const errorMessage = {
          id: Date.now(),
          role: 'assistant',
          content: `Error: ${error.message}`,
          isError: true,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderMessage = (message) => {
    const isUser = message.role === 'user';

    return (
      <div key={message.id} className={`system-admin-message ${isUser ? 'user' : 'assistant'}`}>
        <div className="message-header">
          <div className="message-avatar">
            {isUser ? '👤' : '🤖'}
          </div>
          <div className="message-meta">
            <span className="message-role">{isUser ? 'You' : 'System Admin AI'}</span>
            <span className="message-time">{new Date(message.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>

        <div className="message-content">
          {message.isError ? (
            <div className="error-message">
              <AlertTriangle size={16} />
              <span>{message.content}</span>
            </div>
          ) : (
            <ReactMarkdown>{message.content}</ReactMarkdown>
          )}

          {/* Show risks if any */}
          {message.risks && message.risks.length > 0 && (
            <div className="risks-section">
              <div className="risks-header">
                <Shield size={16} />
                <strong>Security Analysis</strong>
              </div>
              <ul className="risks-list">
                {message.risks.map((risk, idx) => (
                  <li key={idx} className={`risk-item ${risk.level}`}>
                    <span className="risk-level">{risk.level}</span>
                    <span className="risk-description">{risk.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Show explanation */}
          {message.explanation && (
            <div className="explanation-section">
              <div className="explanation-header">
                <Info size={16} />
                <strong>Explanation</strong>
              </div>
              <div className="explanation-content">
                <ReactMarkdown>{message.explanation}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Show command results */}
          {message.commandResults && message.commandResults.length > 0 && (
            <div className="command-results">
              <div className="command-results-header">
                <Terminal size={16} />
                <strong>Command Results</strong>
              </div>
              {message.commandResults.map((result, idx) => (
                <div key={idx} className="command-result">
                  <div className="command-result-header">
                    <code className="command-text">{result.command}</code>
                    {result.success ? (
                      <CheckCircle size={14} className="success-icon" />
                    ) : (
                      <XCircle size={14} className="error-icon" />
                    )}
                  </div>
                  <pre className="command-output">{result.output || result.error}</pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="system-admin-container">
      <div className="system-admin-header">
        <div className="header-title">
          <Shield size={24} />
          <div>
            <h2>System Administrator AI</h2>
            <p className="header-subtitle">Secure system management powered by Claude Code</p>
          </div>
        </div>
        <div className="security-badge">
          <Shield size={14} />
          <span>High Security Mode</span>
        </div>
      </div>

      <div className="system-admin-info-banner">
        <Info size={16} />
        <div>
          <strong>What can I help you with?</strong>
          <p>Ask me about system performance, resource usage, running processes, or request system optimizations. All actions require your approval and include security analysis.</p>
        </div>
      </div>

      <div className="system-admin-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <Terminal size={48} />
            <h3>System Admin Assistant</h3>
            <p>Ask me anything about your system:</p>
            <div className="example-queries">
              <button onClick={() => setInputText("Why is my PC running slow?")} className="example-query">
                "Why is my PC running slow?"
              </button>
              <button onClick={() => setInputText("What processes are using the most memory?")} className="example-query">
                "What processes are using the most memory?"
              </button>
              <button onClick={() => setInputText("Check disk space usage")} className="example-query">
                "Check disk space usage"
              </button>
              <button onClick={() => setInputText("Optimize system performance")} className="example-query">
                "Optimize system performance"
              </button>
            </div>
          </div>
        )}

        {messages.map(renderMessage)}

        {streamingMessage && (
          <div className="system-admin-message assistant streaming">
            <div className="message-header">
              <div className="message-avatar">🤖</div>
              <div className="message-meta">
                <span className="message-role">System Admin AI</span>
                <span className="message-time">Now</span>
              </div>
            </div>
            <div className="message-content">
              <ReactMarkdown>{streamingMessage}</ReactMarkdown>
              <span className="streaming-cursor">▊</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="system-admin-input">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your system... (Press Enter to send, Shift+Enter for new line)"
          disabled={isLoading}
          rows={2}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !inputText.trim()}
          className="send-button"
        >
          {isLoading ? <Loader2 size={20} className="spinning" /> : <Send size={20} />}
        </button>
      </div>
    </div>
  );
};

export default SystemAdmin;
