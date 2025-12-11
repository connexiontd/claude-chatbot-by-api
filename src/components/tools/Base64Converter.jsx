import React, { useState, useRef } from 'react';
import { Upload, Copy, Check, Download, X, FileText, Image as ImageIcon } from 'lucide-react';

const Base64Converter = () => {
  const [file, setFile] = useState(null);
  const [base64, setBase64] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [decodeText, setDecodeText] = useState('');
  const [decodedData, setDecodedData] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setLoading(true);

    try {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result.split(',')[1];
        setBase64(base64String);
        setLoading(false);
      };
      reader.onerror = () => {
        setLoading(false);
        alert('Error reading file');
      };
      reader.readAsDataURL(selectedFile);
    } catch (error) {
      console.error('Error converting file:', error);
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(base64);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyWithPrefix = () => {
    const mimeType = file?.type || 'application/octet-stream';
    const dataUrl = `data:${mimeType};base64,${base64}`;
    navigator.clipboard.writeText(dataUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!base64) return;

    const link = document.createElement('a');
    const mimeType = file?.type || 'application/octet-stream';
    link.href = `data:${mimeType};base64,${base64}`;
    link.download = file?.name || 'converted-file';
    link.click();
  };

  const handleClear = () => {
    setFile(null);
    setBase64('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDecode = () => {
    try {
      // Try to decode the base64 string
      const decoded = atob(decodeText.replace(/^data:.*?;base64,/, ''));

      // Check if it's text (printable ASCII)
      const isPrintable = /^[\x20-\x7E\s]*$/.test(decoded);

      if (isPrintable) {
        setDecodedData({ type: 'text', content: decoded });
      } else {
        // It's binary data, show info
        setDecodedData({
          type: 'binary',
          size: decoded.length,
          preview: decoded.substring(0, 100)
        });
      }
    } catch (error) {
      alert('Invalid Base64 string');
    }
  };

  const handleDecodeDownload = () => {
    try {
      const decoded = atob(decodeText.replace(/^data:.*?;base64,/, ''));
      const blob = new Blob([decoded]);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'decoded-file';
      link.click();
    } catch (error) {
      alert('Invalid Base64 string');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="tool-wrapper">
      <div className="base64-converter">
        {/* Encode Section */}
        <div className="base64-section">
          <h3 className="base64-section-title">Encode File to Base64</h3>

          <div className="base64-upload-area">
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />

            {!file ? (
              <button
                className="base64-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={24} />
                <span>Click to select file</span>
                <span className="base64-upload-hint">Any file type supported</span>
              </button>
            ) : (
              <div className="base64-file-info">
                <div className="base64-file-details">
                  {file.type.startsWith('image/') ? (
                    <ImageIcon size={32} className="base64-file-icon" />
                  ) : (
                    <FileText size={32} className="base64-file-icon" />
                  )}
                  <div>
                    <div className="base64-file-name">{file.name}</div>
                    <div className="base64-file-meta">
                      {formatFileSize(file.size)} • {file.type || 'unknown type'}
                    </div>
                  </div>
                </div>
                <button
                  className="base64-clear-btn"
                  onClick={handleClear}
                  title="Clear file"
                >
                  <X size={20} />
                </button>
              </div>
            )}
          </div>

          {loading && (
            <div className="base64-loading">Converting...</div>
          )}

          {base64 && !loading && (
            <div className="base64-output">
              <div className="base64-output-header">
                <span>Base64 Output ({formatFileSize(base64.length)})</span>
                <div className="base64-button-group">
                  <button
                    className="base64-btn"
                    onClick={handleCopy}
                    title="Copy base64 string"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    Raw
                  </button>
                  <button
                    className="base64-btn"
                    onClick={handleCopyWithPrefix}
                    title="Copy with data URL prefix"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    Data URL
                  </button>
                  <button
                    className="base64-btn"
                    onClick={handleDownload}
                    title="Download file"
                  >
                    <Download size={16} />
                    Download
                  </button>
                </div>
              </div>
              <textarea
                className="base64-textarea"
                value={base64}
                readOnly
                rows={8}
              />
            </div>
          )}
        </div>

        {/* Decode Section */}
        <div className="base64-section">
          <h3 className="base64-section-title">Decode Base64 to File</h3>

          <div className="base64-decode-area">
            <textarea
              className="base64-textarea"
              value={decodeText}
              onChange={(e) => setDecodeText(e.target.value)}
              placeholder="Paste base64 string here (with or without data URL prefix)..."
              rows={8}
            />

            <div className="base64-decode-actions">
              <button
                className="base64-btn base64-btn-primary"
                onClick={handleDecode}
                disabled={!decodeText}
              >
                Decode
              </button>
              <button
                className="base64-btn"
                onClick={handleDecodeDownload}
                disabled={!decodeText}
              >
                <Download size={16} />
                Download
              </button>
            </div>

            {decodedData && (
              <div className="base64-decoded-info">
                {decodedData.type === 'text' ? (
                  <div>
                    <strong>Decoded Text:</strong>
                    <pre className="base64-decoded-text">{decodedData.content}</pre>
                  </div>
                ) : (
                  <div>
                    <strong>Binary Data Detected</strong>
                    <p>Size: {formatFileSize(decodedData.size)}</p>
                    <p>Use the Download button to save the file.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Base64Converter;
