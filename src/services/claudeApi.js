import Anthropic from '@anthropic-ai/sdk';

export class ClaudeService {
  constructor(apiKey, model = 'claude-sonnet-4-20250514', temperature = 1.0, topP = 1.0) {
    this.client = new Anthropic({
      apiKey: apiKey,
      dangerouslyAllowBrowser: true // Note: For production, use a backend proxy
    });
    this.model = model;
    this.temperature = temperature;
    this.topP = topP;
  }

  setModel(model) {
    this.model = model;
  }

  setTemperature(temperature) {
    this.temperature = temperature;
  }

  setTopP(topP) {
    this.topP = topP;
  }

  async *streamMessage(messages, systemPrompt = null, tools = null, signal = null, thinking = null) {
    try {
      const params = {
        model: this.model,
        max_tokens: 32000,
        messages: messages,
        temperature: this.temperature,
        top_p: this.topP,
      };

      if (systemPrompt) {
        params.system = systemPrompt;
      }

      if (tools && tools.length > 0) {
        params.tools = tools;
      }

      // Enable extended thinking if requested
      if (thinking) {
        params.thinking = thinking;
      }

      const stream = await this.client.messages.stream(params);

      for await (const chunk of stream) {
        // Check if aborted
        if (signal && signal.aborted) {
          throw new DOMException('Stream aborted by user', 'AbortError');
        }
        if (chunk.type === 'content_block_delta') {
          if (chunk.delta.type === 'text_delta') {
            yield { type: 'text', content: chunk.delta.text };
          } else if (chunk.delta.type === 'input_json_delta') {
            yield { type: 'tool_input', content: chunk.delta.partial_json };
          }
        } else if (chunk.type === 'content_block_start') {
          if (chunk.content_block.type === 'tool_use') {
            yield {
              type: 'tool_use_start',
              id: chunk.content_block.id,
              name: chunk.content_block.name
            };
          } else if (chunk.content_block.type === 'thinking') {
            // Thinking block started - can be displayed to user
            yield {
              type: 'thinking_start',
              content: ''
            };
          }
        }
      }

      // Get final message to check for tool use
      const finalMessage = await stream.finalMessage();
      yield { type: 'final_message', message: finalMessage };
    } catch (error) {
      console.error('Claude API Error:', error);
      throw error;
    }
  }

  async sendMessage(messages, systemPrompt = null) {
    try {
      const params = {
        model: this.model,
        max_tokens: 32000,
        messages: messages,
        temperature: this.temperature,
        top_p: this.topP,
      };

      if (systemPrompt) {
        params.system = systemPrompt;
      }

      const response = await this.client.messages.create(params);
      return response.content[0].text;
    } catch (error) {
      console.error('Claude API Error:', error);
      throw error;
    }
  }

  // Convert file to base64 for Claude API
  async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Get proper MIME type based on file extension
  getMimeType(file) {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      // Text formats
      'txt': 'text/plain',
      'csv': 'text/csv',
      'html': 'text/html',
      'htm': 'text/html',
      'xml': 'text/xml',
      'json': 'application/json',
      'md': 'text/markdown',

      // Microsoft Office
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'xls': 'application/vnd.ms-excel',
      'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'ppt': 'application/vnd.ms-powerpoint',
      'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',

      // OpenDocument
      'odt': 'application/vnd.oasis.opendocument.text',
      'ods': 'application/vnd.oasis.opendocument.spreadsheet',
      'odp': 'application/vnd.oasis.opendocument.presentation',

      // Other
      'pdf': 'application/pdf',
      'rtf': 'application/rtf',
    };

    return file.type || mimeTypes[ext] || 'application/octet-stream';
  }

  // Read text file content
  async fileToText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  // Check if file is a text-based format
  isTextBasedFile(file) {
    const ext = file.name.split('.').pop()?.toLowerCase();
    const textExtensions = ['txt', 'csv', 'json', 'md', 'xml', 'html', 'htm', 'rtf'];
    return textExtensions.includes(ext);
  }

  // Prepare message with file attachments
  async prepareMessageWithFiles(text, files) {
    const content = [];
    let textContent = text || '';

    // Process files
    for (const file of files) {
      const mediaType = this.getMimeType(file);

      if (file.type.startsWith('image/')) {
        // Images: send as image attachments
        const base64 = await this.fileToBase64(file);
        content.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: mediaType,
            data: base64,
          },
        });
      } else if (mediaType === 'application/pdf') {
        // PDFs: send as document attachments (only format Claude supports as document)
        const base64 = await this.fileToBase64(file);
        content.push({
          type: 'document',
          source: {
            type: 'base64',
            media_type: mediaType,
            data: base64,
          },
        });
      } else if (this.isTextBasedFile(file)) {
        // Text-based files: read and include in text content
        const fileContent = await this.fileToText(file);
        textContent += `\n\n<file name="${file.name}">\n${fileContent}\n</file>`;
      } else {
        // Other document formats (DOC, DOCX, XLS, XLSX, etc.) are not supported by Claude API
        console.warn(`File type not supported: ${file.name} (${mediaType}). Only images, PDFs, and text files are supported.`);
        textContent += `\n\n[Note: File "${file.name}" could not be processed - unsupported format. Please convert to PDF or a text format.]`;
      }
    }

    // Add combined text content
    if (textContent) {
      content.push({
        type: 'text',
        text: textContent,
      });
    }

    return content;
  }
}

// OpenAI Whisper for voice transcription
export class WhisperService {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async transcribeAudio(audioBlob) {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');
      formData.append('model', 'whisper-1');

      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Transcription failed');
      }

      const data = await response.json();
      return data.text;
    } catch (error) {
      console.error('Whisper API Error:', error);
      throw error;
    }
  }
}

// OpenAI DALL-E for image generation
export class DallEService {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async generateImage(prompt, options = {}) {
    try {
      const {
        model = 'dall-e-3',
        size = '1024x1024',
        quality = 'standard',
        n = 1,
        response_format = 'b64_json' // Default to base64 to avoid CORS
      } = options;

      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt,
          n,
          size,
          quality,
          response_format
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Image generation failed');
      }

      const data = await response.json();
      return data.data[0]; // Returns { url, revised_prompt } or { b64_json, revised_prompt }
    } catch (error) {
      console.error('DALL-E API Error:', error);
      throw error;
    }
  }

  async editImage(imageFile, maskFile, prompt, options = {}) {
    try {
      const { size = '1024x1024', n = 1 } = options;

      const formData = new FormData();
      formData.append('image', imageFile);
      if (maskFile) formData.append('mask', maskFile);
      formData.append('prompt', prompt);
      formData.append('n', n.toString());
      formData.append('size', size);

      const response = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Image edit failed');
      }

      const data = await response.json();
      return data.data[0];
    } catch (error) {
      console.error('DALL-E Edit Error:', error);
      throw error;
    }
  }

  async createVariation(imageFile, options = {}) {
    try {
      const { size = '1024x1024', n = 1 } = options;

      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('n', n.toString());
      formData.append('size', size);

      const response = await fetch('https://api.openai.com/v1/images/variations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Image variation failed');
      }

      const data = await response.json();
      return data.data[0];
    } catch (error) {
      console.error('DALL-E Variation Error:', error);
      throw error;
    }
  }
}

// OpenAI TTS for text-to-speech
export class TTSService {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async generateSpeech(text, options = {}) {
    try {
      const {
        model = 'tts-1',
        voice = 'alloy',
        speed = 1.0
      } = options;

      const response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          input: text,
          voice,
          speed
        }),
      });

      if (!response.ok) {
        throw new Error('TTS generation failed');
      }

      const audioBlob = await response.blob();
      return audioBlob;
    } catch (error) {
      console.error('TTS API Error:', error);
      throw error;
    }
  }
}

// OpenAI GPT for text generation (as alternative)
export class GPTService {
  constructor(apiKey, model = 'gpt-4-turbo-preview') {
    this.apiKey = apiKey;
    this.model = model;
  }

  setModel(model) {
    this.model = model;
  }

  async *streamMessage(messages, systemPrompt = null) {
    try {
      const apiMessages = systemPrompt
        ? [{ role: 'system', content: systemPrompt }, ...messages]
        : messages;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages: apiMessages,
          stream: true,
          max_tokens: 4096
        }),
      });

      if (!response.ok) {
        throw new Error('GPT API request failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices[0]?.delta?.content;
              if (content) {
                yield { type: 'text', content };
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      yield { type: 'done' };
    } catch (error) {
      console.error('GPT API Error:', error);
      throw error;
    }
  }
}
