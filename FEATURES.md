# Claude Chatbot Pro - Advanced Features Guide

## PC Tools & Function Calling

Claude can now interact directly with your computer through function calling! When enabled, Claude can:

### Available Tools

1. **Execute Bash Commands** (`execute_bash_command`)
   - Run any bash command on your PC
   - Examples: system updates, package installation, process management
   - Safety features: Blocks destructive commands like `rm -rf /`

2. **Search Files** (`search_files`)
   - Find files and folders by name pattern
   - Supports wildcards (*.txt, *.js, etc.)
   - Configurable search depth

3. **Read File** (`read_file`)
   - Read contents of any file on your PC
   - Full path required

4. **Write File** (`write_file`)
   - Create or overwrite files
   - Automatically creates parent directories if needed

5. **Get System Info** (`get_system_info`)
   - OS details, CPU info, memory usage, disk space
   - Supports: `all`, `os`, `cpu`, `memory`, `disk`

6. **List Directory** (`list_directory`)
   - List directory contents with details
   - Shows permissions, sizes, modification times

### How to Use PC Tools

1. **Start the Backend Server**:
   ```bash
   npm run server
   ```
   This starts the command execution server on `localhost:3001`

2. **Start the Frontend** (in a new terminal):
   ```bash
   npm run dev
   ```

   Or run both at once:
   ```bash
   npm run dev:all
   ```

3. **Enable PC Tools** in the app:
   - Look for the "PC Tools: OFF" button in the top-right
   - Click to toggle "PC Tools: ON"

4. **Start asking Claude to perform tasks**:
   - "Check my disk space"
   - "Find all Python files in my home directory"
   - "Create a new file called test.txt with hello world"
   - "Update my system packages"

### Tool Execution Flow

1. You ask Claude to do something
2. Claude decides which tool(s) to use
3. Tool execution happens automatically
4. Results are shown inline in the conversation
5. Claude can see the results and continue the conversation

### Safety Features

- **Command Blocking**: Dangerous commands are automatically blocked
- **Timeouts**: Commands timeout after 30 seconds
- **Localhost Only**: Backend server only accessible from localhost
- **Review Results**: All tool executions show command, reason, and output

## Artifacts

Claude can now create artifacts - separate panels for code, documents, and other content!

### What Are Artifacts?

Artifacts are code snippets, documents, or other content that Claude creates and displays in a dedicated panel, just like Claude Pro on the web.

### Supported Artifact Types

1. **Code** (`type="code"`)
   - Programming code in any language
   - Syntax highlighting
   - Copy and download buttons

2. **HTML** (`type="html"`)
   - HTML documents
   - Live preview in iframe
   - Toggle between code and preview

3. **React** (`type="react"`)
   - React components (JSX)
   - Syntax highlighting
   - Copy to use in your project

4. **Text/Documents** (`type="text"` or `type="document"`)
   - Plain text or formatted documents
   - Markdown rendering

### How Artifacts Work

1. **Automatic Detection**: Claude wraps special content in artifact tags
2. **Side Panel**: Artifacts open in a side panel (45% of screen width)
3. **Actions**:
   - **Copy**: Copy artifact content to clipboard
   - **Download**: Save as file
   - **Preview**: (HTML only) View live preview
   - **Close**: Close the artifact panel

### Example Artifact Usage

Ask Claude:
- "Create a React todo app component"
- "Write an HTML page with a contact form"
- "Generate a Python script to analyze CSV files"
- "Create a bash script to backup my documents"

Claude will automatically create an artifact that appears in the side panel!

### Artifact Format

Artifacts use special tags (handled automatically by Claude):

```
<antArtifact identifier="unique-id" type="code" language="python" title="CSV Analyzer">
import pandas as pd

def analyze_csv(file_path):
    df = pd.read_csv(file_path)
    return df.describe()
</antArtifact>
```

## Tips for Best Results

### For PC Tools

1. **Be Specific**: "List files in /home/user/documents" is better than "show files"
2. **One Step at a Time**: Let Claude complete one operation before asking for the next
3. **Check Results**: Review tool outputs before proceeding
4. **Safety First**: The system blocks dangerous commands, but always review what Claude wants to run

### For Artifacts

1. **Request Complete Code**: Ask for full, working examples
2. **Specify Language**: "Write a Python script" or "Create a React component"
3. **Use Descriptive Titles**: Claude will generate better titles if you're specific
4. **Test Previews**: Use HTML preview to see how pages look

## Architecture

### Backend Server (`server.js`)

- Express.js server running on port 3001
- Handles command execution safely
- CORS enabled for localhost communication
- File writing capabilities
- Request logging

### Tool Executor (`src/services/tools.js`)

- Tool definitions for Claude
- Safety checks for dangerous commands
- API communication with backend
- Execution history tracking

### Artifact Parser (`src/services/artifactParser.js`)

- Parses artifact tags from responses
- Extracts metadata (type, language, title)
- Removes tags from message content
- Provides artifact-aware system prompts

### Claude API Service (`src/services/claudeApi.js`)

- Streaming with tool support
- Tool use detection and handling
- Multi-turn conversations for tool execution
- Artifact content handling

## Security Considerations

### For Personal Use

The current setup is perfect for personal use on your own computer:
- Backend server only accessible from localhost
- Command safety checks in place
- All operations logged
- Full visibility into what Claude executes

### For Production/Public Deployment

If deploying publicly, implement:
1. **Authentication**: User login and session management
2. **Authorization**: Per-user command restrictions
3. **Rate Limiting**: Prevent abuse
4. **Audit Logs**: Track all operations
5. **Sandboxing**: Run commands in isolated containers
6. **Command Whitelist**: Only allow specific safe commands

## Troubleshooting

### PC Tools Not Working

1. **Server not running**:
   ```bash
   npm run server
   ```
   Should show: "Command execution server running on http://localhost:3001"

2. **Connection errors**:
   - Check if backend is running: `curl http://localhost:3001/health`
   - Restart both frontend and backend

3. **Commands failing**:
   - Check backend console for error messages
   - Ensure you have permissions for the operation
   - Try the command manually in terminal first

### Artifacts Not Showing

1. **No side panel appears**:
   - Make sure Claude used artifact tags
   - Check browser console for errors
   - Try asking more explicitly: "Create this as an artifact"

2. **Preview not working**:
   - HTML preview only works for `type="html"` artifacts
   - Check browser console for iframe errors
   - Some HTML may require external resources

## Future Enhancements

Potential additions:
- More tools (database queries, API calls, etc.)
- Interactive artifact editing
- Multi-artifact view
- Artifact versioning
- Command approval workflow
- Docker integration for safer execution
- More artifact types (Mermaid diagrams, SVG, etc.)

## Contributing

Have ideas for new tools or artifact types? Contributions welcome!

1. Add tool definition in `src/services/tools.js`
2. Add backend handler in `server.js` (if needed)
3. Update documentation
4. Test thoroughly
5. Submit pull request

---

**Remember**: With great power comes great responsibility. PC Tools can execute any command you approve. Always review what Claude wants to run before enabling tools!
