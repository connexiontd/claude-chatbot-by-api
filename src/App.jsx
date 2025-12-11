import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import Settings from './components/Settings';
import ArtifactsPanel from './components/ArtifactsPanel';
import ToolResult from './components/ToolResult';
import ThemeToggle from './components/ThemeToggle';
import AdvancedOptionsMenu from './components/AdvancedOptionsMenu';
import AudioGenerationDialog from './components/AudioGenerationDialog';
import SearchBar from './components/SearchBar';
import HelpMenu from './components/HelpMenu';
import Tools from './components/Tools';
import WelcomeScreen from './components/WelcomeScreen';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { ClaudeService, WhisperService, DallEService, TTSService, GPTService } from './services/claudeApi';
import { WebSearchService } from './services/webSearch';
import { Base64Utils } from './services/base64Utils';
import { ConversationStorage } from './services/conversationStorage';
import { AI_GENERATION_TOOLS, AIGenerationExecutor } from './services/aiGenerationTools';
import { parseArtifacts, removeArtifactTags, ARTIFACT_SYSTEM_PROMPT } from './services/artifactParser';
import { AlertCircle, Loader2, Sliders, Volume2, StopCircle, Search, ChevronDown, Settings as SettingsIcon, MoreHorizontal, Home } from 'lucide-react';
import './styles/App.css';

function App() {
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [advancedOptionsOpen, setAdvancedOptionsOpen] = useState(false);
  const [audioDialogOpen, setAudioDialogOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [claudeService, setClaudeService] = useState(null);
  const [whisperService, setWhisperService] = useState(null);
  const [dallEService, setDallEService] = useState(null);
  const [ttsService, setTTSService] = useState(null);
  const [gptService, setGPTService] = useState(null);
  const [webSearchService] = useState(new WebSearchService());
  const [aiGenerationExecutor, setAIGenerationExecutor] = useState(null);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [error, setError] = useState(null);
  const [currentArtifact, setCurrentArtifact] = useState(null);
  const [advancedOptions, setAdvancedOptions] = useState({
    thinkingMode: false,
    imageGeneration: false,
    audioGeneration: false,
    webSearch: false,
    model: 'claude-sonnet-4-20250514',
    autoTTS: false,
    autoTTSVoice: 'alloy',
    autoTTSSpeed: 1.0
  });
  const [editingText, setEditingText] = useState('');
  const [toolsViewOpen, setToolsViewOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const streamingMessageRef = useRef('');
  const abortControllerRef = useRef(null);
  const messageRefs = useRef([]);
  const userScrolledUp = useRef(false);

  // Initialize on mount
  useEffect(() => {
    const savedConversations = ConversationStorage.getAllConversations();
    setConversations(savedConversations);

    // Load API keys and model
    const claudeKey = localStorage.getItem('claude_api_key');
    const openaiKey = localStorage.getItem('openai_api_key');
    const savedSystemPrompt = localStorage.getItem('system_prompt') || '';
    const savedModel = localStorage.getItem('claude_model') || 'claude-sonnet-4-20250514';
    const savedTemperature = localStorage.getItem('claude_temperature');
    const savedTopP = localStorage.getItem('claude_top_p');
    const savedAdvancedOptions = localStorage.getItem('advanced_options');

    setSystemPrompt(savedSystemPrompt);

    if (savedAdvancedOptions) {
      setAdvancedOptions(JSON.parse(savedAdvancedOptions));
    }

    if (claudeKey) {
      const temperature = savedTemperature ? parseFloat(savedTemperature) : 1.0;
      const topP = savedTopP ? parseFloat(savedTopP) : 1.0;
      setClaudeService(new ClaudeService(claudeKey, savedModel, temperature, topP));
    }
    if (openaiKey) {
      const whisper = new WhisperService(openaiKey);
      const dalle = new DallEService(openaiKey);
      const tts = new TTSService(openaiKey);
      const gpt = new GPTService(openaiKey);

      setWhisperService(whisper);
      setDallEService(dalle);
      setTTSService(tts);
      setGPTService(gpt);

      // Initialize AI Generation Executor
      const aiGenExecutor = new AIGenerationExecutor(dalle, tts, webSearchService);
      setAIGenerationExecutor(aiGenExecutor);
    }

    // Load first conversation if available, or create empty one for WelcomeScreen
    if (savedConversations.length > 0) {
      setCurrentConversationId(savedConversations[0].id);
      setCurrentConversation(savedConversations[0]);
    } else {
      // Create and SAVE empty conversation to show WelcomeScreen
      const emptyConversation = ConversationStorage.createNewConversation();
      ConversationStorage.saveConversation(emptyConversation);
      setConversations([emptyConversation]);
      setCurrentConversationId(emptyConversation.id);
      setCurrentConversation(emptyConversation);
    }
  }, []);

  // Update Claude model when advanced options change
  useEffect(() => {
    if (claudeService && advancedOptions.model) {
      claudeService.setModel(advancedOptions.model);
      localStorage.setItem('claude_model', advancedOptions.model);
    }
    localStorage.setItem('advanced_options', JSON.stringify(advancedOptions));
  }, [advancedOptions, claudeService]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.header-dropdown')) {
        setMoreMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Detect if user scrolled up
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

      // User is considered "at bottom" if within 150px of the bottom
      userScrolledUp.current = distanceFromBottom > 150;
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Smart scroll to bottom when messages change
  useEffect(() => {
    // Only auto-scroll if user hasn't scrolled up manually
    if (!userScrolledUp.current && messagesEndRef.current) {
      // Check if last message has an artifact
      const lastMessage = currentConversation?.messages?.[currentConversation.messages.length - 1];
      const hasArtifact = lastMessage?.artifact;

      // Don't auto-scroll during artifact generation (prevents jumping)
      // Only scroll when streaming is complete OR message has no artifact
      if (!isStreaming || !hasArtifact) {
        // Use requestAnimationFrame for smoother scroll
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    }
  }, [currentConversation?.messages, isStreaming]);

  // Keyboard shortcut for search (Ctrl+F)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts when user is typing in an input field
      const isInputField = e.target.tagName === 'INPUT' ||
                           e.target.tagName === 'TEXTAREA' ||
                           e.target.isContentEditable;

      if (isInputField) return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setSearchBarOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNewConversation = () => {
    const newConv = ConversationStorage.createNewConversation();
    const saved = ConversationStorage.saveConversation(newConv);
    setConversations((prev) => [saved, ...prev]);
    setCurrentConversationId(saved.id);
    setCurrentConversation(saved);
    setError(null);
    setCurrentArtifact(null);
  };

  const handleGoHome = () => {
    // Look for an existing empty conversation to show WelcomeScreen
    const emptyConv = conversations.find(conv => conv.messages.length === 0);

    if (emptyConv) {
      // Switch to existing empty conversation
      setCurrentConversationId(emptyConv.id);
      setCurrentConversation(emptyConv);
      setError(null);
      setCurrentArtifact(null);
    } else {
      // No empty conversation found, create a new one
      handleNewConversation();
    }
  };

  const handleSelectConversation = (conversationId) => {
    // Flush any pending saves first to ensure we have the latest data
    ConversationStorage._flushPendingSaves();

    const conv = ConversationStorage.getConversation(conversationId);

    // Validate conversation exists
    if (!conv) {
      console.error(`Conversation ${conversationId} not found`);
      setError('Conversation not found. Creating new conversation.');
      handleNewConversation();
      return;
    }

    setCurrentConversationId(conversationId);
    setCurrentConversation(conv);
    setError(null);
    setCurrentArtifact(null);
  };

  const handleDeleteConversation = (conversationId) => {
    try {
      // Flush pending saves before deletion
      ConversationStorage._flushPendingSaves();

      ConversationStorage.deleteConversation(conversationId);
      const updated = ConversationStorage.getAllConversations();
      setConversations(updated);

      if (conversationId === currentConversationId) {
        if (updated.length > 0) {
          setCurrentConversationId(updated[0].id);
          setCurrentConversation(updated[0]);
        } else {
          handleNewConversation();
        }
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
      setError('Failed to delete conversation. Please try again.');
    }
  };

  const handleRenameConversation = (conversationId, newTitle) => {
    ConversationStorage.updateConversationTitle(conversationId, newTitle);
    const updated = ConversationStorage.getAllConversations();
    setConversations(updated);

    if (conversationId === currentConversationId) {
      const updatedCurrent = updated.find(c => c.id === conversationId);
      setCurrentConversation(updatedCurrent);
    }
  };

  const handleDownloadConversation = (conversation) => {
    // Format conversation as plain text
    let textContent = `# ${conversation.title}\n`;
    textContent += `Created: ${new Date(conversation.createdAt).toLocaleString()}\n`;
    textContent += `Last Updated: ${new Date(conversation.updatedAt).toLocaleString()}\n`;
    textContent += `Messages: ${conversation.messages.length}\n`;
    textContent += `\n${'='.repeat(80)}\n\n`;

    conversation.messages.forEach((message, index) => {
      const role = message.role === 'user' ? 'USER' : 'CLAUDE';
      textContent += `[${role}]\n`;

      if (typeof message.content === 'string') {
        textContent += message.content + '\n';
      } else if (Array.isArray(message.content)) {
        message.content.forEach(block => {
          if (block.type === 'text') {
            textContent += block.text + '\n';
          } else if (block.type === 'tool_use') {
            textContent += `\n[Tool: ${block.name}]\n`;
            textContent += `Input: ${JSON.stringify(block.input, null, 2)}\n`;
          } else if (block.type === 'tool_result') {
            textContent += `\n[Tool Result]\n`;
            textContent += `${JSON.stringify(block.content, null, 2)}\n`;
          }
        });
      }

      textContent += `\n${'-'.repeat(80)}\n\n`;
    });

    // Create download
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conversation.title.replace(/[^a-z0-9]/gi, '_')}_${conversation.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSummary = async (conversation) => {
    if (!claudeService) {
      alert('Please configure your Claude API key in Settings first.');
      return;
    }

    try {
      // Show loading indicator
      setIsLoading(true);

      // Format conversation for summary
      let conversationText = '';
      conversation.messages.forEach(msg => {
        const role = msg.role === 'user' ? 'User' : 'Claude';
        if (typeof msg.content === 'string') {
          conversationText += `${role}: ${msg.content}\n\n`;
        } else if (Array.isArray(msg.content)) {
          msg.content.forEach(block => {
            if (block.type === 'text') {
              conversationText += `${role}: ${block.text}\n\n`;
            }
          });
        }
      });

      // Truncate if too long (keep last 100k chars for context)
      if (conversationText.length > 100000) {
        conversationText = '...[earlier messages truncated]...\n\n' + conversationText.slice(-100000);
      }

      // Create summary request using Haiku (most economical)
      const summaryService = new ClaudeService(
        localStorage.getItem('claude_api_key'),
        'claude-3-haiku-20240307', // Haiku - most economical
        1.0,
        1.0
      );

      const summaryPrompt = `Please provide a comprehensive summary of this conversation. Include:
1. Main topics discussed
2. Key decisions or conclusions
3. Important technical details
4. Action items or next steps (if any)

Format the summary in clear markdown with sections.

Conversation:
${conversationText}`;

      // Use streaming to avoid timeout
      let summary = '';
      const stream = summaryService.streamMessage([
        { role: 'user', content: summaryPrompt }
      ]);

      for await (const chunk of stream) {
        if (chunk.type === 'text') {
          summary += chunk.content;
        }
      }

      // Create summary document
      let summaryDoc = `# ${conversation.title} - AI Summary\n\n`;
      summaryDoc += `**Generated**: ${new Date().toLocaleString()}\n`;
      summaryDoc += `**Model**: Claude 3 Haiku\n`;
      summaryDoc += `**Original Messages**: ${conversation.messages.length}\n\n`;
      summaryDoc += `${'='.repeat(80)}\n\n`;
      summaryDoc += summary;
      summaryDoc += `\n\n${'='.repeat(80)}\n\n`;
      summaryDoc += `*Summary generated by Claude 3 Haiku*\n`;

      // Download
      const blob = new Blob([summaryDoc], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${conversation.title.replace(/[^a-z0-9]/gi, '_')}_summary.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setIsLoading(false);
    } catch (error) {
      console.error('Error generating summary:', error);
      alert('Failed to generate summary: ' + error.message);
      setIsLoading(false);
    }
  };

  const handleSaveKeys = (claudeKey, openaiKey, systemPromptText, model, sudoPassword, temperature, topP) => {
    if (claudeKey) {
      const selectedModel = model || 'claude-sonnet-4-20250514';
      const temp = temperature !== undefined ? temperature : 1.0;
      const tp = topP !== undefined ? topP : 1.0;
      setClaudeService(new ClaudeService(claudeKey, selectedModel, temp, tp));
    }
    if (openaiKey) {
      const whisper = new WhisperService(openaiKey);
      const dalle = new DallEService(openaiKey);
      const tts = new TTSService(openaiKey);
      const gpt = new GPTService(openaiKey);

      setWhisperService(whisper);
      setDallEService(dalle);
      setTTSService(tts);
      setGPTService(gpt);

      // Initialize AI Generation Executor
      const aiGenExecutor = new AIGenerationExecutor(dalle, tts, webSearchService);
      setAIGenerationExecutor(aiGenExecutor);
    }
    setSystemPrompt(systemPromptText);

    // Note: sudo password handling removed as toolExecutor is not implemented
    // If needed in future, implement proper tool executor
  };

  const updateConversationTitle = (firstUserMessage) => {
    if (!currentConversation || !currentConversation.messages) return;

    if (currentConversation.messages.length === 1) {
      const title = firstUserMessage.length > 50
        ? firstUserMessage.substring(0, 50) + '...'
        : firstUserMessage;
      ConversationStorage.updateConversationTitle(currentConversationId, title);

      const updated = ConversationStorage.getAllConversations();
      setConversations(updated);
      const current = updated.find((c) => c.id === currentConversationId);
      if (current) {
        setCurrentConversation(current);
      }
    }
  };

  // Clean messages before sending to Claude API
  // Remove extra fields that we use internally but API doesn't accept
  const cleanMessagesForAPI = (messages) => {
    // Keep only last 50 messages to avoid token limit (200K tokens)
    // This prevents "prompt is too long" errors
    const MAX_MESSAGES = 50;
    let messagesToProcess = messages;

    if (messages.length > MAX_MESSAGES) {
      console.warn(`⚠️ Too many messages (${messages.length}), keeping last ${MAX_MESSAGES}`);
      messagesToProcess = messages.slice(-MAX_MESSAGES);
    }

    return messagesToProcess.map(msg => {
      // Create a clean copy with only the fields Claude API accepts
      const cleanMsg = {
        role: msg.role,
        content: msg.content
      };

      // Handle messages with tool uses - convert to proper format
      if (msg.role === 'assistant' && msg.toolUses && msg.toolUses.length > 0) {
        // Build content array with text and tool_use blocks
        const contentArray = [];

        // Add text content if it exists
        if (msg.content && msg.content.trim() !== '') {
          contentArray.push({
            type: 'text',
            text: msg.content
          });
        }

        // Add tool_use blocks
        for (const toolUse of msg.toolUses) {
          contentArray.push({
            type: 'tool_use',
            id: toolUse.id,
            name: toolUse.name,
            input: toolUse.input
          });
        }

        cleanMsg.content = contentArray;
      }

      // Truncate very long text content to prevent token overflow
      if (typeof cleanMsg.content === 'string' && cleanMsg.content.length > 50000) {
        console.warn(`⚠️ Message content too long (${cleanMsg.content.length} chars), truncating`);
        cleanMsg.content = cleanMsg.content.substring(0, 50000) + '\n[...content truncated due to length...]';
      }

      return cleanMsg;
    });
  };

  const handleSendMessage = async (text, files) => {
    if (!claudeService) {
      setError('Please configure your Claude API key in Settings');
      setSettingsOpen(true);
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      // Prepare user message
      let userMessageContent;
      if (files.length > 0) {
        userMessageContent = await claudeService.prepareMessageWithFiles(text, files);
      } else {
        userMessageContent = text;
      }

      const userMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        role: 'user',
        content: userMessageContent,
      };

      // Add user message to conversation
      let updatedMessages = [...currentConversation.messages, userMessage];
      let updatedConversation = {
        ...currentConversation,
        messages: updatedMessages,
        updatedAt: new Date().toISOString(),
      };

      ConversationStorage.saveConversation(updatedConversation);
      setCurrentConversation(updatedConversation);
      setConversations(ConversationStorage.getAllConversations());

      // Update title if first message
      const userText = typeof userMessageContent === 'string'
        ? userMessageContent
        : userMessageContent.find((c) => c.type === 'text')?.text || 'New Chat';
      updateConversationTitle(userText);

      // Check for AI capabilities
      const hasAICapabilities = advancedOptions.imageGeneration ||
                                 advancedOptions.audioGeneration ||
                                 advancedOptions.webSearch;

      // Debug logging
      console.log('🔍 Advanced Options:', advancedOptions);
      console.log('🤖 AI Executor exists:', !!aiGenerationExecutor);
      console.log('✨ Has AI Capabilities:', hasAICapabilities);

      // Prepare system prompt with artifacts and mode support
      let fullSystemPrompt = systemPrompt + '\n\n' + ARTIFACT_SYSTEM_PROMPT;

      // Add AI capabilities prompt if enabled
      if (hasAICapabilities && aiGenerationExecutor) {
        let capabilitiesPrompt = '\n\nYou have access to additional capabilities:';
        if (advancedOptions.imageGeneration) {
          capabilitiesPrompt += '\n- Image Generation: You can generate images using the generate_image tool when users ask for visual content.';
        }
        if (advancedOptions.audioGeneration) {
          capabilitiesPrompt += '\n- Audio Generation: You can convert text to speech using the generate_speech tool when users want to hear text.';
        }
        if (advancedOptions.webSearch) {
          capabilitiesPrompt += '\n- Web Search: You can search the web using the web_search tool for up-to-date information. Set deep_search=true to fetch and analyze the full content of the top 3 result pages for more detailed research. Use deep search when users need comprehensive information or ask for in-depth analysis.';
        }
        capabilitiesPrompt += '\n\nUse these tools proactively when appropriate for the user\'s request.';
        fullSystemPrompt += capabilitiesPrompt;
      }

      // Select tools based on advanced options
      let selectedTools = [];

      // Add AI Generation tools if any capability is enabled
      if (hasAICapabilities && aiGenerationExecutor) {
        // Add enabled tools
        AI_GENERATION_TOOLS.forEach(tool => {
          if (tool.name === 'generate_image' && advancedOptions.imageGeneration) {
            selectedTools.push(tool);
          } else if (tool.name === 'generate_speech' && advancedOptions.audioGeneration) {
            selectedTools.push(tool);
          } else if (tool.name === 'web_search' && advancedOptions.webSearch) {
            selectedTools.push(tool);
          }
        });
      }

      // If no tools selected, set to null
      if (selectedTools.length === 0) {
        selectedTools = null;
      }

      // Debug: Log selected tools
      console.log('🛠️ Selected Tools:', selectedTools ? selectedTools.map(t => t.name) : 'None');

      // Create AbortController for stopping stream
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      // Streaming loop with tool use support
      let continueLoop = true;
      while (continueLoop) {
        const assistantMessage = {
          id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          role: 'assistant',
          content: '',
          toolUses: []
        };

        setIsStreaming(true);
        streamingMessageRef.current = '';

        // Clean messages before sending to API (remove extra fields like toolUses, toolResults)
        const cleanedMessages = cleanMessagesForAPI(updatedMessages);

        // Configure thinking mode if enabled
        const thinkingConfig = advancedOptions.thinkingMode ? {
          type: 'enabled',
          budget_tokens: 10000 // Allow up to 10k tokens for thinking
        } : null;

        // Stream response with tools if enabled
        const stream = claudeService.streamMessage(
          cleanedMessages,
          fullSystemPrompt,
          selectedTools,
          signal,
          thinkingConfig
        );

        let currentToolUse = null;
        let finalMessage = null;

        for await (const chunk of stream) {
          if (chunk.type === 'text') {
            streamingMessageRef.current += chunk.content;
            setCurrentConversation((prev) => ({
              ...prev,
              messages: [
                ...updatedMessages,
                { ...assistantMessage, content: streamingMessageRef.current }
              ],
            }));
          } else if (chunk.type === 'tool_use_start') {
            currentToolUse = {
              id: chunk.id,
              name: chunk.name,
              input: {}
            };
          } else if (chunk.type === 'tool_input' && currentToolUse) {
            // Tool input is being streamed (we'll get it from finalMessage)
          } else if (chunk.type === 'final_message') {
            finalMessage = chunk.message;
          }
        }

        // Process final message
        if (finalMessage) {
          assistantMessage.content = '';
          const toolUses = [];

          for (const block of finalMessage.content) {
            if (block.type === 'text') {
              assistantMessage.content += block.text;
            } else if (block.type === 'tool_use') {
              toolUses.push({
                id: block.id,
                name: block.name,
                input: block.input
              });
            }
          }

          assistantMessage.toolUses = toolUses;

          // Check for artifacts
          const artifacts = parseArtifacts(assistantMessage.content);
          if (artifacts.length > 0) {
            const artifact = artifacts[0];
            assistantMessage.artifact = artifact; // Store artifact in message
            assistantMessage.content = removeArtifactTags(assistantMessage.content);

            // Auto-open only for media artifacts (image/audio), not code
            const isMediaArtifact = artifact.type === 'image' || artifact.type === 'audio';
            if (isMediaArtifact) {
              setCurrentArtifact(artifact);
            }
            // Code artifacts will show as icon and open on click
          }

          // Auto TTS for responses (if enabled and no tool uses)
          if (advancedOptions.autoTTS && ttsService && toolUses.length === 0) {
            const textContent = assistantMessage.content.trim();
            if (textContent.length > 0) {
              // Limit to 4096 characters (OpenAI TTS limit)
              const MAX_TTS_LENGTH = 4096;
              const ttsText = textContent.length > MAX_TTS_LENGTH
                ? textContent.substring(0, MAX_TTS_LENGTH)
                : textContent;

              try {
                const audioBlob = await ttsService.generateSpeech(ttsText, {
                  voice: advancedOptions.autoTTSVoice,
                  speed: advancedOptions.autoTTSSpeed
                });

                // Convert to base64
                const reader = new FileReader();
                const base64Audio = await new Promise((resolve) => {
                  reader.onloadend = () => resolve(reader.result.split(',')[1]);
                  reader.readAsDataURL(audioBlob);
                });

                // Add audio to message
                assistantMessage.autoAudio = {
                  base64: base64Audio,
                  voice: advancedOptions.autoTTSVoice,
                  speed: advancedOptions.autoTTSSpeed,
                  textLength: ttsText.length
                };
              } catch (error) {
                console.error('Auto TTS generation failed:', error);
                // Continue without audio if generation fails
              }
            }
          }

          // Only add the message if it has content or tool uses
          // (API doesn't accept completely empty messages)
          if (assistantMessage.content.trim() !== '' || toolUses.length > 0) {
            updatedMessages = [...updatedMessages, assistantMessage];
          }

          // Execute tools if any
          if (toolUses.length > 0) {
            // Add tool results
            const toolResults = await Promise.all(
              toolUses.map(async (toolUse) => {
                let result;

                // Use AI Generation Executor
                result = await aiGenerationExecutor.executeTool(toolUse.name, toolUse.input);

                // Auto-create artifact if one was generated
                if (result.success && result.artifact) {
                  setCurrentArtifact(result.artifact);
                }

                return {
                  toolUse,
                  result
                };
              })
            );

            // Store tool results in message
            assistantMessage.toolResults = toolResults;

            // Add tool result messages for Claude
            for (const { toolUse, result } of toolResults) {
              updatedMessages.push({
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                role: 'user',
                content: [
                  {
                    type: 'tool_result',
                    tool_use_id: toolUse.id,
                    content: JSON.stringify(result)
                  }
                ]
              });
            }

            // Continue the conversation with tool results
            continueLoop = true;
          } else {
            // No tool use, end the loop
            continueLoop = false;
          }
        } else {
          continueLoop = false;
        }

        setIsStreaming(false);
      }

      // Save final conversation
      const finalConversation = {
        ...updatedConversation,
        messages: updatedMessages,
        updatedAt: new Date().toISOString(),
      };

      ConversationStorage.saveConversation(finalConversation);
      setCurrentConversation(finalConversation);
      setConversations(ConversationStorage.getAllConversations());

    } catch (err) {
      // Handle abort separately (user clicked stop)
      if (err.name === 'AbortError') {
        console.log('Stream stopped by user');
        setError('Response stopped by user');
      } else {
        console.error('Error sending message:', err);
        setError(err.message || 'Failed to send message. Please check your API key.');
      }
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleTranscribe = async (audioBlob) => {
    if (!whisperService) {
      throw new Error('Please configure your OpenAI API key in Settings');
    }
    return await whisperService.transcribeAudio(audioBlob);
  };

  const handleGenerateAudio = async (options) => {
    if (!ttsService) {
      return {
        success: false,
        error: 'TTS service not initialized. Please add your OpenAI API key in settings.'
      };
    }

    try {
      const audioBlob = await ttsService.generateSpeech(options.text, {
        voice: options.voice,
        speed: options.speed
      });

      // Convert blob to base64
      const reader = new FileReader();
      return new Promise((resolve) => {
        reader.onloadend = () => {
          const base64 = reader.result.split(',')[1];
          resolve({
            success: true,
            base64: base64,
            voice: options.voice,
            speed: options.speed
          });
        };
        reader.readAsDataURL(audioBlob);
      });
    } catch (error) {
      console.error('Audio generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate audio'
      };
    }
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setIsLoading(false);
  };

  const handleSearchResultClick = (messageIndex) => {
    // Scroll to the message
    if (messageRefs.current[messageIndex]) {
      messageRefs.current[messageIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
      // Highlight briefly
      messageRefs.current[messageIndex].classList.add('message-highlight');
      setTimeout(() => {
        messageRefs.current[messageIndex]?.classList.remove('message-highlight');
      }, 2000);
    }
  };


  // Delete message handler
  const handleDeleteMessage = async (messageToDelete) => {
    if (!currentConversation || isStreaming) return;

    // Find the message index
    const messageIndex = currentConversation.messages.findIndex(
      msg => msg.id === messageToDelete.id || msg === messageToDelete
    );

    if (messageIndex === -1) return;

    // Remove this message and all after it
    const updatedMessages = currentConversation.messages.slice(0, messageIndex);
    const updatedConversation = {
      ...currentConversation,
      messages: updatedMessages,
      updatedAt: Date.now()
    };

    ConversationStorage.saveConversation(updatedConversation);
    setCurrentConversation(updatedConversation);
    setConversations(ConversationStorage.getAllConversations());
  };

  // Edit message handler
  const handleEditMessage = async (messageToEdit) => {
    if (!currentConversation || isStreaming) return;

    // Find the message index
    const messageIndex = currentConversation.messages.findIndex(
      msg => msg === messageToEdit
    );

    if (messageIndex === -1) return;

    // Get the text content
    const text = typeof messageToEdit.content === 'string'
      ? messageToEdit.content
      : messageToEdit.content[0]?.text || '';

    // Set as input for editing using React state
    setEditingText(text);

    // Remove messages from this point forward
    const updatedMessages = currentConversation.messages.slice(0, messageIndex);
    const updatedConversation = {
      ...currentConversation,
      messages: updatedMessages,
      updatedAt: Date.now()
    };

    ConversationStorage.saveConversation(updatedConversation);
    setCurrentConversation(updatedConversation);
    setConversations(ConversationStorage.getAllConversations());

    // Focus textarea after a short delay to ensure render
    setTimeout(() => {
      const inputElement = document.querySelector('.chat-textarea');
      if (inputElement) {
        inputElement.focus();
        // Scroll to end of text
        inputElement.setSelectionRange(text.length, text.length);
      }
    }, 100);
  };

  // Regenerate response handler
  const handleRegenerateResponse = async () => {
    if (!currentConversation || isStreaming || !claudeService) return;

    // Find the last user message
    const messages = currentConversation.messages;
    let lastUserMessageIndex = -1;

    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessageIndex = i;
        break;
      }
    }

    if (lastUserMessageIndex === -1) return;

    // Remove the last assistant response and regenerate
    const messagesUpToUser = messages.slice(0, lastUserMessageIndex + 1);
    const lastUserMessage = messages[lastUserMessageIndex];

    // Update conversation to remove assistant response
    const updatedConversation = {
      ...currentConversation,
      messages: messagesUpToUser,
      updatedAt: Date.now()
    };

    setCurrentConversation(updatedConversation);
    ConversationStorage.saveConversation(updatedConversation);
    setConversations(ConversationStorage.getAllConversations());

    // Extract text from message content (handle both string and array formats)
    let messageText = '';
    if (typeof lastUserMessage.content === 'string') {
      messageText = lastUserMessage.content;
    } else if (Array.isArray(lastUserMessage.content)) {
      const textBlock = lastUserMessage.content.find(block => block.type === 'text');
      messageText = textBlock ? textBlock.text : '';
    }

    // Resend the last user message (without files, just regenerate)
    if (messageText) {
      await handleSendMessage(messageText, []);
    }
  };

  // Keyboard shortcuts
  useKeyboardShortcuts({
    HELP: () => setHelpMenuOpen(true),
    ESCAPE: () => {
      if (helpMenuOpen) setHelpMenuOpen(false);
      else if (searchBarOpen) setSearchBarOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (advancedOptionsOpen) setAdvancedOptionsOpen(false);
      else if (audioDialogOpen) setAudioDialogOpen(false);
      else if (isStreaming) handleStopStreaming();
    },
    NEW_CHAT: () => handleNewConversation(),
    SEARCH: () => setSearchBarOpen(true),
    TOGGLE_SIDEBAR: () => {
      // Toggle sidebar visibility by finding and clicking the toggle button
      const sidebar = document.querySelector('.sidebar');
      if (sidebar) {
        sidebar.classList.toggle('collapsed');
      }
    },
    FOCUS_INPUT: () => {
      const input = document.querySelector('.chat-input textarea');
      if (input) input.focus();
    },
    OPEN_SETTINGS: () => setSettingsOpen(true),
    TOGGLE_ADVANCED: () => setAdvancedOptionsOpen(!advancedOptionsOpen),
    STOP_STREAMING: () => {
      if (isStreaming) handleStopStreaming();
    }
  }, true);

  if (!currentConversation) {
    return (
      <div className="app-loading">
        <Loader2 size={32} className="spinning" />
      </div>
    );
  }

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onDownloadConversation={handleDownloadConversation}
        onDownloadSummary={handleDownloadSummary}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="main-content">
        <div className="chat-header">
          <button
            className="home-button"
            onClick={handleGoHome}
            title="Ir al Dashboard"
          >
            <Home size={16} />
            <span>Home</span>
          </button>

          <button
            className={`tools-toggle ${toolsViewOpen ? 'active' : ''}`}
            onClick={() => setToolsViewOpen(!toolsViewOpen)}
            title={toolsViewOpen ? 'Back to Chat' : 'Open Tools'}
          >
            <SettingsIcon size={16} />
            <span>{toolsViewOpen ? 'Back to Chat' : 'Herramientas'}</span>
          </button>

          {/* More Options Dropdown */}
          <div className="header-dropdown">
            <button
              className="tools-toggle"
              onClick={() => {
                setMoreMenuOpen(!moreMenuOpen);
              }}
              title="More Options"
            >
              <MoreHorizontal size={16} />
              <span>More</span>
              <ChevronDown size={14} className={`dropdown-icon ${moreMenuOpen ? 'open' : ''}`} />
            </button>
            {moreMenuOpen && (
              <div className="dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setAdvancedOptionsOpen(true);
                    setMoreMenuOpen(false);
                  }}
                >
                  <Sliders size={16} />
                  <span>Advanced Settings</span>
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setAudioDialogOpen(true);
                    setMoreMenuOpen(false);
                  }}
                  disabled={!ttsService}
                >
                  <Volume2 size={16} />
                  <span>Generate Audio</span>
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setSearchBarOpen(true);
                    setMoreMenuOpen(false);
                  }}
                >
                  <Search size={16} />
                  <span>Search (Ctrl+F)</span>
                </button>
              </div>
            )}
          </div>

          <ThemeToggle />
        </div>

        {toolsViewOpen ? (
          <Tools />
        ) : (
          <>
            <div className="messages-container" ref={messagesContainerRef}>
              {currentConversation.messages.length === 0 ? (
                <WelcomeScreen onStartChat={() => {
                  // Just close WelcomeScreen - conversation already exists
                  // User can start typing in the chat input
                  document.querySelector('.chat-input textarea')?.focus();
                }} />
              ) : (
                <>
                  {currentConversation.messages.map((message, index) => {
                    // Find last assistant message
                    const isLastAssistantMessage = message.role === 'assistant' &&
                      index === currentConversation.messages.map(m => m.role).lastIndexOf('assistant');

                    // Use message.id if available, fallback to index for old messages
                    const messageKey = message.id || `msg-legacy-${index}`;

                    return (
                      <div
                        key={messageKey}
                        ref={el => messageRefs.current[index] = el}
                      >
                        <ChatMessage
                          message={message}
                          isStreaming={isStreaming && index === currentConversation.messages.length - 1}
                          onArtifactClick={setCurrentArtifact}
                          onEdit={handleEditMessage}
                          onDelete={handleDeleteMessage}
                          onRegenerate={handleRegenerateResponse}
                          isLastAssistantMessage={isLastAssistantMessage}
                        />
                        {message.toolResults && message.toolResults.map((toolResult, toolIndex) => (
                          <ToolResult
                            key={`tool-${messageKey}-${toolIndex}`}
                            toolUse={toolResult.toolUse}
                            result={toolResult.result}
                          />
                        ))}
                      </div>
                    );
                  })}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Stop streaming button */}
            {isStreaming && (
              <div className="stop-streaming-container">
                <button className="stop-streaming-btn" onClick={handleStopStreaming}>
                  <StopCircle size={20} />
                  <span>Stop Generating</span>
                </button>
              </div>
            )}

            {error && (
              <div className="error-banner">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <ChatInput
              onSendMessage={handleSendMessage}
              onTranscribe={handleTranscribe}
              onStopStreaming={handleStopStreaming}
              disabled={isLoading || !claudeService}
              isStreaming={isStreaming}
              editingText={editingText}
              onClearEditingText={() => setEditingText('')}
            />
          </>
        )}
      </div>

      {currentArtifact && (
        <ArtifactsPanel
          artifact={currentArtifact}
          onClose={() => setCurrentArtifact(null)}
        />
      )}

      <Settings
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaveKeys={handleSaveKeys}
      />


      {advancedOptionsOpen && (
        <AdvancedOptionsMenu
          options={advancedOptions}
          onOptionsChange={setAdvancedOptions}
          onClose={() => setAdvancedOptionsOpen(false)}
          hasOpenAIKey={!!dallEService}
          onOpenSettings={() => {
            setAdvancedOptionsOpen(false);
            setSettingsOpen(true);
          }}
        />
      )}

      <AudioGenerationDialog
        isOpen={audioDialogOpen}
        onClose={() => setAudioDialogOpen(false)}
        onGenerate={handleGenerateAudio}
      />

      <SearchBar
        isOpen={searchBarOpen}
        onClose={() => setSearchBarOpen(false)}
        messages={currentConversation?.messages || []}
        onResultClick={handleSearchResultClick}
      />

      <HelpMenu
        isOpen={helpMenuOpen}
        onClose={() => setHelpMenuOpen(false)}
      />
    </div>
  );
}

export default App;
