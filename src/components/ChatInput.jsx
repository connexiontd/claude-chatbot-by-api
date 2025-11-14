import React, { useState, useRef } from 'react';
import { Send, Paperclip, Mic, MicOff, X, Loader2 } from 'lucide-react';
import '../styles/ChatInput.css';

const ChatInput = ({ onSendMessage, disabled, onTranscribe }) => {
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

  return (
    <div className="chat-input-container">
      {files.length > 0 && (
        <div className="file-preview-list">
          {files.map((file, index) => (
            <div key={index} className="file-preview-item">
              {file.type.startsWith('image/') ? (
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="file-preview-image"
                />
              ) : (
                <div className="file-preview-doc">
                  <Paperclip size={16} />
                  <span>{file.name}</span>
                </div>
              )}
              <button
                className="file-remove-btn"
                onClick={() => removeFile(index)}
                type="button"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="chat-input-form">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          multiple
          accept="image/*,.pdf,.txt,.doc,.docx"
        />

        <button
          type="button"
          className="input-action-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          title="Attach file"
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

        <button
          type="submit"
          className="input-send-btn"
          disabled={disabled || (!input.trim() && files.length === 0)}
          title="Send message"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default ChatInput;
