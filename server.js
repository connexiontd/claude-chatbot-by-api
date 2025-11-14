// Simple Express server to handle command execution
// This runs on localhost:3001 and executes commands safely
import express from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, appendFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import path from 'path';
import { fileURLToPath } from 'url';
import { search as ddgSearch } from 'duck-duck-scrape';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execAsync = promisify(exec);
const app = express();
const PORT = 3001;

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!existsSync(logsDir)) {
  await mkdir(logsDir, { recursive: true });
}

// Simple cache for web search results (5 minutes TTL)
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Rate limiting for web search (prevent DDG blocking)
let lastSearchTime = 0;
const MIN_SEARCH_INTERVAL = 2000; // 2 seconds between requests

app.use(cors());
app.use(express.json());

// Execute bash commands
app.post('/api/execute', async (req, res) => {
  const { command, reason, sudo_password } = req.body;

  if (!command) {
    return res.status(400).json({ error: 'Command is required' });
  }

  console.log(`[${new Date().toISOString()}] Executing: ${command}`);
  console.log(`Reason: ${reason}`);
  if (sudo_password) {
    console.log('🔐 Using sudo privileges');
  }

  try {
    let execCommand = command;

    // If sudo password is provided, wrap command with sudo
    if (sudo_password) {
      // Escape single quotes in password for shell safety
      const escapedPassword = sudo_password.replace(/'/g, "'\\''");
      // Use -S flag to read password from stdin, -p '' to suppress prompt
      execCommand = `echo '${escapedPassword}' | sudo -S -p '' bash -c '${command.replace(/'/g, "'\\''")}'`;
    }

    const { stdout, stderr } = await execAsync(execCommand, {
      timeout: 30000, // 30 second timeout
      maxBuffer: 1024 * 1024 * 10, // 10MB buffer
      shell: '/bin/bash'
    });

    // Clean up password from memory
    if (sudo_password) {
      req.body.sudo_password = null;
    }

    res.json({
      success: true,
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      command,
      usedSudo: !!sudo_password
    });
  } catch (error) {
    console.error('Command execution error:', error);

    // Clean up password from memory
    if (sudo_password) {
      req.body.sudo_password = null;
    }

    res.json({
      success: false,
      error: error.message,
      stdout: error.stdout || '',
      stderr: error.stderr || '',
      command
    });
  }
});

// Write file
app.post('/api/write-file', async (req, res) => {
  const { file_path, content } = req.body;

  if (!file_path || content === undefined) {
    return res.status(400).json({ error: 'file_path and content are required' });
  }

  console.log(`[${new Date().toISOString()}] Writing file: ${file_path}`);

  try {
    await writeFile(file_path, content, 'utf-8');
    res.json({
      success: true,
      message: `File written successfully: ${file_path}`,
      bytes: Buffer.byteLength(content, 'utf-8')
    });
  } catch (error) {
    console.error('File write error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Claude Code execution for self-improvement
app.post('/api/claude-code', async (req, res) => {
  const { request, requires_restart, justification } = req.body;

  if (!request) {
    return res.status(400).json({ error: 'Request is required' });
  }

  console.log('\n' + '='.repeat(80));
  console.log('🤖 SELF-IMPROVEMENT REQUEST');
  console.log('='.repeat(80));
  console.log(`Request: ${request}`);
  console.log(`Justification: ${justification}`);
  console.log(`Requires Restart: ${requires_restart}`);
  console.log('='.repeat(80) + '\n');

  try {
    // Execute claude command with the request
    // Note: This assumes claude-code CLI is available in PATH
    const command = `echo "${request.replace(/"/g, '\\"')}" | claude`;

    const { stdout, stderr } = await execAsync(command, {
      timeout: 300000, // 5 minutes for code changes
      maxBuffer: 1024 * 1024 * 50, // 50MB buffer
      cwd: process.cwd()
    });

    console.log('✅ Claude Code execution completed\n');

    res.json({
      success: true,
      output: stdout.trim(),
      stderr: stderr.trim(),
      requires_restart,
      request,
      justification
    });
  } catch (error) {
    console.error('❌ Claude Code execution error:', error);
    res.json({
      success: false,
      error: error.message,
      stdout: error.stdout || '',
      stderr: error.stderr || '',
      request
    });
  }
});

// Review code
app.post('/api/review-code', async (req, res) => {
  const { file_path, question } = req.body;

  if (!file_path || !question) {
    return res.status(400).json({ error: 'file_path and question are required' });
  }

  console.log(`[${new Date().toISOString()}] Reviewing code: ${file_path}`);
  console.log(`Question: ${question}`);

  try {
    const command = `cat "${file_path}"`;
    const { stdout } = await execAsync(command, {
      timeout: 10000,
      maxBuffer: 1024 * 1024 * 10
    });

    res.json({
      success: true,
      file_path,
      content: stdout,
      question,
      message: `File content retrieved. Lines: ${stdout.split('\n').length}`
    });
  } catch (error) {
    console.error('Code review error:', error);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// List project structure
app.post('/api/project-structure', async (req, res) => {
  const { path = '.' } = req.body;

  console.log(`[${new Date().toISOString()}] Listing structure: ${path}`);

  try {
    const command = `find "${path}" -maxdepth 3 -not -path "*/node_modules/*" -not -path "*/.git/*" | head -100`;
    const { stdout } = await execAsync(command, {
      timeout: 10000
    });

    res.json({
      success: true,
      structure: stdout.trim(),
      path
    });
  } catch (error) {
    console.error('Structure listing error:', error);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Restart application
app.post('/api/restart', async (req, res) => {
  console.log('\n' + '🔄 '.repeat(40));
  console.log('APPLICATION RESTART REQUESTED');
  console.log('🔄 '.repeat(40) + '\n');

  res.json({
    success: true,
    message: 'Restart initiated. Application will restart in 3 seconds...'
  });

  // Give time for response to be sent
  setTimeout(() => {
    console.log('Restarting application...');
    process.exit(0); // Will be restarted by npm or process manager
  }, 3000);
});

// Web Search using DuckDuckGo HTML
app.post('/api/web-search', async (req, res) => {
  const { query, maxResults = 10 } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  console.log(`[${new Date().toISOString()}] 🔍 Web search: ${query}`);

  try {
    // Check cache first
    const cacheKey = `${query}_${maxResults}`;
    const cachedResult = searchCache.get(cacheKey);

    if (cachedResult && Date.now() - cachedResult.timestamp < CACHE_TTL) {
      console.log(`📦 Returning cached results (${cachedResult.data.results.length} results)`);
      return res.json(cachedResult.data);
    }

    // Rate limiting - wait if needed
    const now = Date.now();
    const timeSinceLastSearch = now - lastSearchTime;
    if (timeSinceLastSearch < MIN_SEARCH_INTERVAL) {
      const waitTime = MIN_SEARCH_INTERVAL - timeSinceLastSearch;
      console.log(`⏱️ Rate limiting: waiting ${waitTime}ms`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    lastSearchTime = Date.now();

    // Try duck-duck-scrape library first
    let searchResults;
    try {
      searchResults = await ddgSearch(query, {
        safeSearch: 0, // 0 = off, 1 = moderate, 2 = strict
      });
      console.log(`📊 DDG results count: ${searchResults.results?.length || 0}`);
    } catch (ddgError) {
      console.log(`⚠️ DuckDuckGo failed: ${ddgError.message}`);
      console.log(`🔄 Falling back to Google HTML scraping...`);

      // Fallback to Google HTML scraping
      try {
        const googleResponse = await axios.get('https://www.google.com/search', {
          params: {
            q: query,
            num: maxResults
          },
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          timeout: 15000
        });

        const $ = cheerio.load(googleResponse.data);
        const googleResults = [];

        // Google search result selectors
        $('div.g, div[data-sokoban-container]').each((i, element) => {
          if (googleResults.length >= maxResults) return false;

          const $element = $(element);
          const $link = $element.find('a[href]').first();
          const url = $link.attr('href');
          const title = $element.find('h3').first().text().trim();
          const snippet = $element.find('div[data-sncf], div.VwiC3b, span.aCOpRe').first().text().trim();

          if (url && title && url.startsWith('http')) {
            googleResults.push({ url, title, description: snippet });
          }
        });

        console.log(`📊 Google fallback results: ${googleResults.length}`);
        searchResults = { results: googleResults };
      } catch (googleError) {
        console.error(`❌ Google fallback also failed: ${googleError.message}`);
        throw new Error('Both DuckDuckGo and Google search failed. Please try again in a few minutes.');
      }
    }

    // Transform results to our format
    const results = [];

    if (searchResults.results && Array.isArray(searchResults.results)) {
      for (const result of searchResults.results) {
        if (results.length >= maxResults) break;

        if (result.url && result.title) {
          results.push({
            title: result.title,
            url: result.url,
            snippet: result.description || ''
          });
        }
      }
    }

    console.log(`✅ Found ${results.length} results`);

    const responseData = {
      success: true,
      query,
      results: results,
      count: results.length
    };

    // Cache the results
    searchCache.set(cacheKey, {
      timestamp: Date.now(),
      data: responseData
    });

    // Clean old cache entries (older than TTL)
    for (const [key, value] of searchCache.entries()) {
      if (Date.now() - value.timestamp > CACHE_TTL) {
        searchCache.delete(key);
      }
    }

    res.json(responseData);
  } catch (error) {
    console.error('❌ Web search error:', error.message);
    res.json({
      success: false,
      error: error.message,
      query
    });
  }
});

// Fetch URL content
app.post('/api/fetch-url', async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  console.log(`[${new Date().toISOString()}] 🌐 Fetching URL: ${url}`);

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 20000,
      maxContentLength: 10 * 1024 * 1024, // 10MB limit
      maxRedirects: 5
    });

    const $ = cheerio.load(response.data);

    // Remove unwanted elements
    $('script, style, nav, footer, header, iframe, noscript, .ad, .advertisement, .social-share').remove();

    // Extract metadata
    const title = $('title').text().trim() || $('meta[property="og:title"]').attr('content') || '';
    const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';

    // Extract main content with multiple strategies
    let mainContent = '';

    // Strategy 1: Try semantic HTML5 elements
    const semanticSelectors = ['article', 'main', '[role="main"]'];
    for (const selector of semanticSelectors) {
      const content = $(selector).text().trim();
      if (content.length > mainContent.length) {
        mainContent = content;
      }
    }

    // Strategy 2: Try common content class/id names
    if (mainContent.length < 500) {
      const contentSelectors = ['.content', '#content', '.post-content', '.article-content', '.entry-content', '.post-body'];
      for (const selector of contentSelectors) {
        const content = $(selector).text().trim();
        if (content.length > mainContent.length) {
          mainContent = content;
        }
      }
    }

    // Strategy 3: Fall back to body text
    if (mainContent.length < 500) {
      mainContent = $('body').text().trim();
    }

    // Clean up the text
    mainContent = mainContent
      .replace(/\s+/g, ' ')  // Normalize whitespace
      .replace(/\n\s*\n/g, '\n\n')  // Remove excessive newlines
      .trim();

    // Extract paragraphs for better structure
    const paragraphs = $('article p, main p, .content p, .post-content p').map((i, el) => {
      return $(el).text().trim();
    }).get().filter(p => p.length > 50).slice(0, 20); // Top 20 meaningful paragraphs

    const structuredContent = paragraphs.length > 0 ? paragraphs.join('\n\n') : mainContent;

    // Limit content size (50KB should be enough for most pages)
    const MAX_CONTENT_LENGTH = 50000;
    const finalContent = structuredContent.length > MAX_CONTENT_LENGTH
      ? structuredContent.substring(0, MAX_CONTENT_LENGTH) + '\n\n[Content truncated due to length...]'
      : structuredContent;

    console.log(`✅ Successfully fetched ${url}`);
    console.log(`   Title: ${title}`);
    console.log(`   Content length: ${finalContent.length} characters`);
    console.log(`   Paragraphs extracted: ${paragraphs.length}`);

    res.json({
      success: true,
      url,
      title,
      description,
      content: finalContent,
      length: finalContent.length,
      originalLength: structuredContent.length,
      paragraphCount: paragraphs.length
    });
  } catch (error) {
    console.error('❌ URL fetch error:', error.message);
    res.json({
      success: false,
      error: error.message,
      url
    });
  }
});

// Log endpoint - receive and store logs from client
app.post('/api/log', async (req, res) => {
  const { timestamp, level, category, message, data, userAgent, url: clientUrl } = req.body;

  // Create log entry
  const logEntry = {
    timestamp: timestamp || new Date().toISOString(),
    level: level || 'INFO',
    category: category || 'GENERAL',
    message: message || '',
    data: data || null,
    userAgent: userAgent || req.headers['user-agent'],
    clientUrl: clientUrl || '',
    serverIp: req.ip
  };

  // Format log line
  const logLine = JSON.stringify(logEntry) + '\n';

  // Write to daily log file
  const today = new Date().toISOString().split('T')[0];
  const logFile = path.join(logsDir, `app-${today}.log`);

  try {
    await appendFile(logFile, logLine, 'utf-8');

    // Also log to console for real-time monitoring
    console.log(`[${logEntry.level}] [${logEntry.category}] ${logEntry.message}`);

    res.json({ success: true });
  } catch (error) {
    console.error('Failed to write log:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Command execution server running on http://localhost:${PORT}`);
  console.log('Ready to receive commands from Claude chatbot');
  console.log('🤖 Self-Improvement Mode: ENABLED');
});
