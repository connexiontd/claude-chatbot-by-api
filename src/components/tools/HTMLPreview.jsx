import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, RefreshCw } from 'lucide-react';

const HTMLPreview = () => {
  const [html, setHtml] = useState(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HTML Preview</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      padding: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: rgba(255, 255, 255, 0.1);
      padding: 30px;
      border-radius: 12px;
      backdrop-filter: blur(10px);
    }
    h1 {
      margin-top: 0;
    }
    button {
      background: white;
      color: #667eea;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: bold;
    }
    button:hover {
      transform: scale(1.05);
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Welcome to HTML Preview!</h1>
    <p>Edit the HTML on the left and see the live preview here.</p>
    <button onclick="alert('Hello from HTML Preview!')">Click Me!</button>
  </div>
</body>
</html>`);
  const [copied, setCopied] = useState(false);
  const [copiedRendered, setCopiedRendered] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (iframeRef.current) {
      const iframe = iframeRef.current;
      const document = iframe.contentDocument || iframe.contentWindow.document;
      document.open();
      document.write(html);
      document.close();
    }
  }, [html]);

  const handleCopy = () => {
    navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyRendered = async () => {
    if (iframeRef.current) {
      try {
        const iframe = iframeRef.current;
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const bodyContent = iframeDoc.body;

        if (bodyContent) {
          const htmlContent = bodyContent.innerHTML;
          const plainText = bodyContent.innerText;

          // Create a ClipboardItem with both HTML and plain text
          const blob = new Blob([htmlContent], { type: 'text/html' });
          const textBlob = new Blob([plainText], { type: 'text/plain' });

          const clipboardItem = new ClipboardItem({
            'text/html': blob,
            'text/plain': textBlob
          });

          await navigator.clipboard.write([clipboardItem]);
          setCopiedRendered(true);
          setTimeout(() => setCopiedRendered(false), 2000);
        }
      } catch (error) {
        console.error('Failed to copy rendered content:', error);
        // Fallback
        const iframe = iframeRef.current;
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        navigator.clipboard.writeText(iframeDoc.body.innerText);
        setCopiedRendered(true);
        setTimeout(() => setCopiedRendered(false), 2000);
      }
    }
  };

  const handleRefresh = () => {
    if (iframeRef.current) {
      const iframe = iframeRef.current;
      const document = iframe.contentDocument || iframe.contentWindow.document;
      document.open();
      document.write(html);
      document.close();
    }
  };

  return (
    <div className="tool-wrapper">
      <div className="tool-split-view">
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">HTML Code</span>
            <button
              className="tool-copy-btn"
              onClick={handleCopy}
              title={copied ? 'Copied!' : 'Copy HTML'}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            className="tool-editor html-editor"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="Enter HTML here..."
            spellCheck="false"
          />
        </div>

        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">Live Preview</span>
            <div className="tool-button-group">
              <button
                className="tool-copy-btn"
                onClick={handleCopyRendered}
                title={copiedRendered ? 'Copied!' : 'Copy rendered content'}
              >
                {copiedRendered ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedRendered ? 'Copied!' : 'Copy'}</span>
              </button>
              <button
                className="tool-action-btn"
                onClick={handleRefresh}
                title="Refresh preview"
              >
                <RefreshCw size={16} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
          <div className="html-preview-container">
            <iframe
              ref={iframeRef}
              className="html-preview-iframe"
              title="HTML Preview"
              sandbox="allow-scripts allow-modals"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HTMLPreview;
