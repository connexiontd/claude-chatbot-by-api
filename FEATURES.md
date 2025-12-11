# Claude Chatbot Pro - Advanced Features Guide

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

## Image Generation (DALL-E 3)

Generate stunning images using OpenAI's DALL-E 3 model.

### How to Use

1. Enable in Advanced Settings (Sliders icon)
2. Ask Claude to generate an image
3. Image appears inline in the conversation

### Features
- High-quality image generation
- Natural language prompts
- Automatic download option

## Text-to-Speech

Convert any text to natural-sounding speech.

### Available Voices
- Alloy (neutral)
- Echo (male)
- Fable (neutral)
- Onyx (male)
- Nova (female)
- Shimmer (female)

### Features
- Auto-TTS mode: Automatically read assistant responses
- Manual generation: Generate audio for any text
- Speed control: 0.5x to 2.0x
- Voice selection

## Web Search with Deep Research

Search the web and get up-to-date information.

### Features
- Quick search: Get top results
- Deep research: Fetch and analyze full content from top 3 pages
- Automatic citation

### How It Works
1. Enable in Advanced Settings
2. Ask Claude about current events or information
3. Claude will automatically search when appropriate

## Tips for Best Results

### For Artifacts

1. **Request Complete Code**: Ask for full, working examples
2. **Specify Language**: "Write a Python script" or "Create a React component"
3. **Use Descriptive Titles**: Claude will generate better titles if you're specific
4. **Test Previews**: Use HTML preview to see how pages look

### For Image Generation

1. **Be Descriptive**: More details = better results
2. **Specify Style**: "photorealistic", "cartoon", "oil painting", etc.
3. **Include Context**: Scene, lighting, mood, etc.

### For Web Search

1. **Use Deep Search for Complex Questions**: Enable deep search for comprehensive information
2. **Be Specific**: Better queries = better results
3. **Combine with Claude's Knowledge**: Claude can synthesize search results with its training

## Architecture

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

### AI Generation Tools (`src/services/aiGenerationTools.js`)

- DALL-E 3 image generation
- TTS audio generation
- Web search with deep research mode

## Troubleshooting

### Artifacts Not Showing

1. **No side panel appears**:
   - Make sure Claude used artifact tags
   - Check browser console for errors
   - Try asking more explicitly: "Create this as an artifact"

2. **Preview not working**:
   - HTML preview only works for `type="html"` artifacts
   - Check browser console for iframe errors
   - Some HTML may require external resources

### Image Generation Not Working

1. Check that OpenAI API key is configured
2. Ensure image generation is enabled in Advanced Settings
3. Check browser console for errors

### TTS Not Working

1. Check that OpenAI API key is configured
2. Check browser's audio permissions
3. Try different voice/speed settings

### Web Search Not Working

1. Check internet connection
2. Try simpler queries first
3. Check browser console for errors

## Future Enhancements

Potential additions:
- Interactive artifact editing
- Multi-artifact view
- Artifact versioning
- More artifact types (Mermaid diagrams, SVG, etc.)
- Video generation
- More AI model integrations

## Contributing

Have ideas for new features or artifact types? Contributions welcome!

1. Add feature implementation
2. Update documentation
3. Test thoroughly
4. Submit pull request

---

**Enjoy using Claude Chatbot Pro!**
