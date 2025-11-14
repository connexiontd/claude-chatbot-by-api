// Parse artifacts from Claude's response
// Artifacts are code/documents that Claude creates, marked with special tags

// Auto-detect code blocks that should be artifacts (like claude.ai does)
function detectCodeBlockArtifacts(text) {
  const artifacts = [];
  // Match markdown code blocks
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;

  let match;
  let artifactCount = 0;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    const language = (match[1] || 'text').toLowerCase();
    const content = match[2].trim();
    const lines = content.split('\n').length;
    const chars = content.length;

    // Determine if this should be an artifact (like claude.ai)
    let shouldCreateArtifact = false;
    let type = 'code';
    let title = 'Code';

    // ALWAYS create artifact for HTML (complete documents or substantial snippets)
    if (language === 'html') {
      shouldCreateArtifact = true;
      type = 'html';
      // Check if it's a complete HTML document
      if (content.includes('<!DOCTYPE') || content.includes('<html')) {
        title = 'HTML Document';
      } else {
        title = 'HTML Code';
      }
    }
    // ALWAYS create artifact for JSX/React
    else if (language === 'jsx' || language === 'tsx' || language === 'react') {
      shouldCreateArtifact = true;
      type = 'react';
      // Try to extract component name from code
      const componentMatch = content.match(/(?:function|const|class)\s+(\w+)/);
      if (componentMatch) {
        title = `${componentMatch[1]} Component`;
      } else {
        title = 'React Component';
      }
    }
    // Create artifact for Python with substantial code
    else if (language === 'python' && (lines >= 15 || chars >= 400)) {
      shouldCreateArtifact = true;
      type = 'code';
      title = 'Python Script';
    }
    // Create artifact for JavaScript with substantial code
    else if ((language === 'javascript' || language === 'js') && (lines >= 15 || chars >= 400)) {
      shouldCreateArtifact = true;
      type = 'code';
      title = 'JavaScript Code';
    }
    // Create artifact for any other language with substantial code (>20 lines or >600 chars)
    else if (lines >= 20 || chars >= 600) {
      shouldCreateArtifact = true;
      type = 'code';
      title = `${language.charAt(0).toUpperCase() + language.slice(1)} Code`;
    }
    // SVG should be treated as viewable
    else if (language === 'svg' || content.includes('<svg')) {
      shouldCreateArtifact = true;
      type = 'html';
      title = 'SVG Image';
    }

    if (shouldCreateArtifact) {
      artifactCount++;
      artifacts.push({
        identifier: `auto-${language}-${Date.now()}-${artifactCount}`,
        type: type,
        language: language,
        title: title,
        content: content,
        startIndex: match.index,
        endIndex: match.index + match[0].length,
        isAutoDetected: true
      });
    }
  }

  return artifacts;
}

export function parseArtifacts(text) {
  const artifacts = [];
  const artifactRegex = /<antArtifact[^>]*>([\s\S]*?)<\/antArtifact>/g;

  let match;
  while ((match = artifactRegex.exec(text)) !== null) {
    const fullMatch = match[0];
    const content = match[1].trim();

    // Extract attributes
    const identifierMatch = fullMatch.match(/identifier="([^"]*)"/);
    const typeMatch = fullMatch.match(/type="([^"]*)"/);
    const languageMatch = fullMatch.match(/language="([^"]*)"/);
    const titleMatch = fullMatch.match(/title="([^"]*)"/);

    artifacts.push({
      identifier: identifierMatch ? identifierMatch[1] : `artifact-${Date.now()}`,
      type: typeMatch ? typeMatch[1] : 'code',
      language: languageMatch ? languageMatch[1] : null,
      title: titleMatch ? titleMatch[1] : 'Untitled',
      content: content,
      startIndex: match.index,
      endIndex: match.index + fullMatch.length,
      isAutoDetected: false
    });
  }

  // If no explicit artifacts found, try auto-detection
  if (artifacts.length === 0) {
    const autoArtifacts = detectCodeBlockArtifacts(text);
    artifacts.push(...autoArtifacts);
  }

  return artifacts;
}

export function removeArtifactTags(text) {
  // For explicit artifacts (with tags), remove the tags but keep content
  let result = text.replace(
    /<antArtifact[^>]*>([\s\S]*?)<\/antArtifact>/g,
    (match, content) => {
      const languageMatch = match.match(/language="([^"]*)"/);
      const language = languageMatch ? languageMatch[1] : '';

      // Return the code block in markdown format so it displays normally
      return `\n\`\`\`${language}\n${content}\n\`\`\`\n`;
    }
  );

  // For auto-detected artifacts, DON'T remove them - they should stay visible
  // This is how claude.ai works: code is visible AND in the artifact panel

  return result;
}

export function hasArtifacts(text) {
  return /<antArtifact[^>]*>/.test(text);
}

// Add artifact-friendly system prompt
export const ARTIFACT_SYSTEM_PROMPT = `
# Code Generation Guidelines

When users ask you to create, generate, or build code (especially HTML, React, or substantial programs):

## HTML Documents
- Create COMPLETE, runnable HTML documents with proper structure
- Include inline CSS styles for better presentation
- Use semantic HTML5 elements
- Make it visually appealing with modern design
- Always include <!DOCTYPE html>, <html>, <head>, and <body> tags

Example structure:
\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page Title</title>
    <style>
        /* Modern, appealing styles here */
        body { font-family: system-ui; }
    </style>
</head>
<body>
    <!-- Content here -->
</body>
</html>
\`\`\`

## React Components
- Create complete, functional React components
- Include necessary imports
- Use modern React patterns (hooks, functional components)
- Add comments explaining key parts
- Make components reusable

## General Code
- Provide complete, runnable code (not snippets unless asked)
- Include comments and documentation
- Use best practices for the language
- Format code properly with consistent indentation

The system will automatically detect HTML, React, and substantial code blocks to provide preview and download capabilities.
`;
