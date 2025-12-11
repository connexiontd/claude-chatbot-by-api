import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Mic, MicOff, X, Loader2, StopCircle, FileText, File } from 'lucide-react';
import '../styles/ChatInput.css';

const ChatInput = ({
  onSendMessage,
  disabled,
  onTranscribe,
  isStreaming,
  onStopStreaming,
  editingText = '',
  onClearEditingText
}) => {
  const [input, setInput] = useState('');
  const [files, setFiles] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Auto-resize textarea - called directly on input to avoid useEffect overhead
  const handleTextareaResize = (textarea) => {
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
  };

  // Sync editingText prop with local input state
  useEffect(() => {
    if (editingText) {
      setInput(editingText);
      // Resize textarea after setting text
      setTimeout(() => {
        if (textareaRef.current) {
          handleTextareaResize(textareaRef.current);
        }
      }, 0);
      // Clear the editing text from parent
      if (onClearEditingText) {
        onClearEditingText();
      }
    }
  }, [editingText, onClearEditingText]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((input.trim() || files.length > 0) && !disabled) {
      onSendMessage(input, files);
      setInput('');
      setFiles([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selectedFiles]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());

        // Transcribe audio
        setIsTranscribing(true);
        try {
          const transcription = await onTranscribe(audioBlob);
          setInput(prev => prev + (prev ? ' ' : '') + transcription);
        } catch (error) {
          console.error('Transcription error:', error);
          alert('Failed to transcribe audio. Please check your OpenAI API key.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Helper to get file icon and label
  const getFileInfo = (file) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const type = file.type;

    if (type.startsWith('image/')) {
      return { icon: null, label: 'Image', color: '#10b981' };
    }

    // Document types
    const docTypes = {
      pdf: { icon: FileText, label: 'PDF', color: '#ef4444' },
      doc: { icon: FileText, label: 'Word', color: '#2563eb' },
      docx: { icon: FileText, label: 'Word', color: '#2563eb' },
      txt: { icon: FileText, label: 'Text', color: '#6b7280' },
      csv: { icon: FileText, label: 'CSV', color: '#059669' },
      xls: { icon: FileText, label: 'Excel', color: '#16a34a' },
      xlsx: { icon: FileText, label: 'Excel', color: '#16a34a' },
      ppt: { icon: FileText, label: 'PowerPoint', color: '#dc2626' },
      pptx: { icon: FileText, label: 'PowerPoint', color: '#dc2626' },
      odt: { icon: FileText, label: 'OpenDoc', color: '#2563eb' },
      ods: { icon: FileText, label: 'OpenSheet', color: '#16a34a' },
      odp: { icon: FileText, label: 'OpenPresent', color: '#dc2626' },
      rtf: { icon: FileText, label: 'RTF', color: '#6b7280' },
      md: { icon: FileText, label: 'Markdown', color: '#8b5cf6' },
      json: { icon: File, label: 'JSON', color: '#f59e0b' },
      xml: { icon: File, label: 'XML', color: '#f59e0b' },
      html: { icon: File, label: 'HTML', color: '#f97316' },
      htm: { icon: File, label: 'HTML', color: '#f97316' },
    };

    return docTypes[ext] || { icon: File, label: ext?.toUpperCase() || 'File', color: '#6b7280' };
  };

  return (
    <div className="chat-input-container" role="region" aria-label="Message input">
      {files.length > 0 && (
        <div className="file-preview-list" aria-label="Attached files">
          {files.map((file, index) => {
            const fileInfo = getFileInfo(file);
            const Icon = fileInfo.icon;

            return (
              <div key={index} className="file-preview-item">
                {file.type.startsWith('image/') ? (
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="file-preview-image"
                  />
                ) : (
                  <div className="file-preview-doc" style={{ borderLeftColor: fileInfo.color }}>
                    {Icon && <Icon size={16} style={{ color: fileInfo.color }} />}
                    <div className="file-info">
                      <span className="file-type-badge" style={{ backgroundColor: fileInfo.color }}>
                        {fileInfo.label}
                      </span>
                      <span className="file-name">{file.name}</span>
                    </div>
                  </div>
                )}
                <button
                  className="file-remove-btn"
                  onClick={() => removeFile(index)}
                  type="button"
                  aria-label={`Remove ${file.name}`}
                >
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="chat-input-form">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          multiple
          accept="image/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.md,.json,.xml,.html,.htm"
        />

        <button
          type="button"
          className="input-action-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          title="Attach file"
          aria-label="Attach file"
        >
          <Paperclip size={20} />
        </button>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            handleTextareaResize(e.target);
          }}
          onKeyDown={handleKeyDown}
          placeholder={isTranscribing ? "Transcribing..." : "Message Claude..."}
          disabled={disabled || isTranscribing}
          rows={1}
          className="chat-textarea"
          aria-label="Message input field"
          aria-multiline="true"
        />

        <button
          type="button"
          className={`input-action-btn ${isRecording ? 'recording' : ''}`}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled || isTranscribing}
          title={isRecording ? "Stop recording" : "Start voice recording"}
        >
          {isTranscribing ? (
            <Loader2 size={20} className="spinning" />
          ) : isRecording ? (
            <MicOff size={20} />
          ) : (
            <Mic size={20} />
          )}
        </button>

        {isStreaming ? (
          <button
            type="button"
            className="input-stop-btn"
            onClick={onStopStreaming}
            title="Stop generating"
          >
            <StopCircle size={20} />
          </button>
        ) : (
          <button
            type="submit"
            className="input-send-btn"
            disabled={disabled || (!input.trim() && files.length === 0)}
            title="Send message"
          >
            <Send size={20} />
          </button>
        )}
      </form>
    </div>
  );
};

export default ChatInput;
