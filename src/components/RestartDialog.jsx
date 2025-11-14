import React from 'react';
import { RefreshCw, AlertTriangle, X } from 'lucide-react';
import '../styles/RestartDialog.css';

const RestartDialog = ({ isOpen, pendingChanges, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  const handleRestart = async () => {
    try {
      await fetch('http://localhost:3001/api/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      onConfirm();

      // Show restarting message
      setTimeout(() => {
        window.location.reload();
      }, 3500);
    } catch (error) {
      console.error('Restart error:', error);
      alert('Failed to restart application. Please restart manually.');
    }
  };

  return (
    <div className="restart-dialog-overlay">
      <div className="restart-dialog">
        <div className="restart-dialog-header">
          <div className="restart-dialog-icon">
            <RefreshCw size={32} className="rotating-icon" />
          </div>
          <button className="restart-close-btn" onClick={onCancel}>
            <X size={20} />
          </button>
        </div>

        <div className="restart-dialog-content">
          <h2>Restart Required</h2>
          <p className="restart-message">
            Changes have been made that require restarting the application.
          </p>

          {pendingChanges && pendingChanges.length > 0 && (
            <div className="pending-changes">
              <h3>Recent Changes:</h3>
              <ul>
                {pendingChanges.map((change, index) => (
                  <li key={index}>
                    <div className="change-item">
                      <div className="change-request">{change.request}</div>
                      <div className="change-justification">{change.justification}</div>
                      <div className="change-time">
                        {new Date(change.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="restart-warning">
            <AlertTriangle size={18} />
            <span>The application will restart in a few seconds after confirmation.</span>
          </div>
        </div>

        <div className="restart-dialog-footer">
          <button className="restart-cancel-btn" onClick={onCancel}>
            Later
          </button>
          <button className="restart-confirm-btn" onClick={handleRestart}>
            <RefreshCw size={16} />
            Restart Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestartDialog;
