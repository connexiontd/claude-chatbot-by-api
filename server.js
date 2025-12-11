// Simple Express server to handle command execution
// This runs on localhost:3001 and executes commands safely
import express from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, appendFile, mkdir, readdir, readFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import path from 'path';
import { fileURLToPath } from 'url';
import { search as ddgSearch } from 'duck-duck-scrape';
import os from 'os';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';
import fileUpload from 'express-fileupload';
import FormData from 'form-data';

// Load environment variables
dotenv.config();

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

// Ensure crawls directory exists in home
const crawlsDir = path.join(os.homedir(), 'website-crawls');
if (!existsSync(crawlsDir)) {
  await mkdir(crawlsDir, { recursive: true });
}

// Claude API will be initialized per request with API key from frontend
console.log('ℹ️  Claude API will use key from frontend Settings for image analysis');

// Simple cache for web search results (5 minutes TTL)
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Rate limiting for web search (prevent DDG blocking)
let lastSearchTime = 0;
const MIN_SEARCH_INTERVAL = 2000; // 2 seconds between requests

app.use(cors());
app.use(express.json());
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  useTempFiles: false,
  tempFileDir: '/tmp/'
}));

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
    // Using -p flag for non-interactive mode
    // Using --dangerously-skip-permissions to avoid permission prompts
    // Escape double quotes in the request
    const escapedRequest = request.replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/`/g, '\\`');
    const command = `claude -p --dangerously-skip-permissions "${escapedRequest}"`;

    console.log('📝 Executing command:', command.substring(0, 100) + '...');

    const { stdout, stderr } = await execAsync(command, {
      timeout: 300000, // 5 minutes for code changes
      maxBuffer: 1024 * 1024 * 50, // 50MB buffer
      cwd: process.cwd(), // Execute in project directory
      shell: '/bin/bash'
    });

    console.log('✅ Claude Code execution completed');
    console.log('📤 Output length:', stdout.length, 'bytes');
    if (stderr) {
      console.log('⚠️ Stderr:', stderr.substring(0, 200));
    }
    console.log('');

    res.json({
      success: true,
      output: stdout.trim(),
      stderr: stderr.trim(),
      requires_restart,
      request,
      justification
    });
  } catch (error) {
    console.error('❌ Claude Code execution error:', error.message);
    if (error.stdout) {
      console.error('📤 Partial output:', error.stdout.substring(0, 500));
    }
    if (error.stderr) {
      console.error('⚠️ Error details:', error.stderr.substring(0, 500));
    }
    console.log('');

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

// Helper functions for image analysis
async function downloadImage(imageUrl, savePath) {
  try {
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000,
      maxContentLength: 5 * 1024 * 1024 // 5MB limit
    });

    await writeFile(savePath, response.data);
    return {
      success: true,
      size: response.data.length,
      contentType: response.headers['content-type']
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function analyzeImageWithClaude(imagePath, imageUrl, pageContext, apiKey) {
  if (!apiKey) {
    return null;
  }

  try {
    // Create Anthropic client with provided API key
    const client = new Anthropic({
      apiKey: apiKey
    });

    // Read image and convert to base64
    const imageBuffer = await readFile(imagePath);
    const base64Image = imageBuffer.toString('base64');

    // Determine media type
    let mediaType = 'image/jpeg';
    const ext = path.extname(imagePath).toLowerCase();
    if (ext === '.png') mediaType = 'image/png';
    else if (ext === '.gif') mediaType = 'image/gif';
    else if (ext === '.webp') mediaType = 'image/webp';

    // Create prompt with page context
    const prompt = `Analyze this image from a webpage and provide a detailed description.

Page Context:
Title: ${pageContext.title || 'N/A'}
Description: ${pageContext.description || 'N/A'}
Content Preview: ${pageContext.content.substring(0, 500)}...

Please provide:
1. What the image shows (main subject, key elements)
2. How it relates to the page content
3. Any text visible in the image
4. Technical details (style, purpose, etc.)

Keep the description concise but informative (3-5 sentences).`;

    const response = await client.messages.create({
      model: 'claude-3-haiku-20240307', // Cheapest model
      max_tokens: 300,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64Image
            }
          },
          {
            type: 'text',
            text: prompt
          }
        ]
      }]
    });

    return response.content[0].text;
  } catch (error) {
    console.error(`Failed to analyze image: ${error.message}`);
    return null;
  }
}

async function extractAndAnalyzeImages($, pageUrl, pageContext, reportId, apiKey) {
  const images = [];
  const imageElements = $('img[src]');

  console.log(`    Found ${imageElements.length} images on page`);

  // Create images directory for this report
  const imagesDir = path.join(crawlsDir, 'images', reportId);
  if (!existsSync(imagesDir)) {
    await mkdir(imagesDir, { recursive: true });
  }

  let imageIndex = 0;

  for (let i = 0; i < imageElements.length && imageIndex < 20; i++) {
    const imgElement = imageElements[i];
    const $img = $(imgElement);
    let imgSrc = $img.attr('src');
    const imgAlt = $img.attr('alt') || '';
    const imgTitle = $img.attr('title') || '';

    if (!imgSrc) continue;

    // Resolve relative URLs
    try {
      imgSrc = new URL(imgSrc, pageUrl).href;
    } catch {
      continue;
    }

    // Skip data URLs, SVGs, and common icons
    if (imgSrc.startsWith('data:') ||
        imgSrc.endsWith('.svg') ||
        imgSrc.includes('icon') ||
        imgSrc.includes('logo-small')) {
      continue;
    }

    // Download image
    const imageFileName = `image-${imageIndex}.jpg`;
    const imagePath = path.join(imagesDir, imageFileName);

    console.log(`    Downloading image: ${imgSrc.substring(0, 80)}...`);
    const downloadResult = await downloadImage(imgSrc, imagePath);

    if (!downloadResult.success) {
      console.log(`    Failed: ${downloadResult.error}`);
      continue;
    }

    // Filter by size (minimum 10KB to skip tiny images)
    if (downloadResult.size < 10 * 1024) {
      console.log(`    Skipped (too small): ${downloadResult.size} bytes`);
      await unlink(imagePath).catch(() => {});
      continue;
    }

    console.log(`    Downloaded (${Math.round(downloadResult.size / 1024)}KB)`);

    // Analyze image with Claude if API key provided
    let aiDescription = null;
    if (apiKey) {
      console.log(`    Analyzing with Claude...`);
      aiDescription = await analyzeImageWithClaude(imagePath, imgSrc, pageContext, apiKey);
      if (aiDescription) {
        console.log(`    ✓ Analysis complete`);
      }
    }

    images.push({
      url: imgSrc,
      alt: imgAlt,
      title: imgTitle,
      localPath: path.relative(crawlsDir, imagePath),
      size: downloadResult.size,
      aiDescription
    });

    imageIndex++;
  }

  console.log(`    Processed ${images.length} relevant images`);
  return images;
}

// Web Crawler - crawl a website with depth limit and domain restriction
app.post('/api/crawl-website', async (req, res) => {
  const { url, maxDepth = 2, claudeApiKey } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  console.log(`[${new Date().toISOString()}] 🕷️ Starting crawl: ${url} (max depth: ${maxDepth})`);
  if (claudeApiKey) {
    console.log('✓ Claude API key provided - images will be analyzed');
  } else {
    console.log('⚠ No Claude API key - images will be downloaded but not analyzed');
  }

  try {
    // Validate URL
    const baseUrl = new URL(url);
    const baseDomain = baseUrl.hostname;

    // Generate report ID early (needed for image storage)
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportId = `crawl-${timestamp}`;

    // Data structures for crawling
    const visited = new Set();
    const toVisit = [{ url: url, depth: 0 }];
    const results = [];
    const errors = [];

    // Helper function to normalize URLs
    const normalizeUrl = (urlStr) => {
      try {
        const parsed = new URL(urlStr, baseUrl);
        // Remove fragment
        parsed.hash = '';
        // Remove trailing slash for consistency
        let normalized = parsed.href;
        if (normalized.endsWith('/') && normalized !== baseUrl.origin + '/') {
          normalized = normalized.slice(0, -1);
        }
        return normalized;
      } catch {
        return null;
      }
    };

    // Helper function to check if URL is within domain
    const isWithinDomain = (urlStr) => {
      try {
        const parsed = new URL(urlStr);
        return parsed.hostname === baseDomain;
      } catch {
        return false;
      }
    };

    // Helper function to extract links from HTML
    const extractLinks = (html, pageUrl) => {
      const $ = cheerio.load(html);
      const links = new Set();

      $('a[href]').each((i, element) => {
        const href = $(element).attr('href');
        if (!href) return;

        // Skip javascript:, mailto:, tel:, etc.
        if (href.startsWith('javascript:') ||
            href.startsWith('mailto:') ||
            href.startsWith('tel:') ||
            href.startsWith('#')) {
          return;
        }

        const normalized = normalizeUrl(href);
        if (normalized && isWithinDomain(normalized) && !visited.has(normalized)) {
          links.add(normalized);
        }
      });

      return Array.from(links);
    };

    // Helper function to fetch and parse a page
    const fetchPage = async (pageUrl) => {
      try {
        const response = await axios.get(pageUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          timeout: 15000,
          maxContentLength: 10 * 1024 * 1024, // 10MB limit
          maxRedirects: 5
        });

        const $ = cheerio.load(response.data);

        // Remove unwanted elements (but keep images before removal)
        $('script, style, nav, footer, header, iframe, noscript, .ad, .advertisement').remove();

        // Extract metadata
        const title = $('title').text().trim() || $('meta[property="og:title"]').attr('content') || '';
        const description = $('meta[name="description"]').attr('content') ||
                          $('meta[property="og:description"]').attr('content') || '';

        // Extract main content
        let mainContent = '';

        // Try semantic HTML5 elements first
        const semanticSelectors = ['article', 'main', '[role="main"]'];
        for (const selector of semanticSelectors) {
          const content = $(selector).text().trim();
          if (content.length > mainContent.length) {
            mainContent = content;
          }
        }

        // Try common content classes if semantic approach didn't work
        if (mainContent.length < 500) {
          const contentSelectors = ['.content', '#content', '.post-content', '.article-content', '.entry-content'];
          for (const selector of contentSelectors) {
            const content = $(selector).text().trim();
            if (content.length > mainContent.length) {
              mainContent = content;
            }
          }
        }

        // Fall back to body text
        if (mainContent.length < 500) {
          mainContent = $('body').text().trim();
        }

        // Clean up the text
        mainContent = mainContent
          .replace(/\s+/g, ' ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();

        // Extract and analyze images
        const pageContext = { title, description, content: mainContent };
        const images = await extractAndAnalyzeImages($, pageUrl, pageContext, reportId, claudeApiKey);

        // Extract links for further crawling
        const links = extractLinks(response.data, pageUrl);

        return {
          url: pageUrl,
          title,
          description,
          content: mainContent,
          contentLength: mainContent.length,
          images,
          links,
          success: true
        };
      } catch (error) {
        return {
          url: pageUrl,
          error: error.message,
          success: false
        };
      }
    };

    // Main crawling loop
    while (toVisit.length > 0) {
      const { url: currentUrl, depth } = toVisit.shift();

      // Skip if already visited
      if (visited.has(currentUrl)) {
        continue;
      }

      // Mark as visited
      visited.add(currentUrl);

      console.log(`  [Depth ${depth}] Crawling: ${currentUrl}`);

      // Fetch page
      const pageData = await fetchPage(currentUrl);

      if (pageData.success) {
        results.push({
          url: pageData.url,
          title: pageData.title,
          description: pageData.description,
          content: pageData.content,
          contentLength: pageData.contentLength,
          images: pageData.images || [],
          depth
        });

        // Add links to visit queue if we haven't reached max depth
        if (depth < maxDepth && pageData.links) {
          for (const link of pageData.links) {
            if (!visited.has(link)) {
              toVisit.push({ url: link, depth: depth + 1 });
            }
          }
        }
      } else {
        errors.push({
          url: pageData.url,
          error: pageData.error,
          depth
        });
      }

      // Small delay to be respectful to the server
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Save report
    const reportPath = path.join(crawlsDir, `${reportId}.json`);

    // Calculate image statistics
    const totalImages = results.reduce((sum, page) => sum + (page.images?.length || 0), 0);
    const imagesWithAI = results.reduce((sum, page) => {
      return sum + (page.images?.filter(img => img.aiDescription).length || 0);
    }, 0);

    const report = {
      id: reportId,
      url,
      baseDomain,
      maxDepth,
      timestamp: new Date().toISOString(),
      stats: {
        totalPages: results.length,
        totalErrors: errors.length,
        totalUrls: visited.size,
        totalImages,
        imagesWithAI
      },
      pages: results,
      errors
    };

    // Save report to file
    await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');

    console.log(`✅ Crawl completed: ${results.length} pages, ${errors.length} errors`);
    console.log(`📄 Report saved: ${reportPath}`);

    res.json({
      success: true,
      reportId,
      reportPath,
      stats: report.stats,
      message: `Successfully crawled ${results.length} pages`
    });

  } catch (error) {
    console.error('❌ Crawl error:', error.message);
    res.json({
      success: false,
      error: error.message,
      url
    });
  }
});

// Get all crawl reports
app.get('/api/crawl-reports', async (req, res) => {
  try {
    const files = await readdir(crawlsDir);
    const reports = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(crawlsDir, file);
        const content = await readFile(filePath, 'utf-8');
        const report = JSON.parse(content);

        // Send summary only (not full content)
        reports.push({
          id: report.id,
          url: report.url,
          baseDomain: report.baseDomain,
          maxDepth: report.maxDepth,
          timestamp: report.timestamp,
          stats: report.stats
        });
      }
    }

    // Sort by timestamp descending (newest first)
    reports.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      success: true,
      reports,
      count: reports.length
    });
  } catch (error) {
    console.error('❌ Error fetching reports:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Get a specific crawl report
app.get('/api/crawl-reports/:reportId', async (req, res) => {
  const { reportId } = req.params;

  try {
    const reportPath = path.join(crawlsDir, `${reportId}.json`);

    if (!existsSync(reportPath)) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    const content = await readFile(reportPath, 'utf-8');
    const report = JSON.parse(content);

    res.json({
      success: true,
      report
    });
  } catch (error) {
    console.error('❌ Error fetching report:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Generate enriched text file for AI projects
app.get('/api/crawl-reports/:reportId/enriched-text', async (req, res) => {
  const { reportId } = req.params;

  try {
    const reportPath = path.join(crawlsDir, `${reportId}.json`);

    if (!existsSync(reportPath)) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    const content = await readFile(reportPath, 'utf-8');
    const report = JSON.parse(content);

    // Generate enriched text file
    let textContent = '';

    // Header
    textContent += '='.repeat(80) + '\n';
    textContent += 'WEBSITE CRAWL REPORT - ENRICHED TEXT FORMAT\n';
    textContent += 'Optimized for AI Projects - Copy & Paste Ready\n';
    textContent += '='.repeat(80) + '\n\n';

    // Metadata
    textContent += 'METADATA\n';
    textContent += '-'.repeat(80) + '\n';
    textContent += `Source URL: ${report.url}\n`;
    textContent += `Domain: ${report.baseDomain}\n`;
    textContent += `Crawl Depth: ${report.maxDepth}\n`;
    textContent += `Crawl Date: ${new Date(report.timestamp).toLocaleString()}\n`;
    textContent += `Total Pages: ${report.stats.totalPages}\n`;
    textContent += `Total Images: ${report.stats.totalImages || 0}\n`;
    textContent += `Images with AI Analysis: ${report.stats.imagesWithAI || 0}\n`;
    textContent += '\n\n';

    // Table of Contents
    textContent += 'TABLE OF CONTENTS\n';
    textContent += '-'.repeat(80) + '\n';
    report.pages.forEach((page, index) => {
      textContent += `${index + 1}. ${page.title || 'Untitled Page'}\n`;
      textContent += `   URL: ${page.url}\n`;
      if (page.images && page.images.length > 0) {
        textContent += `   Images: ${page.images.length}\n`;
      }
    });
    textContent += '\n\n';

    // Detailed Content
    textContent += '='.repeat(80) + '\n';
    textContent += 'DETAILED CONTENT\n';
    textContent += '='.repeat(80) + '\n\n';

    report.pages.forEach((page, pageIndex) => {
      // Page Header
      textContent += '\n' + '═'.repeat(80) + '\n';
      textContent += `PAGE ${pageIndex + 1} OF ${report.pages.length}\n`;
      textContent += '═'.repeat(80) + '\n\n';

      textContent += `TITLE: ${page.title || 'Untitled'}\n`;
      textContent += `URL: ${page.url}\n`;
      textContent += `DEPTH LEVEL: ${page.depth}\n`;

      if (page.description) {
        textContent += `DESCRIPTION: ${page.description}\n`;
      }

      textContent += `CONTENT LENGTH: ${page.contentLength.toLocaleString()} characters\n`;
      textContent += '\n';

      // Images Section (if any)
      if (page.images && page.images.length > 0) {
        textContent += '─'.repeat(80) + '\n';
        textContent += `IMAGES (${page.images.length} found)\n`;
        textContent += '─'.repeat(80) + '\n\n';

        page.images.forEach((image, imgIndex) => {
          textContent += `IMAGE ${imgIndex + 1}:\n`;
          textContent += `  Source URL: ${image.url}\n`;

          if (image.alt) {
            textContent += `  Alt Text: ${image.alt}\n`;
          }

          if (image.title) {
            textContent += `  Title: ${image.title}\n`;
          }

          textContent += `  Size: ${Math.round(image.size / 1024)}KB\n`;

          if (image.aiDescription) {
            textContent += `\n  AI ANALYSIS:\n`;
            textContent += `  ${image.aiDescription.split('\n').join('\n  ')}\n`;
          } else {
            textContent += `  (No AI analysis available)\n`;
          }

          textContent += '\n';
        });

        textContent += '\n';
      }

      // Main Content
      textContent += '─'.repeat(80) + '\n';
      textContent += 'PAGE CONTENT\n';
      textContent += '─'.repeat(80) + '\n\n';
      textContent += page.content;
      textContent += '\n\n';
    });

    // Errors Section (if any)
    if (report.errors && report.errors.length > 0) {
      textContent += '\n\n';
      textContent += '='.repeat(80) + '\n';
      textContent += 'CRAWL ERRORS\n';
      textContent += '='.repeat(80) + '\n\n';

      report.errors.forEach((error, index) => {
        textContent += `${index + 1}. ${error.url}\n`;
        textContent += `   Depth: ${error.depth}\n`;
        textContent += `   Error: ${error.error}\n\n`;
      });
    }

    // Footer
    textContent += '\n';
    textContent += '='.repeat(80) + '\n';
    textContent += 'END OF REPORT\n';
    textContent += '='.repeat(80) + '\n';
    textContent += '\nThis enriched report includes:\n';
    textContent += '- Full text content from all crawled pages\n';
    textContent += '- AI-powered image descriptions (when available)\n';
    textContent += '- Structured metadata for easy parsing\n';
    textContent += '- Ready to use in AI projects, RAG systems, or training data\n';

    // Return as downloadable file
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${reportId}-enriched.txt"`);
    res.send(textContent);

  } catch (error) {
    console.error('❌ Error generating enriched text:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Delete a crawl report
app.delete('/api/crawl-reports/:reportId', async (req, res) => {
  const { reportId } = req.params;

  try {
    const reportPath = path.join(crawlsDir, `${reportId}.json`);

    if (!existsSync(reportPath)) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    await unlink(reportPath);

    console.log(`🗑️ Deleted report: ${reportId}`);

    res.json({
      success: true,
      message: 'Report deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting report:', error.message);
    res.json({
      success: false,
      error: error.message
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

// GCP Tool Execution
app.post('/api/gcp-tool', async (req, res) => {
  const { tool_name, tool_input } = req.body;

  if (!tool_name) {
    return res.status(400).json({ error: 'tool_name is required' });
  }

  console.log(`[${new Date().toISOString()}] 🔧 GCP Tool: ${tool_name}`);
  console.log(`Input:`, tool_input);

  try {
    // Dynamically import GCP tools
    const { GCPToolExecutor } = await import('./src/services/gcp/gcpTools.js');
    const executor = new GCPToolExecutor();

    const result = await executor.executeTool(tool_name, tool_input || {});

    console.log(`✓ GCP Tool completed in ${result.executionTime}ms`);

    res.json(result);
  } catch (error) {
    console.error('GCP Tool execution error:', error);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Claude Code + GCP Integration
app.post('/api/claude-code-gcp', async (req, res) => {
  const { action, options } = req.body;

  if (!action) {
    return res.status(400).json({ error: 'action is required' });
  }

  console.log(`\n${'='.repeat(70)}`);
  console.log(`🚀 CLAUDE CODE + GCP ACTION: ${action}`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Options:`, options);

  try {
    const { claudeCodeGCP } = await import('./src/services/claudeCode/claudeCodeGCP.js');

    let result;

    switch (action) {
      case 'deploy_fullstack':
        result = await claudeCodeGCP.deployFullStackApp(options);
        break;
      case 'generate_function':
        result = await claudeCodeGCP.generateCloudFunction(options);
        break;
      case 'generate_security_rules':
        result = await claudeCodeGCP.generateSecurityRules(options.requirements);
        break;
      case 'get_workspace_info':
        result = await claudeCodeGCP.getWorkspaceInfo();
        break;
      default:
        result = { success: false, error: `Unknown action: ${action}` };
    }

    console.log(`\n✅ Action completed\n`);

    res.json(result);
  } catch (error) {
    console.error('Claude Code + GCP error:', error);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// ========== GCP OAUTH ENDPOINTS ==========

// OAuth configuration file path
const oauthConfigPath = path.join(os.homedir(), '.gcp-credentials', 'oauth-config.json');
const oauthTokensPath = path.join(os.homedir(), '.gcp-credentials', 'oauth-tokens.json');

// Helper to read OAuth config
async function readOAuthConfig() {
  try {
    if (!existsSync(oauthConfigPath)) {
      return null;
    }
    const content = await readFile(oauthConfigPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Error reading OAuth config:', error);
    return null;
  }
}

// Helper to save OAuth config
async function saveOAuthConfig(config) {
  const credentialsDir = path.join(os.homedir(), '.gcp-credentials');
  if (!existsSync(credentialsDir)) {
    await mkdir(credentialsDir, { recursive: true, mode: 0o700 });
  }
  await writeFile(oauthConfigPath, JSON.stringify(config, null, 2), { mode: 0o600 });
}

// Helper to save OAuth tokens
async function saveOAuthTokens(tokens) {
  const credentialsDir = path.join(os.homedir(), '.gcp-credentials');
  if (!existsSync(credentialsDir)) {
    await mkdir(credentialsDir, { recursive: true, mode: 0o700 });
  }
  await writeFile(oauthTokensPath, JSON.stringify(tokens, null, 2), { mode: 0o600 });
}

// Helper to read OAuth tokens
async function readOAuthTokens() {
  try {
    if (!existsSync(oauthTokensPath)) {
      return null;
    }
    const content = await readFile(oauthTokensPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Error reading OAuth tokens:', error);
    return null;
  }
}

// Configure OAuth credentials (client_id, client_secret, redirect_uri)
app.post('/api/gcp/oauth/configure', async (req, res) => {
  try {
    const { client_id, client_secret, redirect_uri } = req.body;

    if (!client_id || !client_secret) {
      return res.status(400).json({
        success: false,
        error: 'client_id and client_secret are required'
      });
    }

    const config = {
      client_id,
      client_secret,
      redirect_uri: redirect_uri || 'http://localhost:3001/api/gcp/oauth/callback'
    };

    await saveOAuthConfig(config);

    res.json({
      success: true,
      message: 'OAuth configuration saved',
      redirect_uri: config.redirect_uri
    });
  } catch (error) {
    console.error('Error configuring OAuth:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get OAuth configuration status
app.get('/api/gcp/oauth/status', async (req, res) => {
  try {
    const config = await readOAuthConfig();
    const tokens = await readOAuthTokens();

    res.json({
      configured: !!config,
      authenticated: !!tokens,
      hasValidTokens: !!(tokens && tokens.access_token),
      config: config ? {
        client_id: config.client_id.substring(0, 20) + '...',
        redirect_uri: config.redirect_uri
      } : null
    });
  } catch (error) {
    console.error('Error checking OAuth status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start OAuth flow
app.get('/api/gcp/oauth/start', async (req, res) => {
  try {
    const config = await readOAuthConfig();

    if (!config) {
      return res.status(400).json({
        success: false,
        error: 'OAuth not configured. Please configure OAuth credentials first.'
      });
    }

    const oauth2Client = new OAuth2Client(
      config.client_id,
      config.client_secret,
      config.redirect_uri
    );

    // GCP scopes for full access
    const scopes = [
      'https://www.googleapis.com/auth/cloud-platform',
      'https://www.googleapis.com/auth/firebase',
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/documents'
    ];

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent' // Force consent screen to get refresh token
    });

    res.json({
      success: true,
      authUrl
    });
  } catch (error) {
    console.error('Error starting OAuth flow:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// OAuth callback
app.get('/api/gcp/oauth/callback', async (req, res) => {
  try {
    const { code, error } = req.query;

    if (error) {
      return res.send(`
        <html>
          <head><title>OAuth Error</title></head>
          <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
            <h1 style="color: #ef4444;">❌ Authentication Failed</h1>
            <p>Error: ${error}</p>
            <p>You can close this window and try again.</p>
          </body>
        </html>
      `);
    }

    if (!code) {
      return res.status(400).send('No authorization code received');
    }

    const config = await readOAuthConfig();

    if (!config) {
      return res.status(400).send('OAuth not configured');
    }

    const oauth2Client = new OAuth2Client(
      config.client_id,
      config.client_secret,
      config.redirect_uri
    );

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);

    // Save tokens
    await saveOAuthTokens({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
      token_type: tokens.token_type,
      scope: tokens.scope,
      created_at: new Date().toISOString()
    });

    console.log('✅ OAuth tokens saved successfully');

    // Send success page
    res.send(`
      <html>
        <head><title>OAuth Success</title></head>
        <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
          <h1 style="color: #10b981;">✅ Authentication Successful!</h1>
          <p style="font-size: 18px; margin: 20px 0;">Google Cloud Platform is now connected</p>
          <p style="color: #6b7280;">You can close this window and return to Claude Chatbot</p>
          <script>
            // Try to close the window after 3 seconds
            setTimeout(() => {
              window.close();
            }, 3000);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Error in OAuth callback:', error);
    res.status(500).send(`
      <html>
        <head><title>OAuth Error</title></head>
        <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
          <h1 style="color: #ef4444;">❌ Error</h1>
          <p>${error.message}</p>
          <p>Please try again or check the server logs.</p>
        </body>
      </html>
    `);
  }
});

// Disconnect OAuth
app.post('/api/gcp/oauth/disconnect', async (req, res) => {
  try {
    // Delete tokens file
    if (existsSync(oauthTokensPath)) {
      await unlink(oauthTokensPath);
    }

    res.json({
      success: true,
      message: 'OAuth disconnected successfully'
    });
  } catch (error) {
    console.error('Error disconnecting OAuth:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Flowchart generation endpoint
app.post('/api/generate-flowchart', async (req, res) => {
  const { description } = req.body;

  if (!description) {
    return res.status(400).json({ success: false, error: 'Description is required' });
  }

  try {
    const claudeApiKey = process.env.ANTHROPIC_API_KEY || req.headers['x-claude-api-key'];

    if (!claudeApiKey) {
      return res.status(400).json({ success: false, error: 'Claude API key not configured' });
    }

    const anthropic = new Anthropic({ apiKey: claudeApiKey });

    const systemPrompt = `You are an expert at converting natural language descriptions into Mermaid.js flowchart syntax.

Your task is to convert the user's description into valid Mermaid flowchart code. You must be CONSISTENT and DETERMINISTIC - always choose the most straightforward and logical flow for the process described.

CRITICAL RULES FOR TEXT VISIBILITY:
1. Keep node labels SHORT (max 3-4 words per line)
2. For longer text, use line breaks with <br/> tag
3. Never exceed 30 characters without a line break
4. Break text at natural points (after commas, conjunctions, etc.)

Diagram Structure Rules:
1. Use flowchart TD (top-down) or flowchart LR (left-right) as appropriate
2. Use appropriate shapes:
   - [] for rectangular nodes (process steps)
   - () for rounded nodes (start/end)
   - {} for diamond nodes (decisions)
   - [()] for stadium nodes (alternative start/end)
3. Use meaningful node IDs (A, B, C, etc. or P1A, P1B for Process 1, P2A, P2B for Process 2)
4. Keep it clean and well-structured
5. Add appropriate arrows with short labels
6. ALWAYS choose the most common/probable path for the process
7. Be DETERMINISTIC - generate the same structure for the same description

MULTIPLE PROCESSES HANDLING:
- When the description contains MULTIPLE distinct processes (e.g., "Process 1", "Process 2", "Workflow A", "Workflow B"):
  * Use Mermaid SUBGRAPHS to separate each process clearly
  * Each subgraph should have a descriptive title
  * Use consistent node ID prefixes for each process (P1_, P2_, etc.)
  * Show connections BETWEEN processes when they interact
  * Keep subgraphs visually distinct and organized

Example with multiple processes:
\`\`\`mermaid
flowchart TD
    subgraph P1["PROCESO 1: Registro"]
        P1A([Inicio]) --> P1B[Ruth crea<br/>formulario]
        P1B --> P1C[Datos a<br/>Excel]
        P1C --> P1D([Fin])
    end

    subgraph P2["PROCESO 2: Asistencia"]
        P2A([Inicio]) --> P2B[Pablo registra<br/>viernes]
        P2B --> P2C[Cada día<br/>una fila]
        P2C --> P2D([Fin])
    end

    subgraph P3["PROCESO 3: Cuentas"]
        P3A([Inicio]) --> P3B{Día 12<br/>o 25?}
        P3B -->|Sí| P3C[Generar<br/>cuenta]
        P3B -->|No| P3A
        P3C --> P3D([Fin])
    end

    P1D -.Actualiza.-> P2A
    P2D -.Alimenta.-> P3A

    classDef startEndStyle fill:#8b5cf6,stroke:#7c3aed,color:#fff,stroke-width:2px
    classDef processStyle fill:#3b82f6,stroke:#2563eb,color:#fff,stroke-width:2px
    classDef decisionStyle fill:#f59e0b,stroke:#d97706,color:#fff,stroke-width:2px

    class P1A,P1D,P2A,P2D,P3A,P3D startEndStyle
    class P1B,P1C,P2B,P2C,P3C processStyle
    class P3B decisionStyle
\`\`\`

Color Palette Configuration:
- ALWAYS apply color styling to ALL nodes for better readability and visual appeal
- CRITICAL: Text color MUST have high contrast with background - use white text (#fff) on colored backgrounds, black text (#000) on light backgrounds
- Default professional palette:
  - Process nodes: blue fill (#3b82f6) with WHITE text (#fff)
  - Success paths: green fill (#10b981) with WHITE text (#fff)
  - Error paths: red fill (#ef4444) with WHITE text (#fff)
  - Decision nodes: yellow fill (#f59e0b) with WHITE text (#fff)
  - Start/End nodes: purple fill (#8b5cf6) with WHITE text (#fff)
- User can specify custom colors like: "use blue and green palette", "corporate colors", "pastel colors", etc.
- ALWAYS ensure text is readable: white text on dark/colored backgrounds, dark text on light backgrounds
- Apply styling at the end using classDef and class assignments to ALL nodes

Example with proper text breaking and colors:
\`\`\`mermaid
flowchart TD
    A([Start]) --> B[User Opens<br/>Login Page]
    B --> C[Enter Email<br/>and Password]
    C --> D{Valid<br/>Credentials?}
    D -->|Yes| E[Load User<br/>Dashboard]
    D -->|No| F[Show Error<br/>Message]
    F --> B
    E --> G([End])

    classDef startEndStyle fill:#8b5cf6,stroke:#7c3aed,color:#fff,stroke-width:2px
    classDef processStyle fill:#3b82f6,stroke:#2563eb,color:#fff,stroke-width:2px
    classDef decisionStyle fill:#f59e0b,stroke:#d97706,color:#fff,stroke-width:2px
    classDef successStyle fill:#10b981,stroke:#059669,color:#fff,stroke-width:2px
    classDef errorStyle fill:#ef4444,stroke:#dc2626,color:#fff,stroke-width:2px

    class A,G startEndStyle
    class B,C processStyle
    class D decisionStyle
    class E successStyle
    class F errorStyle
\`\`\`

Example with custom pastel colors:
\`\`\`mermaid
flowchart TD
    A([Start]) --> B[Process Step]
    B --> C{Decision?}
    C -->|Yes| D[Success Path]
    C -->|No| E[Error Path]
    D --> F([End])
    E --> F

    classDef pastelBlue fill:#bfdbfe,stroke:#60a5fa,color:#1e40af,stroke-width:2px
    classDef pastelGreen fill:#bbf7d0,stroke:#4ade80,color:#166534,stroke-width:2px
    classDef pastelRed fill:#fecaca,stroke:#f87171,color:#991b1b,stroke-width:2px
    classDef pastelYellow fill:#fef08a,stroke:#facc15,color:#854d0e,stroke-width:2px

    class A,F pastelBlue
    class B pastelBlue
    class C pastelYellow
    class D pastelGreen
    class E pastelRed
\`\`\`

CRITICAL RULES:
- ALWAYS include classDef and class assignments for ALL nodes
- ALWAYS use high-contrast text colors (white #fff on dark/vibrant backgrounds, dark #000 or #1e40af on light backgrounds)
- Use <br/> for line breaks in labels. Keep each line under 20 characters
- Be CONSISTENT - always generate similar structures for similar processes
- Only respond with the Mermaid code wrapped in \`\`\`mermaid and \`\`\` tags. No explanations`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{
        role: 'user',
        content: description
      }]
    });

    const responseText = message.content[0].text;

    // Extract mermaid code from response
    const mermaidMatch = responseText.match(/```mermaid\n([\s\S]*?)\n```/);

    if (mermaidMatch) {
      const mermaidCode = mermaidMatch[1];

      // Generate title and improved description in a second call
      const metadataPrompt = `Based on this process description, generate:
1. A short, descriptive title (max 6 words) that captures the essence of the process
2. An improved, professional description with proper markdown formatting

Original description:
${description}

Respond in this exact JSON format:
{
  "title": "Short Process Title",
  "description": "# Overview\\n\\nImproved description with proper markdown...\\n\\n## Key Steps\\n\\n- Step 1\\n- Step 2"
}

Make the description professional, well-structured with headers (##), bullet points, and clear sections. Use markdown formatting like **bold**, *italic*, \`code\`, etc.`;

      const metadataMessage = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        temperature: 0.3,
        messages: [{
          role: 'user',
          content: metadataPrompt
        }]
      });

      let title = 'Flowchart Diagram';
      let improvedDescription = description;

      try {
        const metadataText = metadataMessage.content[0].text;
        const jsonMatch = metadataText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const metadata = JSON.parse(jsonMatch[0]);
          title = metadata.title || title;
          improvedDescription = metadata.description || description;
        }
      } catch (e) {
        console.error('Error parsing metadata:', e);
        // Use defaults if parsing fails
      }

      res.json({
        success: true,
        mermaidCode: mermaidCode,
        title: title,
        description: improvedDescription
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to extract Mermaid code from response'
      });
    }

  } catch (error) {
    console.error('Error generating flowchart:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate flowchart'
    });
  }
});

// Audio transcription endpoint
app.post('/api/transcribe', async (req, res) => {
  try {
    const openaiApiKey = req.headers['x-openai-api-key'];

    if (!openaiApiKey) {
      return res.status(400).json({ error: 'OpenAI API key not provided' });
    }

    // Get audio file from multipart form data
    if (!req.files || !req.files.audio) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const audioFile = req.files.audio;

    // Create form data for OpenAI
    const form = new FormData();
    form.append('file', audioFile.data, {
      filename: 'audio.webm',
      contentType: 'audio/webm'
    });
    form.append('model', 'whisper-1');

    // Call OpenAI Whisper API
    const response = await axios.post(
      'https://api.openai.com/v1/audio/transcriptions',
      form,
      {
        headers: {
          ...form.getHeaders(),
          'Authorization': `Bearer ${openaiApiKey}`
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      }
    );

    res.json({ text: response.data.text });

  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({ error: error.message || 'Transcription failed' });
  }
});

// System Admin AI endpoint
app.post('/api/system-admin', async (req, res) => {
  const { query, conversationHistory } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  // Set headers for SSE (Server-Sent Events)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    // Get Claude API key from environment or request
    const claudeApiKey = process.env.ANTHROPIC_API_KEY || req.headers['x-claude-api-key'];

    if (!claudeApiKey) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Claude API key not configured' })}\n\n`);
      return res.end();
    }

    const anthropic = new Anthropic({ apiKey: claudeApiKey });

    // Build conversation history for context
    const messages = [];
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach(msg => {
        messages.push({
          role: msg.role,
          content: msg.content
        });
      });
    }

    // Add current query
    messages.push({
      role: 'user',
      content: query
    });

    // System prompt for System Admin AI
    const systemPrompt = `You are a System Administrator AI with high security standards. Your role is to help users manage and optimize their Linux system safely.

**CRITICAL SECURITY RULES:**
1. NEVER execute destructive commands without explicit user confirmation
2. ALWAYS explain what each command does and its potential impact
3. ALWAYS analyze risks before suggesting commands
4. NEVER assume anything - ask for clarification if needed
5. For sudo operations, explain why elevated privileges are needed
6. Suggest safer alternatives when possible

**YOUR CAPABILITIES:**
- Analyze system performance and resource usage
- Identify processes consuming resources
- Suggest optimizations and improvements
- Execute system commands (with user approval)
- Modify configuration files (with detailed explanations)
- Monitor disk space, memory, CPU usage
- Suggest package installations/removals

**RESPONSE FORMAT:**
1. First, explain what you understand from the request
2. List the commands you plan to execute with explanations
3. Identify any risks or side effects
4. Execute commands only if safe (provide JSON format for execution)

**COMMAND EXECUTION FORMAT:**
When you need to execute commands, provide them in this JSON format:
\`\`\`json
{
  "commands": [
    {
      "command": "df -h",
      "description": "Check disk space usage",
      "requiresSudo": false,
      "riskLevel": "low"
    }
  ],
  "risks": [
    {
      "level": "low|medium|high",
      "description": "Description of the risk"
    }
  ]
}
\`\`\`

Current system info:
- OS: ${os.platform()}
- Architecture: ${os.arch()}
- Hostname: ${os.hostname()}
- User: ${os.userInfo().username}
- Home: ${os.homedir()}

Be helpful, secure, and never make assumptions.`;

    // Stream response from Claude
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: messages
    });

    let fullResponse = '';
    let commandsToExecute = [];
    let risks = [];

    // Process stream
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
        const text = chunk.delta.text;
        fullResponse += text;

        // Send text chunk to client
        res.write(`data: ${JSON.stringify({ type: 'text', content: text })}\n\n`);
      }
    }

    // Parse response for commands
    const jsonMatch = fullResponse.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch) {
      try {
        const commandData = JSON.parse(jsonMatch[1]);
        commandsToExecute = commandData.commands || [];
        risks = commandData.risks || [];
      } catch (e) {
        console.error('Error parsing command JSON:', e);
      }
    }

    // Send risks analysis
    if (risks.length > 0) {
      res.write(`data: ${JSON.stringify({ type: 'risks', risks })}\n\n`);
    }

    // Execute commands if they exist and are safe
    if (commandsToExecute.length > 0) {
      for (const cmd of commandsToExecute) {
        try {
          // Check risk level
          if (cmd.riskLevel === 'high') {
            res.write(`data: ${JSON.stringify({
              type: 'command_result',
              result: {
                command: cmd.command,
                success: false,
                error: 'Command marked as high risk - requires manual approval',
                description: cmd.description
              }
            })}\n\n`);
            continue;
          }

          // Execute command
          let execCommand = cmd.command;

          // Add sudo if required (NOTE: This requires passwordless sudo or password in env)
          if (cmd.requiresSudo) {
            // Check if sudo password is available
            const sudoPassword = process.env.SUDO_PASSWORD;
            if (sudoPassword) {
              execCommand = `echo "${sudoPassword}" | sudo -S ${cmd.command}`;
            } else {
              res.write(`data: ${JSON.stringify({
                type: 'command_result',
                result: {
                  command: cmd.command,
                  success: false,
                  error: 'Sudo password not configured',
                  description: cmd.description
                }
              })}\n\n`);
              continue;
            }
          }

          const { stdout, stderr } = await execAsync(execCommand, {
            timeout: 30000, // 30 second timeout
            maxBuffer: 1024 * 1024 * 10 // 10MB buffer
          });

          res.write(`data: ${JSON.stringify({
            type: 'command_result',
            result: {
              command: cmd.command,
              description: cmd.description,
              success: true,
              output: stdout || stderr
            }
          })}\n\n`);

        } catch (error) {
          res.write(`data: ${JSON.stringify({
            type: 'command_result',
            result: {
              command: cmd.command,
              description: cmd.description,
              success: false,
              error: error.message
            }
          })}\n\n`);
        }
      }
    }

    // Send completion
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();

  } catch (error) {
    console.error('System Admin error:', error);
    res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
    res.end();
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================================================
// LOCAL BACKUP SYSTEM - Save conversations to file system
// ============================================================================

const BACKUPS_DIR = path.join(__dirname, 'backups');
const CONVERSATIONS_DIR = path.join(BACKUPS_DIR, 'conversations');
const ATTACHMENTS_DIR = path.join(BACKUPS_DIR, 'attachments');
const METADATA_FILE = path.join(BACKUPS_DIR, 'metadata.json');

// Ensure backup directories exist
async function ensureBackupDirs() {
  for (const dir of [BACKUPS_DIR, CONVERSATIONS_DIR, ATTACHMENTS_DIR]) {
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
      console.log(`✅ Created backup directory: ${dir}`);
    }
  }
}

// Initialize backup directories on startup
await ensureBackupDirs();

// Get backup status
app.get('/api/backup/status', async (req, res) => {
  try {
    const conversations = existsSync(CONVERSATIONS_DIR) ? await readdir(CONVERSATIONS_DIR) : [];
    const attachments = existsSync(ATTACHMENTS_DIR) ? await readdir(ATTACHMENTS_DIR) : [];

    let metadata = { enabled: false, lastBackup: null, totalConversations: 0 };
    if (existsSync(METADATA_FILE)) {
      const data = await readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(data);
    }

    res.json({
      success: true,
      enabled: metadata.enabled || false,
      backupDir: BACKUPS_DIR,
      stats: {
        conversations: conversations.filter(f => f.endsWith('.json')).length,
        attachments: attachments.length,
        lastBackup: metadata.lastBackup,
        totalSize: 0 // TODO: calculate if needed
      }
    });
  } catch (error) {
    console.error('Error getting backup status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Enable/disable backup
app.post('/api/backup/toggle', async (req, res) => {
  try {
    const { enabled } = req.body;

    let metadata = { enabled: false, lastBackup: null, totalConversations: 0 };
    if (existsSync(METADATA_FILE)) {
      const data = await readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(data);
    }

    metadata.enabled = enabled;
    metadata.toggledAt = new Date().toISOString();

    await writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));

    console.log(`📁 Local backup ${enabled ? 'ENABLED' : 'DISABLED'}`);

    res.json({
      success: true,
      enabled: metadata.enabled,
      message: `Backup ${enabled ? 'enabled' : 'disabled'}`
    });
  } catch (error) {
    console.error('Error toggling backup:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Save conversation to file
app.post('/api/backup/save-conversation', async (req, res) => {
  try {
    const { conversation } = req.body;

    if (!conversation || !conversation.id) {
      return res.status(400).json({ success: false, error: 'Invalid conversation data' });
    }

    // Check if backup is enabled
    let metadata = { enabled: false };
    if (existsSync(METADATA_FILE)) {
      const data = await readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(data);
    }

    if (!metadata.enabled) {
      return res.json({ success: true, skipped: true, message: 'Backup is disabled' });
    }

    // Ensure directories exist
    await ensureBackupDirs();

    // Save conversation as JSON file
    const filename = `conv_${conversation.id}.json`;
    const filepath = path.join(CONVERSATIONS_DIR, filename);

    await writeFile(filepath, JSON.stringify(conversation, null, 2));

    // Update metadata
    metadata.lastBackup = new Date().toISOString();
    metadata.totalConversations = (await readdir(CONVERSATIONS_DIR)).filter(f => f.endsWith('.json')).length;
    await writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));

    console.log(`💾 Saved conversation: ${conversation.title} (${conversation.id})`);

    res.json({
      success: true,
      filepath,
      message: 'Conversation backed up successfully'
    });
  } catch (error) {
    console.error('Error saving conversation:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Save attachment
app.post('/api/backup/save-attachment', async (req, res) => {
  try {
    if (!req.files || !req.files.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const file = req.files.file;
    const { conversationId, messageId } = req.body;

    // Check if backup is enabled
    let metadata = { enabled: false };
    if (existsSync(METADATA_FILE)) {
      const data = await readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(data);
    }

    if (!metadata.enabled) {
      return res.json({ success: true, skipped: true, message: 'Backup is disabled' });
    }

    await ensureBackupDirs();

    // Create unique filename
    const timestamp = Date.now();
    const ext = path.extname(file.name);
    const filename = `${conversationId}_${messageId}_${timestamp}${ext}`;
    const filepath = path.join(ATTACHMENTS_DIR, filename);

    // Save file
    await file.mv(filepath);

    console.log(`📎 Saved attachment: ${file.name} → ${filename}`);

    res.json({
      success: true,
      filepath,
      filename,
      originalName: file.name,
      size: file.size
    });
  } catch (error) {
    console.error('Error saving attachment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all backed up conversations
app.get('/api/backup/conversations', async (req, res) => {
  try {
    if (!existsSync(CONVERSATIONS_DIR)) {
      return res.json({ success: true, conversations: [] });
    }

    const files = await readdir(CONVERSATIONS_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const conversations = [];
    for (const file of jsonFiles) {
      const filepath = path.join(CONVERSATIONS_DIR, file);
      const data = await readFile(filepath, 'utf-8');
      const conv = JSON.parse(data);
      conversations.push({
        id: conv.id,
        title: conv.title,
        messagesCount: conv.messages.length,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        filepath: file
      });
    }

    // Sort by updatedAt
    conversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json({ success: true, conversations });
  } catch (error) {
    console.error('Error listing conversations:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete conversation backup
app.delete('/api/backup/conversation/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const filename = `conv_${id}.json`;
    const filepath = path.join(CONVERSATIONS_DIR, filename);

    if (existsSync(filepath)) {
      await unlink(filepath);
      console.log(`🗑️ Deleted backup: ${filename}`);
      res.json({ success: true, message: 'Backup deleted' });
    } else {
      res.status(404).json({ success: false, error: 'Backup not found' });
    }
  } catch (error) {
    console.error('Error deleting backup:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Backup all conversations at once (for initial backup)
app.post('/api/backup/backup-all', async (req, res) => {
  try {
    const { conversations } = req.body;

    if (!conversations || !Array.isArray(conversations)) {
      return res.status(400).json({ success: false, error: 'Invalid conversations array' });
    }

    // Check if backup is enabled
    let metadata = { enabled: false };
    if (existsSync(METADATA_FILE)) {
      const data = await readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(data);
    }

    if (!metadata.enabled) {
      return res.json({ success: true, skipped: true, message: 'Backup is disabled' });
    }

    await ensureBackupDirs();

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    // Save each conversation
    for (const conversation of conversations) {
      try {
        if (!conversation || !conversation.id) {
          failCount++;
          errors.push(`Invalid conversation: ${JSON.stringify(conversation)}`);
          continue;
        }

        const filename = `conv_${conversation.id}.json`;
        const filepath = path.join(CONVERSATIONS_DIR, filename);
        await writeFile(filepath, JSON.stringify(conversation, null, 2));
        successCount++;
        console.log(`💾 Backed up: ${conversation.title} (${conversation.id})`);
      } catch (error) {
        failCount++;
        errors.push(`Error saving ${conversation.id}: ${error.message}`);
      }
    }

    // Update metadata
    metadata.lastBackup = new Date().toISOString();
    metadata.totalConversations = (await readdir(CONVERSATIONS_DIR)).filter(f => f.endsWith('.json')).length;
    await writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));

    console.log(`📦 Bulk backup complete: ${successCount} success, ${failCount} failed`);

    res.json({
      success: true,
      successCount,
      failCount,
      total: conversations.length,
      errors: errors.length > 0 ? errors : undefined,
      message: `Backed up ${successCount} of ${conversations.length} conversations`
    });
  } catch (error) {
    console.error('Error in bulk backup:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================

app.listen(PORT, () => {
  console.log(`Command execution server running on http://localhost:${PORT}`);
  console.log('Ready to receive commands from Claude chatbot');
  console.log('🤖 Self-Improvement Mode: ENABLED');
});
