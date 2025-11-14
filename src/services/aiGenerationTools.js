/**
 * AI Generation Tools for DALL-E and TTS
 * These tools can be used by Claude to generate images and audio
 */

import { logger } from './logger';

export const AI_GENERATION_TOOLS = [
  {
    name: 'generate_image',
    description: 'Generate an image using DALL-E 3 based on a text description. Use this when the user asks for an image to be created, drawn, or visualized. IMPORTANT: Only send a concise image description (max 4000 characters), not the entire conversation context.',
    input_schema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'A detailed but concise description of the image to generate (max 4000 characters). Be specific about style, composition, colors, and mood. Do NOT include conversation history or context.'
        },
        size: {
          type: 'string',
          enum: ['1024x1024', '1792x1024', '1024x1792'],
          description: 'The size of the image. Default is 1024x1024 (square). Use 1792x1024 for landscape or 1024x1792 for portrait.'
        },
        quality: {
          type: 'string',
          enum: ['standard', 'hd'],
          description: 'The quality of the image. "hd" creates images with finer details. Default is "standard".'
        }
      },
      required: ['prompt']
    }
  },
  {
    name: 'generate_speech',
    description: 'Convert text to speech using OpenAI TTS. Use this when the user wants to hear text spoken aloud or create an audio version of text. IMPORTANT: Only send the specific text to convert (max 4096 characters), not the entire conversation.',
    input_schema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'The text to convert to speech (max 4096 characters). Be concise and only include the text that should be spoken.'
        },
        voice: {
          type: 'string',
          enum: ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
          description: 'The voice to use. alloy (neutral), echo (male), fable (expressive), onyx (deep male), nova (female), shimmer (soft female). Default is "alloy".'
        },
        speed: {
          type: 'number',
          description: 'The speed of the speech (0.25 to 4.0). Default is 1.0.'
        }
      },
      required: ['text']
    }
  },
  {
    name: 'web_search',
    description: 'Search the web for current information using DuckDuckGo. Use this when you need up-to-date information or facts that might have changed since your knowledge cutoff. Can optionally perform deep research by fetching and analyzing the content of the top result pages.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query'
        },
        max_results: {
          type: 'number',
          description: 'Maximum number of results to return (default: 5)'
        },
        deep_search: {
          type: 'boolean',
          description: 'If true, fetches and analyzes the full content of the top 3 results for deeper research. Use this when you need detailed information. Default: false.'
        }
      },
      required: ['query']
    }
  }
];

export class AIGenerationExecutor {
  constructor(dallEService, ttsService, webSearchService) {
    this.dallEService = dallEService;
    this.ttsService = ttsService;
    this.webSearchService = webSearchService;
  }

  async executeTool(toolName, toolInput) {
    switch (toolName) {
      case 'generate_image':
        return await this.generateImage(toolInput);
      case 'generate_speech':
        return await this.generateSpeech(toolInput);
      case 'web_search':
        return await this.webSearch(toolInput);
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  async generateImage(input) {
    let { prompt, size = '1024x1024', quality = 'standard' } = input;

    logger.info('AI_GEN', 'Image generation requested', { prompt: prompt?.substring(0, 100), size, quality });

    if (!this.dallEService) {
      logger.error('AI_GEN', 'DALL-E service not initialized');
      return {
        success: false,
        error: 'DALL-E service not initialized. Please add your OpenAI API key in settings.'
      };
    }

    // DALL-E has a 4000 character limit for prompts
    // Truncate if too long and clean up
    const MAX_PROMPT_LENGTH = 4000;

    // Clean and truncate prompt
    prompt = String(prompt).trim();

    if (prompt.length > MAX_PROMPT_LENGTH) {
      console.warn(`⚠️ Prompt too long (${prompt.length} chars), truncating to ${MAX_PROMPT_LENGTH}`);
      prompt = prompt.substring(0, MAX_PROMPT_LENGTH);
    }

    try {
      console.log('🎨 Generating image with DALL-E...');
      console.log('📝 Prompt length:', prompt.length, 'characters');
      console.log('📏 Size:', size, '| Quality:', quality);

      // Request base64 format directly to avoid CORS issues
      const result = await this.dallEService.generateImage(prompt, {
        size,
        quality,
        response_format: 'b64_json'
      });

      console.log('✅ Image generated successfully!');
      console.log('📊 Base64 length:', result.b64_json?.length || 0, 'chars');
      console.log('✏️ Revised prompt:', result.revised_prompt?.substring(0, 100) + '...');

      return {
        success: true,
        base64: result.b64_json,
        revised_prompt: result.revised_prompt,
        size: size,
        quality: quality,
        artifact: {
          type: 'image',
          title: prompt.substring(0, 50) + (prompt.length > 50 ? '...' : ''),
          content: result.b64_json,
          metadata: {
            prompt: prompt.substring(0, 500), // Limit stored prompt too
            revised_prompt: result.revised_prompt,
            size: size,
            quality: quality
          }
        }
      };
    } catch (error) {
      console.error('❌ Image generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate image'
      };
    }
  }

  async generateSpeech(input) {
    let { text, voice = 'alloy', speed = 1.0 } = input;

    if (!this.ttsService) {
      return {
        success: false,
        error: 'TTS service not initialized. Please add your OpenAI API key in settings.'
      };
    }

    // OpenAI TTS has a 4096 character limit
    const MAX_TEXT_LENGTH = 4096;

    text = String(text).trim();

    if (text.length > MAX_TEXT_LENGTH) {
      console.warn(`⚠️ Text too long (${text.length} chars), truncating to ${MAX_TEXT_LENGTH}`);
      text = text.substring(0, MAX_TEXT_LENGTH);
    }

    try {
      console.log('🔊 Generating speech with TTS...');
      console.log('📝 Text length:', text.length, 'characters');
      console.log('🎙️ Voice:', voice, '| Speed:', speed);

      const audioBlob = await this.ttsService.generateSpeech(text, { voice, speed });

      // Convert blob to base64
      const reader = new FileReader();

      return new Promise((resolve) => {
        reader.onloadend = () => {
          const base64 = reader.result.split(',')[1];
          console.log('✅ Audio generated successfully!');
          console.log('📊 Base64 length:', base64?.length || 0, 'chars');

          resolve({
            success: true,
            base64: base64,
            voice: voice,
            speed: speed,
            text_length: text.length,
            artifact: {
              type: 'audio',
              title: 'Generated Speech: ' + text.substring(0, 40) + (text.length > 40 ? '...' : ''),
              content: base64,
              metadata: {
                text: text.substring(0, 500), // Limit stored text
                voice: voice,
                speed: speed,
                format: 'mp3'
              }
            }
          });
        };
        reader.readAsDataURL(audioBlob);
      });
    } catch (error) {
      console.error('❌ Audio generation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate speech'
      };
    }
  }

  async webSearch(input) {
    const { query, max_results = 5, deep_search = false } = input;

    logger.info('WEB_SEARCH', 'Web search requested', { query, max_results, deep_search });

    if (!this.webSearchService) {
      logger.error('WEB_SEARCH', 'Web search service not available');
      return {
        success: false,
        error: 'Web search service not available.'
      };
    }

    try {
      logger.debug('WEB_SEARCH', 'Calling webSearchService.search()');
      const results = await this.webSearchService.search(query, { maxResults: max_results });

      logger.info('WEB_SEARCH', 'Search completed successfully', { count: results.length });

      // Basic search response
      const response = {
        success: true,
        query: query,
        results: results,
        count: results.length,
        summary: results.map((r, i) =>
          `${i + 1}. **${r.title}**\n   ${r.snippet}\n   URL: ${r.url}`
        ).join('\n\n')
      };

      // Deep search: fetch and analyze content from top results
      if (deep_search && results.length > 0) {
        logger.info('WEB_SEARCH', 'Performing deep search on top results');

        const deepResults = [];
        const urlsToFetch = results.slice(0, 3); // Top 3 results

        for (const result of urlsToFetch) {
          try {
            logger.debug('WEB_SEARCH', `Fetching content from ${result.url}`);
            const content = await this.webSearchService.fetchURL(result.url);

            deepResults.push({
              url: result.url,
              title: result.title,
              snippet: result.snippet,
              content: content,
              contentLength: content.length
            });

            logger.info('WEB_SEARCH', `Successfully fetched ${content.length} chars from ${result.url}`);
          } catch (error) {
            logger.warn('WEB_SEARCH', `Failed to fetch ${result.url}`, { error: error.message });
            deepResults.push({
              url: result.url,
              title: result.title,
              snippet: result.snippet,
              content: null,
              error: error.message
            });
          }
        }

        response.deep_results = deepResults;
        response.deep_search_performed = true;

        // Create detailed summary with content
        response.detailed_summary = deepResults.map((r, i) => {
          let summary = `\n## ${i + 1}. ${r.title}\n**URL:** ${r.url}\n**Snippet:** ${r.snippet}\n\n`;

          if (r.content) {
            summary += `**Content Preview (${r.contentLength} characters):**\n${r.content.substring(0, 2000)}${r.contentLength > 2000 ? '\n\n[Content truncated for brevity...]' : ''}`;
          } else {
            summary += `**Note:** Could not fetch full content. ${r.error || 'Page may be inaccessible.'}`;
          }

          return summary;
        }).join('\n\n---\n');

        logger.info('WEB_SEARCH', 'Deep search completed', {
          fetchedPages: deepResults.filter(r => r.content).length,
          totalPages: deepResults.length
        });
      }

      return response;
    } catch (error) {
      logger.error('WEB_SEARCH', 'Web search failed', error);
      return {
        success: false,
        error: error.message || 'Web search failed'
      };
    }
  }
}
