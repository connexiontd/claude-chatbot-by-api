// Web Crawler Service
// Handles crawling websites with depth limit and domain restrictions

const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Start a website crawl
 * @param {string} url - The starting URL to crawl
 * @param {number} maxDepth - Maximum depth to crawl (default: 2)
 * @returns {Promise<Object>} Crawl result with reportId
 */
export async function crawlWebsite(url, maxDepth = 2) {
  try {
    // Get Claude API key from localStorage (configured in Settings)
    const claudeApiKey = localStorage.getItem('claudeApiKey');

    const response = await fetch(`${API_BASE_URL}/crawl-website`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        maxDepth,
        claudeApiKey // Send API key to backend for image analysis
      }),
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Crawl failed');
    }

    return result;
  } catch (error) {
    console.error('Web crawl error:', error);
    throw error;
  }
}

/**
 * Get all crawl reports (summary)
 * @returns {Promise<Array>} List of crawl report summaries
 */
export async function getCrawlReports() {
  try {
    const response = await fetch(`${API_BASE_URL}/crawl-reports`);
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch reports');
    }

    return result.reports || [];
  } catch (error) {
    console.error('Error fetching crawl reports:', error);
    throw error;
  }
}

/**
 * Get a specific crawl report with full content
 * @param {string} reportId - The report ID
 * @returns {Promise<Object>} Full crawl report
 */
export async function getCrawlReport(reportId) {
  try {
    const response = await fetch(`${API_BASE_URL}/crawl-reports/${reportId}`);
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Failed to fetch report');
    }

    return result.report;
  } catch (error) {
    console.error('Error fetching crawl report:', error);
    throw error;
  }
}

/**
 * Delete a crawl report
 * @param {string} reportId - The report ID to delete
 * @returns {Promise<Object>} Deletion result
 */
export async function deleteCrawlReport(reportId) {
  try {
    const response = await fetch(`${API_BASE_URL}/crawl-reports/${reportId}`, {
      method: 'DELETE',
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Failed to delete report');
    }

    return result;
  } catch (error) {
    console.error('Error deleting crawl report:', error);
    throw error;
  }
}

/**
 * Export crawl report to text file
 * @param {Object} report - The crawl report
 * @returns {string} Formatted text content
 */
export function exportReportToText(report) {
  let text = '';

  // Header
  text += '='.repeat(80) + '\n';
  text += 'WEB CRAWL REPORT\n';
  text += '='.repeat(80) + '\n\n';

  // Metadata
  text += `URL: ${report.url}\n`;
  text += `Domain: ${report.baseDomain}\n`;
  text += `Max Depth: ${report.maxDepth}\n`;
  text += `Timestamp: ${new Date(report.timestamp).toLocaleString()}\n`;
  text += `\n`;

  // Statistics
  text += 'STATISTICS\n';
  text += '-'.repeat(80) + '\n';
  text += `Total Pages Crawled: ${report.stats.totalPages}\n`;
  text += `Total Errors: ${report.stats.totalErrors}\n`;
  text += `Total URLs Visited: ${report.stats.totalUrls}\n`;
  text += `\n\n`;

  // Pages
  text += 'CRAWLED PAGES\n';
  text += '='.repeat(80) + '\n\n';

  report.pages.forEach((page, index) => {
    text += `${index + 1}. ${page.title || 'Untitled'}\n`;
    text += '-'.repeat(80) + '\n';
    text += `URL: ${page.url}\n`;
    text += `Depth: ${page.depth}\n`;
    if (page.description) {
      text += `Description: ${page.description}\n`;
    }
    text += `Content Length: ${page.contentLength} characters\n`;
    text += `\n`;
    text += 'CONTENT:\n';
    text += page.content.substring(0, 5000); // First 5000 chars per page
    if (page.content.length > 5000) {
      text += '\n\n[Content truncated...]\n';
    }
    text += `\n\n`;
  });

  // Errors
  if (report.errors && report.errors.length > 0) {
    text += '\n\n';
    text += 'ERRORS\n';
    text += '='.repeat(80) + '\n\n';

    report.errors.forEach((error, index) => {
      text += `${index + 1}. ${error.url}\n`;
      text += `   Depth: ${error.depth}\n`;
      text += `   Error: ${error.error}\n\n`;
    });
  }

  text += '\n';
  text += '='.repeat(80) + '\n';
  text += 'END OF REPORT\n';
  text += '='.repeat(80) + '\n';

  return text;
}

/**
 * Download report as text file
 * @param {Object} report - The crawl report
 */
export function downloadReportAsText(report) {
  const text = exportReportToText(report);
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.id}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download report as JSON file
 * @param {Object} report - The crawl report
 */
export function downloadReportAsJSON(report) {
  const json = JSON.stringify(report, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
