import React from 'react';
import { Code, FileText, Image as ImageIcon, Volume2, FileCode } from 'lucide-react';
import '../styles/ArtifactIcon.css';

const ArtifactIcon = ({ artifact, onClick }) => {
  const getIcon = () => {
    switch (artifact.type) {
      case 'code':
      case 'html':
      case 'react':
        return <Code size={18} />;
      case 'image':
        return <ImageIcon size={18} />;
      case 'audio':
        return <Volume2 size={18} />;
      default:
        return <FileCode size={18} />;
    }
  };

  const getIconColor = () => {
    switch (artifact.type) {
      case 'code':
      case 'html':
      case 'react':
        return '#8b5cf6'; // Purple
      case 'image':
        return '#3b82f6'; // Blue
      case 'audio':
        return '#10b981'; // Green
      default:
        return '#6b7280'; // Gray
    }
  };

  const getPreview = () => {
    if (artifact.type === 'image') {
      return (
        <img
          src={`data:image/png;base64,${artifact.content}`}
          alt="Preview"
          className="artifact-icon-preview-img"
        />
      );
    }
    return null;
  };

  const getSize = () => {
    if (artifact.content) {
      const bytes = new Blob([artifact.content]).size;
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return '';
  };

  return (
    <div className="artifact-icon-container" onClick={onClick}>
      <div className="artifact-icon" style={{ borderColor: getIconColor() }}>
        <div className="artifact-icon-symbol" style={{ color: getIconColor() }}>
          {getIcon()}
        </div>
        <div className="artifact-icon-info">
          <div className="artifact-icon-title">
            {artifact.title || 'Artifact'}
          </div>
          <div className="artifact-icon-meta">
            {artifact.type === 'code' && artifact.language && (
              <span className="artifact-icon-lang">{artifact.language}</span>
            )}
            <span className="artifact-icon-size">{getSize()}</span>
          </div>
        </div>
        {getPreview()}
      </div>
      <div className="artifact-icon-hint">
        Click to view
      </div>
    </div>
  );
};

export default ArtifactIcon;
