import React, { useState } from 'react';
import { FileCode, Code2, FileJson, FileDigit, Globe, Shield, GitBranch } from 'lucide-react';
import MarkdownPreview from './tools/MarkdownPreview';
import HTMLPreview from './tools/HTMLPreview';
import JSONViewer from './tools/JSONViewer';
import Base64Converter from './tools/Base64Converter';
import WebCrawler from './WebCrawler';
import SystemAdmin from './tools/SystemAdmin';
import FlowchartBuilder from './tools/FlowchartBuilder';
import '../styles/Tools.css';

const Tools = () => {
  const [activeTab, setActiveTab] = useState('markdown');

  const tools = [
    { id: 'systemadmin', label: 'System Admin AI', icon: Shield, component: SystemAdmin },
    { id: 'flowchart', label: 'Flowchart Builder', icon: GitBranch, component: FlowchartBuilder },
    { id: 'markdown', label: 'Markdown', icon: FileCode, component: MarkdownPreview },
    { id: 'html', label: 'HTML', icon: Code2, component: HTMLPreview },
    { id: 'json', label: 'JSON', icon: FileJson, component: JSONViewer },
    { id: 'base64', label: 'Base64', icon: FileDigit, component: Base64Converter },
    { id: 'webcrawler', label: 'Web Crawler', icon: Globe, component: WebCrawler },
  ];

  const ActiveComponent = tools.find(tool => tool.id === activeTab)?.component;

  return (
    <div className="tools-container">
      <div className="tools-header">
        <h2>Herramientas</h2>
        <p className="tools-subtitle">Utilidades para desarrollo y conversión</p>
      </div>

      <div className="tools-tabs">
        {tools.map(tool => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              className={`tool-tab ${activeTab === tool.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tool.id)}
            >
              <Icon size={18} />
              <span>{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div className="tools-content">
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  );
};

export default Tools;
