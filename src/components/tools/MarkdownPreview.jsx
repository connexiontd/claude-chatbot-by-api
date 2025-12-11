import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';

const MarkdownPreview = () => {
  const [markdown, setMarkdown] = useState(`# Welcome to Markdown Preview

## Features
- **Bold text**
- *Italic text*
- \`inline code\`
- [Links](https://example.com)

### Code Block
\`\`\`javascript
const greeting = "Hello, World!";
console.log(greeting);
\`\`\`

### Table
| Feature | Status |
|---------|--------|
| Preview | ✅ |
| Copy | ✅ |

> This is a blockquote

### List
1. First item
2. Second item
3. Third item
`);
  const [copied, setCopied] = useState(false);
  const [copiedRendered, setCopiedRendered] = useState(false);

  const handleCopySource = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyRendered = async () => {
    // Copy rendered HTML with formatting
    const previewElement = document.querySelector('.markdown-preview');
    if (previewElement) {
      try {
        // Get the HTML content
        const htmlContent = previewElement.innerHTML;
        const plainText = previewElement.innerText;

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
      } catch (error) {
        // Fallback to plain text if clipboard API fails
        console.error('Failed to copy with formatting, falling back to plain text:', error);
        navigator.clipboard.writeText(previewElement.innerText);
        setCopiedRendered(true);
        setTimeout(() => setCopiedRendered(false), 2000);
      }
    }
  };

  return (
    <div className="tool-wrapper">
      <div className="tool-split-view">
        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">Markdown Source</span>
            <button
              className="tool-copy-btn"
              onClick={handleCopySource}
              title={copied ? 'Copied!' : 'Copy source'}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            className="tool-editor"
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="Enter markdown here..."
          />
        </div>

        <div className="tool-panel">
          <div className="tool-panel-header">
            <span className="tool-panel-title">Preview</span>
            <button
              className="tool-copy-btn"
              onClick={handleCopyRendered}
              title={copiedRendered ? 'Copied!' : 'Copy rendered text'}
            >
              {copiedRendered ? <Check size={16} /> : <Copy size={16} />}
              <span>{copiedRendered ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <div className="markdown-preview">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const language = match ? match[1] : null;

                  return !inline && language ? (
                    <SyntaxHighlighter
                      style={vscDarkPlus}
                      language={language}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
                a({ node, children, href, ...props }) {
                  return (
                    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                      {children}
                    </a>
                  );
                },
              }}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarkdownPreview;
