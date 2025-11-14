import React from 'react';
import { FileCode, Eye } from 'lucide-react';
import '../styles/ArtifactButton.css';

const ArtifactButton = ({ artifact, onClick }) => {
  if (!artifact) return null;

  const getIcon = () => {
    if (artifact.type === 'html') {
      return <Eye size={16} />;
    }
    return <FileCode size={16} />;
  };

  const getLabel = () => {
    if (artifact.type === 'html') {
      return 'View Preview';
    }
    return 'View Code';
  };

  return (
    <button className="artifact-button" onClick={onClick}>
      <div className="artifact-button-icon">
        {getIcon()}
      </div>
      <div className="artifact-button-content">
        <div className="artifact-button-title">{artifact.title}</div>
        <div className="artifact-button-label">{getLabel()}</div>
      </div>
      <div className="artifact-button-arrow">→</div>
    </button>
  );
};

export default ArtifactButton;
