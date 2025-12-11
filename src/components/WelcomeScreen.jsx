import React from 'react';
import { MessageSquare, Trello, Building2, BarChart3, Folder, Files } from 'lucide-react';
import '../styles/WelcomeScreen.css';

const WelcomeScreen = ({ onStartChat }) => {
  const tools = [
    {
      id: 'chat',
      title: 'Chat con Claude',
      description: 'Conversa con la IA más avanzada',
      icon: MessageSquare,
      color: '#8b5cf6',
      available: true,
      onClick: onStartChat
    },
    {
      id: 'kanban',
      title: 'Kanban Board',
      description: 'Gestiona tus tareas visualmente',
      icon: Trello,
      color: '#3b82f6',
      available: false,
      comingSoon: true
    },
    {
      id: 'erp',
      title: 'ERP Tools',
      description: 'Herramientas de gestión empresarial',
      icon: Building2,
      color: '#10b981',
      available: false,
      comingSoon: true
    },
    {
      id: 'analytics',
      title: 'Data Analytics',
      description: 'Análisis de datos en tiempo real',
      icon: BarChart3,
      color: '#f59e0b',
      available: false,
      comingSoon: true
    },
    {
      id: 'projects',
      title: 'Project Manager',
      description: 'Administra proyectos completos',
      icon: Folder,
      color: '#ec4899',
      available: false,
      comingSoon: true
    },
    {
      id: 'files',
      title: 'File Manager',
      description: 'Explora y gestiona archivos',
      icon: Files,
      color: '#6366f1',
      available: false,
      comingSoon: true
    }
  ];

  const handleToolClick = (tool) => {
    if (tool.available && tool.onClick) {
      tool.onClick();
    }
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-header">
        <h1 className="welcome-title">Sistema de Herramientas Integradas</h1>
        <p className="welcome-subtitle">
          Plataforma unificada para gestión, análisis y comunicación
        </p>
      </div>

      <div className="tools-grid">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <div
              key={tool.id}
              className={`tool-card ${tool.available ? 'available' : 'disabled'}`}
              onClick={() => handleToolClick(tool)}
              style={{ '--tool-color': tool.color }}
            >
              <div className="tool-icon-container">
                <div className="tool-icon" style={{ background: `${tool.color}15` }}>
                  <Icon size={32} style={{ color: tool.color }} />
                </div>
              </div>

              <div className="tool-content">
                <h3 className="tool-title">{tool.title}</h3>
                <p className="tool-description">{tool.description}</p>
              </div>

              {tool.comingSoon && (
                <div className="coming-soon-badge">Próximamente</div>
              )}

              {tool.available && (
                <div className="tool-action">
                  <span className="action-text">Iniciar</span>
                  <span className="action-arrow">→</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="welcome-footer">
        <p className="footer-text">
          🚀 Potenciado por <strong>Claude Sonnet 4.5</strong> |
          Versión 1.2.0
        </p>
      </div>
    </div>
  );
};

export default WelcomeScreen;
