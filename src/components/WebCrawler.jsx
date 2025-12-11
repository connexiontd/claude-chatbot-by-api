import React, { useState, useEffect } from 'react';
import {
  Globe,
  Play,
  Loader2,
  FileText,
  Download,
  Trash2,
  Eye,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import {
  crawlWebsite,
  getCrawlReports,
  getCrawlReport,
  deleteCrawlReport,
  downloadReportAsText,
  downloadReportAsJSON
} from '../services/webCrawler';
import '../styles/WebCrawler.css';

export default function WebCrawler({ onClose }) {
  const [url, setUrl] = useState('');
  const [maxDepth, setMaxDepth] = useState(2);
  const [isCrawling, setIsCrawling] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [viewMode, setViewMode] = useState('form'); // 'form', 'reports', 'detail'
  const [expandedPages, setExpandedPages] = useState(new Set());

  // Load reports on mount
  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const reportsList = await getCrawlReports();
      setReports(reportsList);
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  };

  const handleCrawl = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validate URL
    try {
      new URL(url);
    } catch {
      setError('Please enter a valid URL (including http:// or https://)');
      return;
    }

    // Validate depth
    if (maxDepth < 1 || maxDepth > 5) {
      setError('Max depth must be between 1 and 5');
      return;
    }

    setIsCrawling(true);

    try {
      const result = await crawlWebsite(url, maxDepth);
      setSuccess(`Successfully crawled ${result.stats.totalPages} pages!`);
      setUrl('');
      setMaxDepth(2);
      await loadReports();

      // Auto-switch to reports view after successful crawl
      setTimeout(() => {
        setViewMode('reports');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to crawl website');
    } finally {
      setIsCrawling(false);
    }
  };

  const handleViewReport = async (reportId) => {
    try {
      const report = await getCrawlReport(reportId);
      setSelectedReport(report);
      setViewMode('detail');
      setExpandedPages(new Set());
    } catch (err) {
      setError('Failed to load report: ' + err.message);
    }
  };

  const handleDeleteReport = async (reportId, e) => {
    e.stopPropagation();

    if (!confirm('Are you sure you want to delete this report?')) {
      return;
    }

    try {
      await deleteCrawlReport(reportId);
      await loadReports();
      setSuccess('Report deleted successfully');

      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
        setViewMode('reports');
      }
    } catch (err) {
      setError('Failed to delete report: ' + err.message);
    }
  };

  const togglePageExpansion = (index) => {
    const newExpanded = new Set(expandedPages);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedPages(newExpanded);
  };

  const renderForm = () => (
    <div className="webcrawler-form">
      <div className="webcrawler-header">
        <Globe size={24} />
        <h2>Web Crawler</h2>
      </div>

      <p className="webcrawler-description">
        Extract and organize content from any website. The crawler will stay within the domain
        and respect the maximum depth limit you set.
      </p>

      <form onSubmit={handleCrawl}>
        <div className="form-group">
          <label htmlFor="url">
            Website URL
            <span className="required">*</span>
          </label>
          <input
            type="text"
            id="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            disabled={isCrawling}
            required
          />
          <span className="form-help">
            Enter the starting URL. The crawler will only visit pages on this domain.
          </span>
        </div>

        <div className="form-group">
          <label htmlFor="maxDepth">
            Maximum Depth
            <span className="required">*</span>
          </label>
          <input
            type="number"
            id="maxDepth"
            value={maxDepth}
            onChange={(e) => setMaxDepth(parseInt(e.target.value))}
            min="1"
            max="5"
            disabled={isCrawling}
            required
          />
          <span className="form-help">
            How many levels deep to crawl (1-5). Higher values take longer.
          </span>
        </div>

        {error && (
          <div className="message error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="message success">
            <CheckCircle size={16} />
            <span>{success}</span>
          </div>
        )}

        <div className="button-group">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isCrawling}
          >
            {isCrawling ? (
              <>
                <Loader2 size={18} className="spinning" />
                <span>Crawling...</span>
              </>
            ) : (
              <>
                <Play size={18} />
                <span>Start Crawl</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setViewMode('reports')}
          >
            <FileText size={18} />
            <span>View Reports ({reports.length})</span>
          </button>
        </div>
      </form>
    </div>
  );

  const renderReports = () => (
    <div className="webcrawler-reports">
      <div className="webcrawler-header">
        <FileText size={24} />
        <h2>Crawl Reports</h2>
      </div>

      <div className="button-group">
        <button
          className="btn btn-secondary"
          onClick={() => setViewMode('form')}
        >
          Back to Crawler
        </button>
      </div>

      {reports.length === 0 ? (
        <div className="empty-state">
          <FileText size={48} />
          <p>No crawl reports yet</p>
          <p className="empty-help">Start a crawl to generate your first report</p>
        </div>
      ) : (
        <div className="reports-list">
          {reports.map((report) => (
            <div
              key={report.id}
              className="report-card"
              onClick={() => handleViewReport(report.id)}
            >
              <div className="report-icon">
                <Globe size={20} />
              </div>
              <div className="report-info">
                <h3>{report.url}</h3>
                <p className="report-domain">{report.baseDomain}</p>
                <div className="report-stats">
                  <span>{report.stats.totalPages} pages</span>
                  <span>•</span>
                  <span>Depth {report.maxDepth}</span>
                  <span>•</span>
                  <span>{new Date(report.timestamp).toLocaleString()}</span>
                </div>
              </div>
              <button
                className="btn-icon btn-danger"
                onClick={(e) => handleDeleteReport(report.id, e)}
                title="Delete report"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderReportDetail = () => {
    if (!selectedReport) return null;

    return (
      <div className="webcrawler-detail">
        <div className="webcrawler-header">
          <Eye size={24} />
          <h2>Report Details</h2>
        </div>

        <div className="button-group">
          <button
            className="btn btn-secondary"
            onClick={() => {
              setViewMode('reports');
              setSelectedReport(null);
            }}
          >
            Back to Reports
          </button>
          <button
            className="btn btn-primary btn-highlight"
            onClick={() => {
              window.location.href = `http://localhost:3001/api/crawl-reports/${selectedReport.id}/enriched-text`;
            }}
            title="Download enriched text with AI image analysis - Ready for AI projects"
          >
            <Download size={18} />
            <span>Download Enriched TXT (AI)</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => downloadReportAsText(selectedReport)}
          >
            <Download size={18} />
            <span>Download Basic TXT</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => downloadReportAsJSON(selectedReport)}
          >
            <Download size={18} />
            <span>Download JSON</span>
          </button>
        </div>

        <div className="report-metadata">
          <h3>{selectedReport.url}</h3>
          <p className="metadata-item">
            <strong>Domain:</strong> {selectedReport.baseDomain}
          </p>
          <p className="metadata-item">
            <strong>Max Depth:</strong> {selectedReport.maxDepth}
          </p>
          <p className="metadata-item">
            <strong>Timestamp:</strong> {new Date(selectedReport.timestamp).toLocaleString()}
          </p>
          <div className="stats-grid">
            <div className="stat-card">
              <CheckCircle size={20} />
              <div>
                <div className="stat-value">{selectedReport.stats.totalPages}</div>
                <div className="stat-label">Pages Crawled</div>
              </div>
            </div>
            <div className="stat-card">
              <Globe size={20} />
              <div>
                <div className="stat-value">{selectedReport.stats.totalUrls}</div>
                <div className="stat-label">URLs Visited</div>
              </div>
            </div>
            <div className="stat-card">
              <FileText size={20} />
              <div>
                <div className="stat-value">{selectedReport.stats.totalImages || 0}</div>
                <div className="stat-label">Images Found</div>
              </div>
            </div>
            {selectedReport.stats.imagesWithAI > 0 && (
              <div className="stat-card stat-highlight">
                <Eye size={20} />
                <div>
                  <div className="stat-value">{selectedReport.stats.imagesWithAI}</div>
                  <div className="stat-label">AI Analyzed</div>
                </div>
              </div>
            )}
            {selectedReport.stats.totalErrors > 0 && (
              <div className="stat-card">
                <XCircle size={20} />
                <div>
                  <div className="stat-value">{selectedReport.stats.totalErrors}</div>
                  <div className="stat-label">Errors</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pages-section">
          <h3>Crawled Pages</h3>
          <div className="pages-list">
            {selectedReport.pages.map((page, index) => (
              <div key={index} className="page-card">
                <div
                  className="page-header"
                  onClick={() => togglePageExpansion(index)}
                >
                  {expandedPages.has(index) ? (
                    <ChevronDown size={20} />
                  ) : (
                    <ChevronRight size={20} />
                  )}
                  <div className="page-header-info">
                    <h4>{page.title || 'Untitled'}</h4>
                    <p className="page-url">{page.url}</p>
                    <div className="page-meta">
                      <span className="depth-badge">Depth {page.depth}</span>
                      <span>{page.contentLength.toLocaleString()} chars</span>
                    </div>
                  </div>
                </div>

                {expandedPages.has(index) && (
                  <div className="page-content">
                    {page.description && (
                      <div className="page-description">
                        <strong>Description:</strong> {page.description}
                      </div>
                    )}
                    <div className="page-text">
                      <strong>Content:</strong>
                      <pre>{page.content.substring(0, 2000)}</pre>
                      {page.content.length > 2000 && (
                        <p className="content-truncated">
                          [Content truncated. Download full report to see all content.]
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {selectedReport.errors && selectedReport.errors.length > 0 && (
          <div className="errors-section">
            <h3>Errors</h3>
            <div className="errors-list">
              {selectedReport.errors.map((error, index) => (
                <div key={index} className="error-card">
                  <XCircle size={16} />
                  <div>
                    <p className="error-url">{error.url}</p>
                    <p className="error-message">{error.error}</p>
                    <span className="depth-badge">Depth {error.depth}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="webcrawler-container">
      {onClose && (
        <button className="close-button" onClick={onClose}>
          ×
        </button>
      )}

      {viewMode === 'form' && renderForm()}
      {viewMode === 'reports' && renderReports()}
      {viewMode === 'detail' && renderReportDetail()}
    </div>
  );
}
