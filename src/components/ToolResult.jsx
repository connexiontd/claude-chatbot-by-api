import React, { useState } from 'react';
import { Terminal, ChevronDown, ChevronUp, CheckCircle, XCircle, Clock } from 'lucide-react';
import '../styles/ToolResult.css';

const ToolResult = ({ toolUse, result }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const getToolIcon = () => {
    switch (toolUse.name) {
      case 'execute_bash_command':
        return <Terminal size={16} />;
      default:
        return <Terminal size={16} />;
    }
  };

  const getToolDisplayName = (name) => {
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatOutput = (output) => {
    if (typeof output === 'object') {
      if (output.stdout) return output.stdout;
      return JSON.stringify(output, null, 2);
    }
    return String(output);
  };

  return (
    <div className={`tool-result ${result.success ? 'success' : 'error'}`}>
      <div className="tool-result-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="tool-info">
          <div className="tool-icon">{getToolIcon()}</div>
          <div className="tool-details">
            <div className="tool-name">{getToolDisplayName(toolUse.name)}</div>
            {toolUse.input.reason && (
              <div className="tool-reason">{toolUse.input.reason}</div>
            )}
          </div>
        </div>
        <div className="tool-status">
          {result.success ? (
            <CheckCircle size={16} className="status-icon success-icon" />
          ) : (
            <XCircle size={16} className="status-icon error-icon" />
          )}
          {result.executionTime && (
            <span className="execution-time">
              <Clock size={12} />
              {result.executionTime}ms
            </span>
          )}
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {isExpanded && (
        <div className="tool-result-body">
          {toolUse.input.command && (
            <div className="tool-command">
              <div className="command-label">Command:</div>
              <code>{toolUse.input.command}</code>
            </div>
          )}

          <div className="tool-output">
            <div className="output-label">
              {result.success ? 'Output:' : 'Error:'}
            </div>
            <pre className="output-content">
              {result.success
                ? formatOutput(result.output)
                : result.error || 'Unknown error'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default ToolResult;
