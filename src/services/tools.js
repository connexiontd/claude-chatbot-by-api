// Tool definitions for Claude to interact with the PC
export const TOOLS = [
  {
    name: 'execute_bash_command',
    description: 'Execute a bash command on the user\'s PC. Use this to run system commands, install packages, manage processes, etc. Be careful with destructive commands.',
    input_schema: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: 'The bash command to execute (e.g., "ls -la", "npm install", "df -h")'
        },
        reason: {
          type: 'string',
          description: 'Brief explanation of why you\'re running this command'
        }
      },
      required: ['command', 'reason']
    }
  },
  {
    name: 'search_files',
    description: 'Search for files and folders on the PC by name pattern. Returns matching file paths.',
    input_schema: {
      type: 'object',
      properties: {
        pattern: {
          type: 'string',
          description: 'File name pattern to search for (supports wildcards like *.txt, *.js)'
        },
        directory: {
          type: 'string',
          description: 'Directory to search in (default: home directory)'
        },
        max_depth: {
          type: 'number',
          description: 'Maximum search depth (default: 5)'
        }
      },
      required: ['pattern']
    }
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file from the PC.',
    input_schema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'Full path to the file to read'
        }
      },
      required: ['file_path']
    }
  },
  {
    name: 'write_file',
    description: 'Write content to a file on the PC. Creates the file if it doesn\'t exist.',
    input_schema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'Full path to the file to write'
        },
        content: {
          type: 'string',
          description: 'Content to write to the file'
        }
      },
      required: ['file_path', 'content']
    }
  },
  {
    name: 'get_system_info',
    description: 'Get information about the system (OS, CPU, memory, disk space, etc.)',
    input_schema: {
      type: 'object',
      properties: {
        info_type: {
          type: 'string',
          enum: ['all', 'os', 'cpu', 'memory', 'disk'],
          description: 'Type of system information to retrieve'
        }
      },
      required: ['info_type']
    }
  },
  {
    name: 'list_directory',
    description: 'List contents of a directory with details (size, permissions, modification time).',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the directory to list'
        },
        show_hidden: {
          type: 'boolean',
          description: 'Whether to show hidden files (default: false)'
        }
      },
      required: ['path']
    }
  }
];

// Tool executor - runs the actual commands
export class ToolExecutor {
  constructor() {
    this.executionHistory = [];
    this.sudoPassword = null; // Stored in memory only, never in localStorage
  }

  setSudoPassword(password) {
    this.sudoPassword = password;
  }

  clearSudoPassword() {
    this.sudoPassword = null;
  }

  hasSudoPassword() {
    return this.sudoPassword !== null && this.sudoPassword !== '';
  }

  async executeTool(toolName, toolInput) {
    const startTime = Date.now();
    let result;

    try {
      switch (toolName) {
        case 'execute_bash_command':
          result = await this.executeBashCommand(toolInput);
          break;
        case 'search_files':
          result = await this.searchFiles(toolInput);
          break;
        case 'read_file':
          result = await this.readFile(toolInput);
          break;
        case 'write_file':
          result = await this.writeFile(toolInput);
          break;
        case 'get_system_info':
          result = await this.getSystemInfo(toolInput);
          break;
        case 'list_directory':
          result = await this.listDirectory(toolInput);
          break;
        default:
          throw new Error(`Unknown tool: ${toolName}`);
      }

      const executionTime = Date.now() - startTime;

      this.executionHistory.push({
        toolName,
        toolInput,
        result,
        executionTime,
        timestamp: new Date().toISOString()
      });

      return {
        success: true,
        output: result,
        executionTime
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        executionTime: Date.now() - startTime
      };
    }
  }

  async executeBashCommand(input, useSudo = false) {
    const { command, reason } = input;

    // Safety check for destructive commands
    const dangerousPatterns = [
      /rm\s+-rf\s+\/[^/]/,  // rm -rf on root
      /:\(\)\{.*\}/,         // fork bomb
      /mkfs\./,              // format disk
      /dd\s+if=/             // disk operations
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(command)) {
        throw new Error('Command blocked for safety: potentially destructive operation');
      }
    }

    const requestBody = { command, reason };

    // If sudo is needed and we have a password, use it
    if (useSudo && this.hasSudoPassword()) {
      requestBody.sudo_password = this.sudoPassword;
    }

    const response = await fetch('http://localhost:3001/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error('Failed to execute command');
    }

    const result = await response.json();

    // Check if command failed due to permission issues
    if (!result.success && result.stderr) {
      const permissionErrors = [
        'permission denied',
        'operation not permitted',
        'must be root',
        'requires root',
        'sudo'
      ];

      const needsSudo = permissionErrors.some(err =>
        result.stderr.toLowerCase().includes(err)
      );

      if (needsSudo) {
        result.needsSudo = true;
        result.originalCommand = command;
      }
    }

    return result;
  }

  async searchFiles(input) {
    const { pattern, directory = '~', max_depth = 5 } = input;
    const command = `find ${directory} -maxdepth ${max_depth} -name "${pattern}" 2>/dev/null | head -50`;

    const response = await fetch('http://localhost:3001/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, reason: 'Searching for files' })
    });

    const result = await response.json();
    return result;
  }

  async readFile(input) {
    const { file_path } = input;
    const command = `cat "${file_path}"`;

    const response = await fetch('http://localhost:3001/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, reason: 'Reading file' })
    });

    return await response.json();
  }

  async writeFile(input) {
    const { file_path, content } = input;

    const response = await fetch('http://localhost:3001/api/write-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_path, content })
    });

    if (!response.ok) {
      throw new Error('Failed to write file');
    }

    return await response.json();
  }

  async getSystemInfo(input) {
    const { info_type } = input;
    let command;

    switch (info_type) {
      case 'os':
        command = 'uname -a && cat /etc/os-release 2>/dev/null || sw_vers';
        break;
      case 'cpu':
        command = 'lscpu 2>/dev/null || sysctl -n machdep.cpu.brand_string';
        break;
      case 'memory':
        command = 'free -h 2>/dev/null || vm_stat';
        break;
      case 'disk':
        command = 'df -h';
        break;
      default: // 'all'
        command = 'uname -a && df -h && free -h 2>/dev/null || vm_stat';
    }

    const response = await fetch('http://localhost:3001/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, reason: 'Getting system info' })
    });

    return await response.json();
  }

  async listDirectory(input) {
    const { path, show_hidden = false } = input;
    const command = show_hidden ? `ls -lah "${path}"` : `ls -lh "${path}"`;

    const response = await fetch('http://localhost:3001/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, reason: 'Listing directory' })
    });

    return await response.json();
  }
}
