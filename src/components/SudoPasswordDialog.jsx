import React, { useState } from 'react';
import { Lock, AlertTriangle, X } from 'lucide-react';
import '../styles/Dialog.css';

function SudoPasswordDialog({ isOpen, command, onConfirm, onCancel }) {
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password.trim()) {
      onConfirm(password, rememberSession);
      setPassword('');
    }
  };

  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog-content sudo-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <div className="dialog-title">
            <Lock size={20} />
            <h3>Contraseña sudo requerida</h3>
          </div>
          <button className="dialog-close" onClick={onCancel}>
            <X size={20} />
          </button>
        </div>

        <div className="dialog-body">
          <div className="sudo-warning">
            <AlertTriangle size={18} />
            <p>El siguiente comando requiere privilegios de superusuario:</p>
          </div>

          <div className="command-preview">
            <code>{command}</code>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="sudo-password">Contraseña sudo:</label>
              <input
                id="sudo-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                autoFocus
                className="sudo-password-input"
              />
            </div>

            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                />
                <span>Recordar durante esta sesión (se perderá al recargar)</span>
              </label>
            </div>

            <div className="sudo-security-note">
              <p>🔒 Tu contraseña NO se guardará en disco, solo en memoria temporal</p>
            </div>

            <div className="dialog-actions">
              <button type="button" className="btn-secondary" onClick={onCancel}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={!password.trim()}>
                Ejecutar con sudo
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default SudoPasswordDialog;
