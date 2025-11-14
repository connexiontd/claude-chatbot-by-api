// Tools for Claude to improve itself using Claude Code

export const SELF_IMPROVEMENT_TOOLS = [
  {
    name: 'claude_code_request',
    description: 'Execute a request using Claude Code CLI to modify or improve the chatbot codebase. Use this to add features, fix bugs, refactor code, or make any improvements to the application itself.',
    input_schema: {
      type: 'object',
      properties: {
        request: {
          type: 'string',
          description: 'The improvement request or task for Claude Code to perform (e.g., "Add a dark mode toggle", "Fix the file upload bug", "Refactor the API service")'
        },
        requires_restart: {
          type: 'boolean',
          description: 'Whether this change will require restarting the application (true for dependency changes, config changes, or significant refactoring)'
        },
        justification: {
          type: 'string',
          description: 'Brief explanation of why this improvement is needed and what it will accomplish'
        }
      },
      required: ['request', 'requires_restart', 'justification']
    }
  },
  {
    name: 'review_current_code',
    description: 'Review specific parts of the current codebase to understand how something works before making improvements.',
    input_schema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'Path to the file to review (relative to project root)'
        },
        question: {
          type: 'string',
          description: 'What you want to understand about this code'
        }
      },
      required: ['file_path', 'question']
    }
  },
  {
    name: 'list_project_structure',
    description: 'Get an overview of the project structure to understand the codebase organization.',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to list (default: project root)'
        }
      }
    }
  }
];

export class SelfImprovementExecutor {
  constructor() {
    this.executionHistory = [];
    this.pendingRestarts = [];
  }

  async executeTool(toolName, toolInput) {
    const startTime = Date.now();
    let result;

    try {
      switch (toolName) {
        case 'claude_code_request':
          result = await this.executeClaudeCodeRequest(toolInput);
          break;
        case 'review_current_code':
          result = await this.reviewCode(toolInput);
          break;
        case 'list_project_structure':
          result = await this.listProjectStructure(toolInput);
          break;
        default:
          throw new Error(`Unknown self-improvement tool: ${toolName}`);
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
        executionTime,
        requiresRestart: toolInput.requires_restart
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        executionTime: Date.now() - startTime
      };
    }
  }

  async executeClaudeCodeRequest(input) {
    const { request, requires_restart, justification } = input;

    // Call backend to execute Claude Code
    const response = await fetch('http://localhost:3001/api/claude-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request,
        requires_restart,
        justification
      })
    });

    if (!response.ok) {
      throw new Error('Failed to execute Claude Code request');
    }

    const result = await response.json();

    if (requires_restart) {
      this.pendingRestarts.push({
        request,
        justification,
        timestamp: new Date().toISOString()
      });
    }

    return result;
  }

  async reviewCode(input) {
    const { file_path, question } = input;

    const response = await fetch('http://localhost:3001/api/review-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file_path, question })
    });

    if (!response.ok) {
      throw new Error('Failed to review code');
    }

    return await response.json();
  }

  async listProjectStructure(input) {
    const { path = '.' } = input;

    const response = await fetch('http://localhost:3001/api/project-structure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path })
    });

    if (!response.ok) {
      throw new Error('Failed to list project structure');
    }

    return await response.json();
  }

  hasPendingRestarts() {
    return this.pendingRestarts.length > 0;
  }

  getPendingRestarts() {
    return this.pendingRestarts;
  }

  clearPendingRestarts() {
    this.pendingRestarts = [];
  }
}

// System prompt addition for self-improvement mode
export const SELF_IMPROVEMENT_SYSTEM_PROMPT = `
# Self-Improvement Mode

You are now in Self-Improvement Mode. You have access to Claude Code CLI to modify and improve your own codebase!

## Available Tools

1. **claude_code_request**: Execute any improvement task using Claude Code
   - Add new features
   - Fix bugs
   - Refactor code
   - Update dependencies
   - Improve performance

2. **review_current_code**: Review existing code before making changes

3. **list_project_structure**: Understand the project organization

## Guidelines

1. **Always review code first** before making changes
2. **Be incremental**: Make one improvement at a time
3. **Test your changes**: Verify the improvement works
4. **Communicate clearly**: Explain what you're doing and why
5. **Flag restarts**: Set requires_restart=true if the app needs to restart
6. **Safety first**: Never make destructive changes without user approval

## Example Workflow

User: "Add a dark mode toggle"

1. Review current theme implementation
2. Plan the changes needed
3. Use claude_code_request to implement
4. Explain what was changed
5. If requires_restart, inform the user

Remember: You're improving yourself! Make thoughtful, well-tested changes.
`;
