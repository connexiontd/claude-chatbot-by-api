import React, { useState } from 'react';
import { Copy, Check, ChevronRight, ChevronDown } from 'lucide-react';

// JSON Tree Node Component
const JSONNode = ({ name, value, isLast, depth = 0 }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const getValueType = (val) => {
    if (val === null) return 'null';
    if (Array.isArray(val)) return 'array';
    return typeof val;
  };

  const renderValue = (val, name, isLast) => {
    const type = getValueType(val);

    if (type === 'object' && val !== null) {
      const entries = Object.entries(val);
      const hasChildren = entries.length > 0;

      return (
        <div className="json-node">
          <div className="json-line">
            {hasChildren && (
              <button
                className="json-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            )}
            {name && <span className="json-key">"{name}"</span>}
            {name && <span className="json-colon">: </span>}
            <span className="json-bracket">{'{'}</span>
            {!isExpanded && (
              <span className="json-collapsed">
                <span className="json-ellipsis">...</span>
                <span className="json-bracket">{'}'}</span>
              </span>
            )}
          </div>
          {isExpanded && hasChildren && (
            <div className="json-children">
              {entries.map(([key, val], index) => (
                <JSONNode
                  key={key}
                  name={key}
                  value={val}
                  isLast={index === entries.length - 1}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
          {isExpanded && (
            <div className="json-line">
              <span className="json-bracket">{'}'}</span>
              {!isLast && <span className="json-comma">,</span>}
            </div>
          )}
        </div>
      );
    }

    if (type === 'array') {
      const hasChildren = val.length > 0;

      return (
        <div className="json-node">
          <div className="json-line">
            {hasChildren && (
              <button
                className="json-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            )}
            {name && <span className="json-key">"{name}"</span>}
            {name && <span className="json-colon">: </span>}
            <span className="json-bracket">{'['}</span>
            {!isExpanded && (
              <span className="json-collapsed">
                <span className="json-ellipsis">...</span>
                <span className="json-bracket">{']'}</span>
              </span>
            )}
          </div>
          {isExpanded && hasChildren && (
            <div className="json-children">
              {val.map((item, index) => (
                <JSONNode
                  key={index}
                  value={item}
                  isLast={index === val.length - 1}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
          {isExpanded && (
            <div className="json-line">
              <span className="json-bracket">{']'}</span>
              {!isLast && <span className="json-comma">,</span>}
            </div>
          )}
        </div>
      );
    }

    // Primitive values
    let valueClass = `json-value json-${type}`;
    let displayValue = val;

    if (type === 'string') {
      displayValue = `"${val}"`;
    } else if (type === 'null') {
      displayValue = 'null';
    } else {
      displayValue = String(val);
    }

    return (
      <div className="json-node">
        <div className="json-line">
          {name && <span className="json-key">"{name}"</span>}
          {name && <span className="json-colon">: </span>}
          <span className={valueClass}>{displayValue}</span>
          {!isLast && <span className="json-comma">,</span>}
        </div>
      </div>
    );
  };

  return renderValue(value, name, isLast);
};

const JSONViewer = () => {
  const defaultJSON = {
    "name": "Claude Chatbot Pro",
    "version": "2.0.0",
    "features": [
      "Web Search",
      "Image Generation",
      "Text-to-Speech",
      "PC Tools Mode"
    ],
    "config": {
      "apiKeys": {
        "claude": "sk-ant-...",
        "openai": "sk-..."
      },
      "settings": {
        "temperature": 1.0,
        "maxTokens": 32000,
        "autoTTS": false
      }
    },
    "stats": {
      "totalMessages": 1234,
      "activeUsers": 42,
      "uptime": 99.9
    },
    "metadata": {
      "lastUpdated": "2025-11-15",
      "author": "Claude",
      "isProduction": true,
      "tags": null
    }
  };

  const [jsonText, setJsonText] = useState(JSON.stringify(defaultJSON, null, 2));
  const [parsedJSON, setParsedJSON] = useState(defaultJSON);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedFormatted, setCopiedFormatted] = useState(false);

  const handleJSONChange = (text) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      setParsedJSON(parsed);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyFormatted = () => {
    try {
      const formatted = JSON.stringify(parsedJSON, null, 2);
      navigator.clipboard.writeText(formatted);
      setCopiedFormatted(true);
      setTimeout(() => setCopiedFormatted(false), 2000);
    } catch (e) {
      // Invalid JSON, copy as is
      navigator.clipboard.writeText(jsonText);
    }
  };

  const handleFormat = () => {
    try {
      const formatted = JSON.stringify(parsedJSON, null, 2);
      setJsonText(formatted);
      setError(null);
    } catch (e) {
      setError('Cannot format invalid JSON');
    }
  };

  const handleMinify = () => {
    try {
      const minified = JSON.stringify(parsedJSON);
      setJsonText(minified);
      setError(null);
    } catch (e) {
      setError('Cannot minify invalid JSON');
    }
  };

  return (
    <div className="tool-wrapper">
      <div className="tool-split-view">
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">JSON Input</span>
            <div className="tool-button-group">
              <button
                className="tool-action-btn"
                onClick={handleFormat}
                title="Format JSON"
              >
                Format
              </button>
              <button
                className="tool-action-btn"
                onClick={handleMinify}
                title="Minify JSON"
              >
                Minify
              </button>
              <button
                className="tool-copy-btn"
                onClick={handleCopy}
                title={copied ? 'Copied!' : 'Copy JSON'}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
          <textarea
            className="tool-editor json-editor"
            value={jsonText}
            onChange={(e) => handleJSONChange(e.target.value)}
            placeholder="Enter JSON here..."
            spellCheck="false"
          />
          {error && (
            <div className="json-error">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>

        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">Tree View</span>
            <button
              className="tool-copy-btn"
              onClick={handleCopyFormatted}
              title={copiedFormatted ? 'Copied!' : 'Copy formatted'}
            >
              {copiedFormatted ? <Check size={16} /> : <Copy size={16} />}
              <span>{copiedFormatted ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <div className="json-tree-container">
            {!error && parsedJSON && (
              <div className="json-tree">
                <JSONNode value={parsedJSON} isLast={true} />
              </div>
            )}
            {error && (
              <div className="json-tree-error">
                <p>Invalid JSON. Please fix the errors to see the tree view.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JSONViewer;
