import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, Download, ExternalLink, Loader2, Trash2, Copy, Check, GitBranch, FileDown } from 'lucide-react';
import mermaid from 'mermaid';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import '../../styles/FlowchartBuilder.css';

// Initialize Mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  flowchart: {
    useMaxWidth: true,
    htmlLabels: true,
    curve: 'basis'
  }
});

const FlowchartBuilder = () => {
  const [description, setDescription] = useState('');
  const [mermaidCode, setMermaidCode] = useState('');
  const [diagramSvg, setDiagramSvg] = useState('');
  const [flowchartTitle, setFlowchartTitle] = useState('Flowchart Diagram');
  const [improvedDescription, setImprovedDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const diagramRef = useRef(null);

  // Render diagram when mermaid code changes
  useEffect(() => {
    if (mermaidCode) {
      renderDiagram();
    }
  }, [mermaidCode]);

  const renderDiagram = async () => {
    try {
      const diagramId = `diagram-${Date.now()}`;
      const { svg } = await mermaid.render(diagramId, mermaidCode);
      setDiagramSvg(svg);
      setError(null);
    } catch (err) {
      console.error('Error rendering diagram:', err);
      setError('Error rendering diagram. The Mermaid syntax may be invalid.');
    }
  };

  const handleGenerate = async () => {
    if (!description.trim() && !audioBlob) return;

    setIsLoading(true);
    setError(null);

    try {
      let textToProcess = description.trim();

      // If audio blob exists, transcribe it first
      if (audioBlob) {
        const transcription = await transcribeAudio(audioBlob);
        textToProcess = transcription;
        setDescription(transcription);
        setAudioBlob(null);
      }

      // Get Claude API key
      const claudeApiKey = localStorage.getItem('claude_api_key');
      if (!claudeApiKey) {
        throw new Error('Please configure your Claude API key in Settings');
      }

      // Call backend to generate mermaid code
      const response = await fetch('http://localhost:3001/api/generate-flowchart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-claude-api-key': claudeApiKey
        },
        body: JSON.stringify({ description: textToProcess })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        setMermaidCode(data.mermaidCode);
        setFlowchartTitle(data.title || 'Flowchart Diagram');
        setImprovedDescription(data.description || textToProcess);

        // Add to history
        setHistory(prev => [{
          id: Date.now(),
          description: textToProcess,
          mermaidCode: data.mermaidCode,
          title: data.title,
          improvedDescription: data.description,
          timestamp: new Date().toISOString()
        }, ...prev.slice(0, 9)]); // Keep last 10
      } else {
        throw new Error(data.error || 'Failed to generate diagram');
      }
    } catch (err) {
      console.error('Error generating diagram:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const transcribeAudio = async (blob) => {
    const openaiApiKey = localStorage.getItem('openai_api_key');
    if (!openaiApiKey) {
      throw new Error('Please configure your OpenAI API key in Settings for voice transcription');
    }

    const formData = new FormData();
    formData.append('audio', blob, 'recording.webm');

    const response = await fetch('http://localhost:3001/api/transcribe', {
      method: 'POST',
      headers: {
        'x-openai-api-key': openaiApiKey
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error('Transcription failed');
    }

    const data = await response.json();
    return data.text;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Could not access microphone. Please grant permission.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleVoiceToggle = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const downloadHTML = () => {
    if (!diagramSvg) return;

    const htmlContent = generateHTMLContent();
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().slice(0, 10);
    a.download = `flowchart-${timestamp}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportToHTML = () => {
    if (!diagramSvg) return;

    const htmlContent = generateHTMLContent();
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');

    // Clean up after a delay
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const generateHTMLContent = () => {
    // Escape HTML in description for safe rendering
    const escapeHtml = (text) => {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    // Enhanced markdown to HTML converter
    const markdownToHtml = (text) => {
      if (!text) return '';

      let html = escapeHtml(text);

      // Code blocks (must be before other replacements)
      html = html.replace(/```([^`]+)```/g, '<pre><code>$1</code></pre>');

      // Headers (must be on their own line)
      html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
      html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
      html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

      // Bold (before italic to handle **)
      html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

      // Italic
      html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
      html = html.replace(/_([^_\n]+)_/g, '<em>$1</em>');

      // Inline code
      html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

      // Links
      html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

      // Lists - unordered (lines starting with - or *)
      html = html.replace(/^[\-\*] (.+)$/gim, '<li>$1</li>');
      html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

      // Numbered lists
      html = html.replace(/^\d+\. (.+)$/gim, '<li>$1</li>');

      // Split into sections by double line breaks
      const sections = html.split('\n\n');
      html = sections.map(section => {
        section = section.trim();

        // Don't wrap headers, lists, code blocks, or already wrapped content
        if (section.startsWith('<h') ||
            section.startsWith('<ul') ||
            section.startsWith('<ol') ||
            section.startsWith('<pre') ||
            section.startsWith('<li')) {
          return section;
        }

        // Replace single line breaks with <br/> within paragraphs
        section = section.replace(/\n/g, '<br/>');

        // Wrap in paragraph
        return '<p>' + section + '</p>';
      }).join('\n');

      return html;
    };

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Flowchart Diagram</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 1200px;
      width: 100%;
      margin: 20px auto;
      overflow: hidden;
    }

    /* Tabs Navigation */
    .tabs-nav {
      display: flex;
      background: #f8f9fa;
      border-bottom: 2px solid #e5e7eb;
    }
    .tab-button {
      flex: 1;
      padding: 16px 24px;
      background: transparent;
      border: none;
      font-size: 16px;
      font-weight: 600;
      color: #6b7280;
      cursor: pointer;
      transition: all 0.3s;
      border-bottom: 3px solid transparent;
    }
    .tab-button:hover {
      background: #e5e7eb;
      color: #1f2937;
    }
    .tab-button.active {
      color: #667eea;
      background: white;
      border-bottom-color: #667eea;
    }

    /* Tab Content */
    .tab-content {
      display: none;
      padding: 40px;
      min-height: 500px;
    }
    .tab-content.active {
      display: block;
    }
    /* Diagram Section */
    #diagram-section h2 {
      text-align: center;
      color: #1f2937;
      margin-bottom: 30px;
      font-size: 28px;
      font-weight: 700;
    }
    .diagram-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 30px;
      background: #f8f9fa;
      border-radius: 12px;
      min-height: 400px;
    }
    .diagram-wrapper > div {
      max-width: 100%;
      display: flex;
      justify-content: center;
    }
    svg {
      max-width: 100%;
      height: auto;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      color-adjust: exact;
    }
    svg text, svg rect, svg path, svg polygon, svg circle, svg ellipse {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    /* Description Section */
    #description-section h2 {
      text-align: center;
      color: #1f2937;
      margin-bottom: 30px;
      font-size: 28px;
      font-weight: 700;
    }
    .description-wrapper {
      background: linear-gradient(135deg, #f0f4ff 0%, #e0e7ff 100%);
      border-radius: 16px;
      border-left: 6px solid #667eea;
      padding: 30px;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.1);
    }
    .description-content {
      color: #555;
      line-height: 1.8;
    }
    .description-content p {
      margin-bottom: 12px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .description-content h1,
    .description-content h2,
    .description-content h3 {
      margin-top: 24px;
      margin-bottom: 12px;
      color: #333;
      page-break-after: avoid;
      break-after: avoid;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .description-content h2 {
      font-size: 22px;
      font-weight: 700;
      color: #1f2937;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
      margin-top: 30px;
      background: linear-gradient(90deg, rgba(102, 126, 234, 0.1) 0%, transparent 100%);
      padding: 12px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
    .description-content h3 {
      font-size: 18px;
      font-weight: 600;
      color: #667eea;
      margin-top: 20px;
      padding-left: 12px;
      border-left: 3px solid #a5b4fc;
    }
    .description-content ul,
    .description-content ol {
      margin: 10px 0 10px 20px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .description-content li {
      margin-bottom: 6px;
      line-height: 1.6;
    }
    .description-content strong {
      color: #333;
      font-weight: 600;
    }
    .description-content code {
      background: #e5e7eb;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 0.9em;
      color: #1f2937;
    }
    .description-content pre {
      background: #1f2937;
      color: #e5e7eb;
      padding: 20px;
      border-radius: 8px;
      overflow-x: auto;
      margin: 15px 0;
      page-break-inside: avoid;
      break-inside: avoid;
      border-left: 4px solid #667eea;
    }
    .description-content pre code {
      background: none;
      padding: 0;
      color: inherit;
      font-size: 0.9em;
      line-height: 1.6;
    }
    .description-content a {
      color: #667eea;
      text-decoration: none;
      font-weight: 500;
    }
    .description-content a:hover {
      text-decoration: underline;
    }
    /* Process sections styling */
    .process-section {
      margin: 20px 0;
      padding: 15px;
      background: rgba(102, 126, 234, 0.05);
      border-radius: 8px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .footer {
      text-align: center;
      margin-top: 30px;
      color: #999;
      font-size: 12px;
    }
    /* Print Styles - Fixed for proper PDF generation */
    @media print {
      @page {
        size: letter portrait;
        margin: 0.5in;
      }

      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      body {
        background: white !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      .container {
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100% !important;
        background: white !important;
      }

      /* Hide tabs navigation */
      .tabs-nav {
        display: none !important;
      }

      /* Show all tab content for printing */
      .tab-content {
        display: block !important;
        padding: 0 !important;
        margin: 0 !important;
      }

      /* Diagram section - allow natural page breaks for large diagrams */
      #diagram-section {
        page-break-after: always !important;
        padding: 0 !important;
        margin: 0 !important;
      }

      #diagram-section h2 {
        font-size: 18px !important;
        margin: 0 0 0.25in 0 !important;
        page-break-after: avoid !important;
      }

      .diagram-wrapper {
        background: white !important;
        padding: 0 !important;
        margin: 0 !important;
        border-radius: 0 !important;
        display: block !important;
        text-align: center !important;
        min-height: 0 !important;
      }

      /* SVG - Allow natural breaks for large diagrams, no forced constraints */
      svg {
        max-width: 7.5in !important;
        height: auto !important;
        width: auto !important;
        display: block !important;
        margin: 0 auto !important;
      }

      /* Description section - starts on new page after diagram */
      #description-section {
        padding: 0 !important;
        margin: 0 !important;
      }

      #description-section h2 {
        font-size: 18px !important;
        margin: 0 0 0.25in 0 !important;
        page-break-after: avoid !important;
      }

      .description-wrapper {
        background: white !important;
        border-left: 3px solid #667eea !important;
        padding: 0.2in !important;
        margin: 0 !important;
        box-shadow: none !important;
        border-radius: 0 !important;
      }

      /* Description content - avoid breaking paragraphs and lists */
      .description-content h2,
      .description-content h3 {
        background: none !important;
        box-shadow: none !important;
        page-break-after: avoid !important;
        margin-top: 0.15in !important;
      }

      .description-content p {
        page-break-inside: avoid !important;
      }

      .description-content ul,
      .description-content ol,
      .description-content pre {
        page-break-inside: avoid !important;
      }

      /* Hide all footers in print */
      .footer {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Tabs Navigation -->
    <div class="tabs-nav">
      <button class="tab-button active" onclick="showTab('diagram')">
        📊 Diagrama
      </button>
      ${improvedDescription || description ? `
      <button class="tab-button" onclick="showTab('description')">
        📝 Descripción
      </button>
      ` : ''}
    </div>

    <!-- Diagram Tab -->
    <div id="diagram-section" class="tab-content active">
      <h2>📊 ${flowchartTitle}</h2>
      <div class="diagram-wrapper">
        ${diagramSvg}
      </div>
      <div class="footer">
        Generated on ${new Date().toLocaleString()}
      </div>
    </div>

    ${improvedDescription || description ? `
    <!-- Description Tab -->
    <div id="description-section" class="tab-content">
      <h2>📝 Process Description</h2>
      <div class="description-wrapper">
        <div class="description-content">
          ${markdownToHtml(improvedDescription || description)}
        </div>
      </div>
      <div class="footer">
        Process Details
      </div>
    </div>
    ` : ''}
  </div>

  <script>
    function showTab(tabName) {
      // Hide all tabs
      document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
      });
      document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
      });

      // Show selected tab
      document.getElementById(tabName + '-section').classList.add('active');
      event.target.classList.add('active');
    }
  </script>
</body>
</html>
    `;

    return htmlContent;
  };

  const exportToPDF = async () => {
    if (!diagramSvg) return;

    try {
      setIsLoading(true);

      // Create a temporary container for the diagram
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.background = 'white';
      tempContainer.style.padding = '40px';
      tempContainer.innerHTML = diagramSvg;
      document.body.appendChild(tempContainer);

      // Convert SVG to canvas with very high resolution
      const canvas = await html2canvas(tempContainer, {
        scale: 4,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true
      });

      // Remove temporary container
      document.body.removeChild(tempContainer);

      // Create PDF
      const pdf = new jsPDF('p', 'mm', 'letter');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - (margin * 2);

      // Calculate image dimensions to maximize space
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const imgRatio = imgWidth / imgHeight;

      // Use 90% of page width to make diagram larger
      let scaledWidth = contentWidth * 0.95;
      let scaledHeight = scaledWidth / imgRatio;

      // If height exceeds page, scale down to fit
      const maxHeight = pageHeight - margin - 30; // Leave space for title
      if (scaledHeight > maxHeight) {
        scaledHeight = maxHeight;
        scaledWidth = scaledHeight * imgRatio;
      }

      // Add title (use AI-generated title)
      pdf.setFontSize(18);
      pdf.setTextColor(31, 41, 55);
      pdf.setFont(undefined, 'bold');
      pdf.text(flowchartTitle, margin, margin + 8);

      // Add diagram image
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', margin, margin + 15, scaledWidth, scaledHeight);

      // Add description if available
      const descriptionToUse = improvedDescription || description;
      if (descriptionToUse && descriptionToUse.trim()) {
        pdf.addPage();

        // Title for description page (no emoji)
        pdf.setFontSize(18);
        pdf.setTextColor(31, 41, 55);
        pdf.setFont(undefined, 'bold');
        pdf.text('Process Description', margin, margin + 8);
        pdf.setFont(undefined, 'normal');

        // Helper function to process markdown inline styles
        const processInlineMarkdown = (text) => {
          // This is a simplified version - jsPDF doesn't support mixed styles well
          // We'll just strip the markdown symbols for now
          return text
            .replace(/\*\*(.*?)\*\*/g, '$1')  // Bold
            .replace(/\*(.*?)\*/g, '$1')      // Italic
            .replace(/`(.*?)`/g, '$1');       // Code
        };

        // Process description with better formatting
        const lines = descriptionToUse.split('\n');
        let yPosition = margin + 20;
        const lineHeight = 7;
        const maxWidth = contentWidth;

        lines.forEach((line, index) => {
          // Check if we need a new page
          if (yPosition > pageHeight - margin - 10) {
            pdf.addPage();
            yPosition = margin + 10;
          }

          // Handle headers
          if (line.startsWith('### ')) {
            pdf.setFontSize(12);
            pdf.setTextColor(102, 126, 234);
            pdf.setFont(undefined, 'bold');
            const text = processInlineMarkdown(line.replace('### ', ''));
            pdf.text(text, margin + 5, yPosition);
            yPosition += lineHeight + 2;
            pdf.setFont(undefined, 'normal');
          } else if (line.startsWith('## ')) {
            if (yPosition > margin + 20) yPosition += 5; // Add spacing before
            pdf.setFontSize(14);
            pdf.setTextColor(102, 126, 234);
            pdf.setFont(undefined, 'bold');
            const text = processInlineMarkdown(line.replace('## ', ''));
            pdf.text(text, margin, yPosition);
            yPosition += lineHeight + 3;
            pdf.setFont(undefined, 'normal');
          } else if (line.startsWith('# ')) {
            if (yPosition > margin + 20) yPosition += 8; // Add spacing before
            pdf.setFontSize(16);
            pdf.setTextColor(31, 41, 55);
            pdf.setFont(undefined, 'bold');
            const text = processInlineMarkdown(line.replace('# ', ''));
            pdf.text(text, margin, yPosition);
            yPosition += lineHeight + 4;
            pdf.setFont(undefined, 'normal');
          } else if (line.startsWith('- ') || line.startsWith('* ')) {
            pdf.setFontSize(11);
            pdf.setTextColor(85, 85, 85);
            const text = '• ' + processInlineMarkdown(line.substring(2));
            const splitText = pdf.splitTextToSize(text, maxWidth - 5);
            pdf.text(splitText, margin + 5, yPosition);
            yPosition += splitText.length * lineHeight;
          } else if (line.match(/^\d+\.\s/)) {
            pdf.setFontSize(11);
            pdf.setTextColor(85, 85, 85);
            const text = processInlineMarkdown(line);
            const splitText = pdf.splitTextToSize(text, maxWidth - 5);
            pdf.text(splitText, margin + 5, yPosition);
            yPosition += splitText.length * lineHeight;
          } else if (line.trim() === '') {
            yPosition += lineHeight * 0.5; // Empty line spacing
          } else {
            // Regular paragraph
            pdf.setFontSize(11);
            pdf.setTextColor(85, 85, 85);
            const text = processInlineMarkdown(line);
            const splitText = pdf.splitTextToSize(text, maxWidth);
            pdf.text(splitText, margin, yPosition);
            yPosition += splitText.length * lineHeight;
          }
        });
      }

      // Add footer to all pages
      const totalPages = pdf.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text(
          `Generated with Flowchart Builder - ${new Date().toLocaleDateString()}`,
          pageWidth / 2,
          pageHeight - 8,
          { align: 'center' }
        );
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
      }

      // Download PDF
      const timestamp = new Date().toISOString().slice(0, 10);
      pdf.save(`flowchart-${timestamp}.pdf`);

      setIsLoading(false);
    } catch (error) {
      console.error('Error generating PDF:', error);
      setError('Error generating PDF. Please try again.');
      setIsLoading(false);
    }
  };

  const downloadMermaidCode = () => {
    if (!mermaidCode) return;

    const blob = new Blob([mermaidCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flowchart.mmd';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyMermaidCode = () => {
    if (!mermaidCode) return;
    navigator.clipboard.writeText(mermaidCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadFromHistory = (item) => {
    setDescription(item.description);
    setMermaidCode(item.mermaidCode);
    setFlowchartTitle(item.title || 'Flowchart Diagram');
    setImprovedDescription(item.improvedDescription || item.description);
  };

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear the history?')) {
      setHistory([]);
    }
  };

  return (
    <div className="flowchart-builder-container">
      <div className="flowchart-builder-header">
        <div className="header-title">
          <GitBranch size={24} />
          <div>
            <h2>Flowchart Builder</h2>
            <p className="header-subtitle">Describe your process in natural language or use voice</p>
          </div>
        </div>
      </div>

      <div className="flowchart-builder-content">
        <div className="input-section">
          <h3>Describe Your Process</h3>
          <div className="input-container">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your flowchart in natural language...

Example: 'Create a flowchart for a user login process. Start with login page, check if credentials are valid, if yes go to dashboard, if no show error and return to login.'"
              rows={6}
              disabled={isLoading}
            />
            <div className="input-actions">
              <button
                className={`voice-btn ${isRecording ? 'recording' : ''} ${audioBlob ? 'has-audio' : ''}`}
                onClick={handleVoiceToggle}
                disabled={isLoading}
                title={isRecording ? 'Stop recording' : 'Start voice recording'}
              >
                {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                {isRecording && <span className="recording-pulse"></span>}
              </button>
              <button
                className="generate-btn"
                onClick={handleGenerate}
                disabled={isLoading || (!description.trim() && !audioBlob)}
              >
                {isLoading ? <Loader2 size={20} className="spinning" /> : <Send size={20} />}
                <span>{isLoading ? 'Generating...' : 'Generate'}</span>
              </button>
            </div>
          </div>
          {audioBlob && (
            <div className="audio-indicator">
              🎤 Voice recording ready - Click Generate to transcribe and create diagram
            </div>
          )}
          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}
        </div>

        {(mermaidCode || diagramSvg) && (
          <div className="diagram-section">
            <div className="section-header">
              <h3>Generated Diagram</h3>
              <div className="diagram-actions">
                <button onClick={copyMermaidCode} className="action-btn" title="Copy Mermaid code">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                </button>
                <button onClick={downloadMermaidCode} className="action-btn" title="Download Mermaid code">
                  <Download size={16} />
                  <span>Download</span>
                </button>
                <button onClick={exportToHTML} className="action-btn" title="Open in new tab">
                  <ExternalLink size={16} />
                  <span>Preview</span>
                </button>
                <button onClick={downloadHTML} className="action-btn" title="Download as HTML file">
                  <Download size={16} />
                  <span>Download HTML</span>
                </button>
                <button onClick={exportToPDF} className="action-btn primary" title="Download as PDF">
                  <FileDown size={16} />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>

            <div className="diagram-preview" ref={diagramRef}>
              {diagramSvg ? (
                <div dangerouslySetInnerHTML={{ __html: diagramSvg }} />
              ) : (
                <div className="diagram-loading">
                  <Loader2 size={32} className="spinning" />
                  <p>Rendering diagram...</p>
                </div>
              )}
            </div>

            {mermaidCode && (
              <details className="mermaid-code-details">
                <summary>View Mermaid Code</summary>
                <pre className="mermaid-code">{mermaidCode}</pre>
              </details>
            )}
          </div>
        )}

        {history.length > 0 && (
          <div className="history-section">
            <div className="section-header">
              <h3>History</h3>
              <button onClick={clearHistory} className="clear-btn">
                <Trash2 size={14} />
                Clear
              </button>
            </div>
            <div className="history-list">
              {history.map(item => (
                <div key={item.id} className="history-item" onClick={() => loadFromHistory(item)}>
                  <div className="history-item-content">
                    <p className="history-description">{item.description.substring(0, 100)}...</p>
                    <span className="history-time">{new Date(item.timestamp).toLocaleString()}</span>
                  </div>
                  <GitBranch size={16} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlowchartBuilder;
