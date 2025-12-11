import React, { useState, useCallback } from 'react';
import { Plus, MessageSquare, Settings, Check, X, MoreVertical, Download, FileText, Sparkles, Edit2, Trash2, CheckSquare, Square, Archive } from 'lucide-react';
import '../styles/Sidebar.css';

const Sidebar = ({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onOpenSettings,
  onDownloadConversation,
  onDownloadSummary,
}) => {
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedConversations, setSelectedConversations] = useState(new Set());

  const startEditing = useCallback((conversation, e) => {
    e.stopPropagation();
    setEditingId(conversation.id);
    setEditingTitle(conversation.title);
    setMenuOpenId(null);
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

  const confirmDelete = useCallback((conversationId) => {
    onDeleteConversation(conversationId);
    setDeleteConfirmId(null);
  }, [onDeleteConversation]);

  const cancelDelete = useCallback(() => {
    setDeleteConfirmId(null);
  }, []);

  const toggleMenu = useCallback((conversationId, e) => {
    e.stopPropagation();
    setMenuOpenId(menuOpenId === conversationId ? null : conversationId);
  }, [menuOpenId]);

  const handleMenuAction = useCallback((action, conversation, e) => {
    e.stopPropagation();
    setMenuOpenId(null);

    switch (action) {
      case 'rename':
        startEditing(conversation, e);
        break;
      case 'download':
        onDownloadConversation(conversation);
        break;
      case 'summary':
        onDownloadSummary(conversation);
        break;
      case 'delete':
        setDeleteConfirmId(conversation.id);
        break;
      default:
        break;
    }
  }, [startEditing, onDownloadConversation, onDownloadSummary]);

  // Close menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuOpenId) {
        // Only close if click is outside the dropdown menu
        const dropdown = event.target.closest('.conversation-dropdown-menu');
        const menuButton = event.target.closest('.menu-btn');

        // Don't close if clicking inside dropdown or on the menu button
        if (!dropdown && !menuButton) {
          setMenuOpenId(null);
        }
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [menuOpenId]);

  const toggleSelectionMode = useCallback(() => {
    setSelectionMode(!selectionMode);
    setSelectedConversations(new Set());
  }, [selectionMode]);

  const toggleConversationSelection = useCallback((conversationId, e) => {
    e.stopPropagation();
    setSelectedConversations((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(conversationId)) {
        newSet.delete(conversationId);
      } else {
        newSet.add(conversationId);
      }
      return newSet;
    });
  }, []);

  const handleBulkDelete = useCallback(() => {
    if (window.confirm(`¿Eliminar ${selectedConversations.size} conversaciones?`)) {
      selectedConversations.forEach((id) => {
        onDeleteConversation(id);
      });
      setSelectedConversations(new Set());
      setSelectionMode(false);
    }
  }, [selectedConversations, onDeleteConversation]);

  const handleBulkArchive = useCallback(() => {
    // For now, we'll implement archive as a simple localStorage flag
    // In the future, this could move conversations to an "archived" section
    const archivedConvs = JSON.parse(localStorage.getItem('archived_conversations') || '[]');
    const toArchive = conversations.filter((c) => selectedConversations.has(c.id));

    toArchive.forEach((conv) => {
      if (!archivedConvs.find((a) => a.id === conv.id)) {
        archivedConvs.push({ ...conv, archivedAt: Date.now() });
      }
      onDeleteConversation(conv.id); // Remove from active conversations
    });

    localStorage.setItem('archived_conversations', JSON.stringify(archivedConvs));
    setSelectedConversations(new Set());
    setSelectionMode(false);
  }, [selectedConversations, conversations, onDeleteConversation]);

  const selectAll = useCallback(() => {
    if (selectedConversations.size === conversations.length) {
      setSelectedConversations(new Set());
    } else {
      setSelectedConversations(new Set(conversations.map((c) => c.id)));
    }
  }, [conversations, selectedConversations.size]);

  const handleConversationClick = useCallback((conversationId, e) => {
    // Prevent any default behavior
    e.preventDefault();
    e.stopPropagation();

    if (selectionMode) {
      // In selection mode, toggle selection instead of navigating
      toggleConversationSelection(conversationId, e);
      return;
    }

    // Only navigate if we have a valid conversation ID and it's different from current
    if (conversationId && conversationId !== currentConversationId) {
      onSelectConversation(conversationId);
    }
  }, [selectionMode, onSelectConversation, toggleConversationSelection, currentConversationId]);

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1 className="sidebar-title">Claude Chat</h1>
        <div className="sidebar-header-actions">
          <button
            className={`selection-mode-btn ${selectionMode ? 'active' : ''}`}
            onClick={toggleSelectionMode}
            title={selectionMode ? 'Salir de modo selección' : 'Seleccionar múltiples'}
            aria-label="Toggle selection mode"
          >
            {selectionMode ? <X size={18} /> : <CheckSquare size={18} />}
          </button>
          <button
            className="new-chat-btn"
            onClick={onNewConversation}
            title="New chat"
            aria-label="Create new conversation"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectionMode && selectedConversations.size > 0 && (
        <div className="bulk-actions-toolbar">
          <span className="bulk-selection-count">{selectedConversations.size} seleccionadas</span>
          <div className="bulk-actions-buttons">
            <button
              className="bulk-action-btn select-all-btn"
              onClick={selectAll}
              title="Seleccionar todo"
            >
              {selectedConversations.size === conversations.length ? 'Deseleccionar todo' : 'Seleccionar todo'}
            </button>
            <button
              className="bulk-action-btn archive-btn"
              onClick={handleBulkArchive}
              title="Archivar seleccionadas"
            >
              <Archive size={14} />
              Archivar
            </button>
            <button
              className="bulk-action-btn delete-btn"
              onClick={handleBulkDelete}
              title="Eliminar seleccionadas"
            >
              <Trash2 size={14} />
              Eliminar
            </button>
          </div>
        </div>
      )}

      <div className="conversations-list" role="navigation" aria-label="Conversation history">
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`conversation-item ${
              conversation.id === currentConversationId ? 'active' : ''
            } ${selectionMode ? 'selection-mode' : ''} ${
              selectedConversations.has(conversation.id) ? 'selected' : ''
            }`}
            onClick={(e) => handleConversationClick(conversation.id, e)}
            role="button"
            tabIndex={0}
            aria-label={`Select conversation: ${conversation.title}`}
            aria-current={conversation.id === currentConversationId ? 'true' : 'false'}
          >
            {selectionMode && (
              <button
                className="conversation-checkbox"
                onClick={(e) => toggleConversationSelection(conversation.id, e)}
                aria-label="Select conversation"
              >
                {selectedConversations.has(conversation.id) ? (
                  <CheckSquare size={18} className="checkbox-icon checked" />
                ) : (
                  <Square size={18} className="checkbox-icon" />
                )}
              </button>
            )}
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
                <div className="conversation-menu-container">
                  <button
                    className="conversation-action-btn menu-btn"
                    onClick={(e) => toggleMenu(conversation.id, e)}
                    title="More options"
                  >
                    <MoreVertical size={16} />
                  </button>

                  {menuOpenId === conversation.id && (
                    <div className="conversation-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="dropdown-menu-item"
                        onClick={(e) => handleMenuAction('rename', conversation, e)}
                      >
                        <Edit2 size={14} />
                        <span>Rename</span>
                      </button>
                      <button
                        className="dropdown-menu-item"
                        onClick={(e) => handleMenuAction('download', conversation, e)}
                      >
                        <Download size={14} />
                        <span>Download Text</span>
                      </button>
                      <button
                        className="dropdown-menu-item"
                        onClick={(e) => handleMenuAction('summary', conversation, e)}
                      >
                        <Sparkles size={14} />
                        <span>AI Summary</span>
                      </button>
                      <div className="dropdown-menu-divider"></div>
                      <button
                        className="dropdown-menu-item danger"
                        onClick={(e) => handleMenuAction('delete', conversation, e)}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Delete confirmation dialog */}
      {deleteConfirmId && (
        <div className="delete-confirm-overlay" onClick={cancelDelete}>
          <div className="delete-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Conversation?</h3>
            <p>This will permanently delete this conversation and all its messages.</p>
            <div className="delete-confirm-actions">
              <button className="confirm-cancel-btn" onClick={cancelDelete}>
                Cancel
              </button>
              <button className="confirm-delete-btn" onClick={() => confirmDelete(deleteConfirmId)}>
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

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
