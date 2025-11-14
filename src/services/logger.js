/**
 * Client-side Logger Service
 * Logs events to console and optionally sends to server for persistence
 */

class Logger {
  constructor() {
    this.logs = [];
    this.maxLogs = 1000; // Keep last 1000 logs in memory
    this.serverEndpoint = 'http://localhost:3001/api/log';
    this.enabled = true;
  }

  _formatMessage(level, category, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      category,
      message,
      data: data || undefined,
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    // Add to memory
    this.logs.push(logEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    return logEntry;
  }

  _sendToServer(logEntry) {
    if (!this.enabled) return;

    // Send to server asynchronously, don't await
    fetch(this.serverEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logEntry)
    }).catch(err => {
      // Silently fail if server is not available
      console.warn('Failed to send log to server:', err.message);
    });
  }

  info(category, message, data = null) {
    const logEntry = this._formatMessage('INFO', category, message, data);
    console.log(`[${logEntry.timestamp}] [INFO] [${category}]`, message, data || '');
    this._sendToServer(logEntry);
  }

  warn(category, message, data = null) {
    const logEntry = this._formatMessage('WARN', category, message, data);
    console.warn(`[${logEntry.timestamp}] [WARN] [${category}]`, message, data || '');
    this._sendToServer(logEntry);
  }

  error(category, message, error = null) {
    const errorData = error ? {
      message: error.message,
      stack: error.stack,
      name: error.name
    } : null;

    const logEntry = this._formatMessage('ERROR', category, message, errorData);
    console.error(`[${logEntry.timestamp}] [ERROR] [${category}]`, message, error || '');
    this._sendToServer(logEntry);
  }

  debug(category, message, data = null) {
    if (process.env.NODE_ENV !== 'production') {
      const logEntry = this._formatMessage('DEBUG', category, message, data);
      console.debug(`[${logEntry.timestamp}] [DEBUG] [${category}]`, message, data || '');
    }
  }

  // Tool execution logging
  toolExecution(toolName, input, success, result = null, error = null) {
    const logData = {
      toolName,
      input,
      success,
      result: success ? result : undefined,
      error: error ? { message: error.message, stack: error.stack } : undefined
    };

    if (success) {
      this.info('TOOL_EXECUTION', `Tool ${toolName} executed successfully`, logData);
    } else {
      this.error('TOOL_EXECUTION', `Tool ${toolName} failed`, logData);
    }
  }

  // API call logging
  apiCall(service, method, params, success, response = null, error = null) {
    const logData = {
      service,
      method,
      params,
      success,
      response: success ? response : undefined,
      error: error ? { message: error.message, stack: error.stack } : undefined
    };

    if (success) {
      this.info('API_CALL', `${service}.${method} completed`, logData);
    } else {
      this.error('API_CALL', `${service}.${method} failed`, logData);
    }
  }

  // Get all logs
  getAllLogs() {
    return [...this.logs];
  }

  // Clear logs
  clearLogs() {
    this.logs = [];
  }

  // Export logs as JSON
  exportLogs() {
    const dataStr = JSON.stringify(this.logs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `claude-chatbot-logs-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Enable/disable logging
  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

// Singleton instance
export const logger = new Logger();

// Export for use in other modules
export default logger;
