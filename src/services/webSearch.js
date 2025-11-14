/**
 * Web Search Service using local computer capabilities
 * Uses DuckDuckGo HTML scraping (no API key needed)
 */

import { logger } from './logger';

export class WebSearchService {
  constructor() {
    this.baseURL = 'http://localhost:3001';
  }

  /**
   * Search the web using DuckDuckGo
   */
  async search(query, options = {}) {
    try {
      const { maxResults = 10 } = options;

      logger.info('WEB_SEARCH_SERVICE', 'Sending search request to server', { query, maxResults, baseURL: this.baseURL });

      const response = await fetch(`${this.baseURL}/api/web-search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          maxResults
        }),
      });

      logger.info('WEB_SEARCH_SERVICE', 'Received response from server', { status: response.status, ok: response.ok });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('WEB_SEARCH_SERVICE', 'Server returned error', { status: response.status, error: errorText });
        throw new Error(`Web search failed: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      logger.info('WEB_SEARCH_SERVICE', 'Search completed successfully', { resultCount: data.results?.length || 0 });
      return data.results;
    } catch (error) {
      logger.error('WEB_SEARCH_SERVICE', 'Web search error', error);
      console.error('Web Search Error:', error);
      throw error;
    }
  }

  /**
   * Fetch and extract content from a URL
   */
  async fetchURL(url) {
    try {
      logger.info('WEB_SEARCH_SERVICE', 'Fetching URL content', { url });

      const response = await fetch(`${this.baseURL}/api/fetch-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      logger.info('WEB_SEARCH_SERVICE', 'Fetch URL response received', { status: response.status, ok: response.ok });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('WEB_SEARCH_SERVICE', 'URL fetch failed', { status: response.status, error: errorText });
        throw new Error(`URL fetch failed: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      logger.info('WEB_SEARCH_SERVICE', 'URL content fetched successfully', {
        contentLength: data.content?.length || 0,
        title: data.title
      });
      return data.content;
    } catch (error) {
      logger.error('WEB_SEARCH_SERVICE', 'URL fetch error', error);
      console.error('URL Fetch Error:', error);
      throw error;
    }
  }

  /**
   * Search and summarize results
   */
  async searchAndSummarize(query, claudeService, maxResults = 5) {
    try {
      const results = await this.search(query, { maxResults });

      // Format results for Claude
      const resultsText = results.map((r, i) =>
        `${i + 1}. ${r.title}\n   URL: ${r.url}\n   Snippet: ${r.snippet}\n`
      ).join('\n');

      const prompt = `I searched the web for "${query}". Here are the results:\n\n${resultsText}\n\nPlease provide a comprehensive summary of these search results.`;

      // Get summary from Claude
      const messages = [{ role: 'user', content: prompt }];
      const summary = await claudeService.sendMessage(messages);

      return {
        query,
        results,
        summary
      };
    } catch (error) {
      console.error('Search and Summarize Error:', error);
      throw error;
    }
  }
}
