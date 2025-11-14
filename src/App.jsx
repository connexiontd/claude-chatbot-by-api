import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import Settings from './components/Settings';
import ArtifactsPanel from './components/ArtifactsPanel';
import ToolResult from './components/ToolResult';
import RestartDialog from './components/RestartDialog';
import SudoPasswordDialog from './components/SudoPasswordDialog';
import ThemeToggle from './components/ThemeToggle';
import AdvancedOptionsMenu from './components/AdvancedOptionsMenu';
import AudioGenerationDialog from './components/AudioGenerationDialog';
import SearchBar from './components/SearchBar';
import HelpMenu from './components/HelpMenu';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { ClaudeService, WhisperService, DallEService, TTSService, GPTService } from './services/claudeApi';
import { WebSearchService } from './services/webSearch';
import { Base64Utils } from './services/base64Utils';
import { ConversationStorage } from './services/conversationStorage';
import { TOOLS, ToolExecutor } from './services/tools';
import { SELF_IMPROVEMENT_TOOLS, SelfImprovementExecutor, SELF_IMPROVEMENT_SYSTEM_PROMPT } from './services/selfImprovementTools';
import { AI_GENERATION_TOOLS, AIGenerationExecutor } from './services/aiGenerationTools';
import { parseArtifacts, removeArtifactTags, ARTIFACT_SYSTEM_PROMPT } from './services/artifactParser';
import { AlertCircle, Loader2, Wrench, Sparkles, Sliders, Volume2, StopCircle, Search } from 'lucide-react';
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
  const [toolExecutor] = useState(new ToolExecutor());
  const [selfImprovementExecutor] = useState(new SelfImprovementExecutor());
  const [aiGenerationExecutor, setAIGenerationExecutor] = useState(null);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [error, setError] = useState(null);
  const [currentArtifact, setCurrentArtifact] = useState(null);
  const [toolsEnabled, setToolsEnabled] = useState(false);
  const [selfImprovementMode, setSelfImprovementMode] = useState(false);
  const [restartDialogOpen, setRestartDialogOpen] = useState(false);
  const [sudoDialogOpen, setSudoDialogOpen] = useState(false);
  const [sudoCommand, setSudoCommand] = useState('');
  const [sudoPendingAction, setSudoPendingAction] = useState(null);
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
    const savedToolsEnabled = localStorage.getItem('tools_enabled') === 'true';
    const savedSelfImprovementMode = localStorage.getItem('self_improvement_mode') === 'true';
    const savedAdvancedOptions = localStorage.getItem('advanced_options');

    setSystemPrompt(savedSystemPrompt);
    setToolsEnabled(savedToolsEnabled);
    setSelfImprovementMode(savedSelfImprovementMode);

    if (savedAdvancedOptions) {
      setAdvancedOptions(JSON.parse(savedAdvancedOptions));
    }

    if (claudeKey) {
      setClaudeService(new ClaudeService(claudeKey, savedModel));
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

    // Create or load first conversation
    if (savedConversations.length > 0) {
      setCurrentConversationId(savedConversations[0].id);
      setCurrentConversation(savedConversations[0]);
    } else {
      handleNewConversation();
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
      // Use requestAnimationFrame for smoother scroll during streaming
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [currentConversation?.messages, isStreaming]);

  // Keyboard shortcut for search (Ctrl+F)
  useEffect(() => {
    const handleKeyDown = (e) => {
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

  const handleSelectConversation = (conversationId) => {
    const conv = ConversationStorage.getConversation(conversationId);
    setCurrentConversationId(conversationId);
    setCurrentConversation(conv);
    setError(null);
    setCurrentArtifact(null);
  };

  const handleDeleteConversation = (conversationId) => {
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

  const handleSaveKeys = (claudeKey, openaiKey, systemPromptText, model, sudoPassword) => {
    if (claudeKey) {
      const selectedModel = model || 'claude-sonnet-4-20250514';
      setClaudeService(new ClaudeService(claudeKey, selectedModel));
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

    // Set sudo password in toolExecutor (stored in memory only)
    if (sudoPassword) {
      toolExecutor.setSudoPassword(sudoPassword);
    } else {
      toolExecutor.clearSudoPassword();
    }
  };

  const updateConversationTitle = (firstUserMessage) => {
    if (currentConversation.messages.length === 1) {
      const title = firstUserMessage.length > 50
        ? firstUserMessage.substring(0, 50) + '...'
        : firstUserMessage;
      ConversationStorage.updateConversationTitle(currentConversationId, title);

      const updated = ConversationStorage.getAllConversations();
      setConversations(updated);
      const current = updated.find((c) => c.id === currentConversationId);
      setCurrentConversation(current);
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
      if (selfImprovementMode) {
        fullSystemPrompt += '\n\n' + SELF_IMPROVEMENT_SYSTEM_PROMPT;
      }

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

      // Select tools based on mode and advanced options
      let selectedTools = [];
      if (selfImprovementMode) {
        selectedTools = [...SELF_IMPROVEMENT_TOOLS];
      } else if (toolsEnabled) {
        selectedTools = [...TOOLS];
      }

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

        // Stream response with tools if enabled
        const stream = claudeService.streamMessage(
          cleanedMessages,
          fullSystemPrompt,
          selectedTools,
          signal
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
            setCurrentArtifact(artifacts[0]);
            assistantMessage.content = removeArtifactTags(assistantMessage.content);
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

                // Determine which executor to use
                const isAIGenerationTool = ['generate_image', 'generate_speech', 'web_search'].includes(toolUse.name);

                if (isAIGenerationTool && aiGenerationExecutor) {
                  // Use AI Generation Executor
                  result = await aiGenerationExecutor.executeTool(toolUse.name, toolUse.input);

                  // Auto-create artifact if one was generated
                  if (result.success && result.artifact) {
                    setCurrentArtifact(result.artifact);
                  }
                } else {
                  // Use regular or self-improvement executor
                  const executor = selfImprovementMode ? selfImprovementExecutor : toolExecutor;
                  result = await executor.executeTool(toolUse.name, toolUse.input);

                  // Check if restart is required
                  if (result.requiresRestart && selfImprovementMode) {
                    setRestartDialogOpen(true);
                  }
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

  const toggleTools = () => {
    const newValue = !toolsEnabled;
    setToolsEnabled(newValue);
    localStorage.setItem('tools_enabled', newValue.toString());

    // Can't have both modes enabled
    if (newValue && selfImprovementMode) {
      setSelfImprovementMode(false);
      localStorage.setItem('self_improvement_mode', 'false');
    }
  };

  const toggleSelfImprovementMode = () => {
    const newValue = !selfImprovementMode;
    setSelfImprovementMode(newValue);
    localStorage.setItem('self_improvement_mode', newValue.toString());

    // Can't have both modes enabled
    if (newValue && toolsEnabled) {
      setToolsEnabled(false);
      localStorage.setItem('tools_enabled', 'false');
    }
  };

  const handleRestartConfirm = () => {
    selfImprovementExecutor.clearPendingRestarts();
    setRestartDialogOpen(false);
  };

  const handleRestartCancel = () => {
    setRestartDialogOpen(false);
  };

  const handleSudoConfirm = async (password, rememberSession) => {
    if (rememberSession) {
      toolExecutor.setSudoPassword(password);
    }

    setSudoDialogOpen(false);

    // Re-execute the pending action with sudo
    if (sudoPendingAction) {
      try {
        const result = await toolExecutor.executeBashCommand(
          { command: sudoCommand, reason: 'Re-executing with sudo' },
          true // useSudo = true
        );
        sudoPendingAction(result);
      } catch (error) {
        console.error('Error executing sudo command:', error);
      } finally {
        setSudoPendingAction(null);
        setSudoCommand('');
      }
    }
  };

  const handleSudoCancel = () => {
    setSudoDialogOpen(false);
    setSudoPendingAction(null);
    setSudoCommand('');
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

    // Set as input for editing
    const inputElement = document.querySelector('.chat-input textarea');
    if (inputElement) {
      inputElement.value = text;
      inputElement.focus();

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
    }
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

    // Resend the last user message
    await handleSendMessage(lastUserMessage.content, true);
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
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="main-content">
        <div className="chat-header">
          <button
            className={`tools-toggle ${toolsEnabled ? 'active' : ''}`}
            onClick={toggleTools}
            title={toolsEnabled ? 'Disable PC Tools' : 'Enable PC Tools'}
          >
            <Wrench size={16} />
            <span>PC Tools: {toolsEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button
            className={`tools-toggle self-improvement ${selfImprovementMode ? 'active' : ''}`}
            onClick={toggleSelfImprovementMode}
            title={selfImprovementMode ? 'Disable Self-Improvement Mode' : 'Enable Self-Improvement Mode'}
          >
            <Sparkles size={16} />
            <span>Self-Improve: {selfImprovementMode ? 'ON' : 'OFF'}</span>
          </button>
          <button
            className="tools-toggle advanced-options-btn"
            onClick={() => setAdvancedOptionsOpen(true)}
            title="Advanced Options"
          >
            <Sliders size={16} />
            <span>Advanced</span>
          </button>
          <button
            className="tools-toggle"
            onClick={() => setAudioDialogOpen(true)}
            title="Generate Audio (Text-to-Speech)"
            disabled={!ttsService}
          >
            <Volume2 size={16} />
            <span>Generate Audio</span>
          </button>
          <button
            className="tools-toggle"
            onClick={() => setSearchBarOpen(true)}
            title="Search in conversation (Ctrl+F)"
          >
            <Search size={16} />
            <span>Search</span>
          </button>
          <ThemeToggle />
        </div>

        <div className="messages-container" ref={messagesContainerRef}>
          {currentConversation.messages.length === 0 ? (
            <div className="empty-state">
              <h2>Welcome to Claude Chat Pro</h2>
              <p>Start a conversation with Claude. Enable PC Tools for system operations.</p>
              {!claudeService && (
                <button className="setup-btn" onClick={() => setSettingsOpen(true)}>
                  <AlertCircle size={16} />
                  Configure API Keys
                </button>
              )}
            </div>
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
          disabled={isLoading || !claudeService}
        />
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

      <RestartDialog
        isOpen={restartDialogOpen}
        pendingChanges={selfImprovementExecutor.getPendingRestarts()}
        onConfirm={handleRestartConfirm}
        onCancel={handleRestartCancel}
      />

      <SudoPasswordDialog
        isOpen={sudoDialogOpen}
        command={sudoCommand}
        onConfirm={handleSudoConfirm}
        onCancel={handleSudoCancel}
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
