import React, { useState, useCallback } from 'react';
import { Plus, MessageSquare, Trash2, Settings, Edit2, Check, X } from 'lucide-react';
import '../styles/Sidebar.css';

const Sidebar = ({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onOpenSettings,
}) => {
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const startEditing = useCallback((conversation, e) => {
    e.stopPropagation();
    setEditingId(conversation.id);
    setEditingTitle(conversation.title);
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingId(null);
    setEditingTitle('');
  }, []);

  const saveEditing = useCallback((conversationId) => {
    if (editingTitle.trim()) {
      onRenameConversation(conversationId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  }, [editingTitle, onRenameConversation]);

  const handleKeyDown = useCallback((e, conversationId) => {
    if (e.key === 'Enter') {
      saveEditing(conversationId);
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  }, [saveEditing, cancelEditing]);
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1 className="sidebar-title">Claude Chat</h1>
        <button className="new-chat-btn" onClick={onNewConversation} title="New chat">
          <Plus size={20} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="conversations-list">
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`conversation-item ${
              conversation.id === currentConversationId ? 'active' : ''
            }`}
            onClick={() => onSelectConversation(conversation.id)}
          >
            <MessageSquare size={16} />
            {editingId === conversation.id ? (
              <div className="conversation-edit-container">
                <input
                  type="text"
                  className="conversation-title-input"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, conversation.id)}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                />
                <button
                  className="conversation-action-btn save-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    saveEditing(conversation.id);
                  }}
                  title="Save"
                >
                  <Check size={14} />
                </button>
                <button
                  className="conversation-action-btn cancel-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    cancelEditing();
                  }}
                  title="Cancel"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <>
                <span className="conversation-title">{conversation.title}</span>
                <button
                  className="conversation-action-btn edit-btn"
                  onClick={(e) => startEditing(conversation, e)}
                  title="Rename conversation"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  className="conversation-action-btn delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteConversation(conversation.id);
                  }}
                  title="Delete conversation"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <button className="settings-btn" onClick={onOpenSettings}>
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
};

// Memoize to prevent re-renders when conversations list doesn't change
export default React.memo(Sidebar);
