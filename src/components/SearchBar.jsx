import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import '../styles/SearchBar.css';

const SearchBar = ({ isOpen, onClose, messages, onResultClick }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setCurrentIndex(-1);
      return;
    }

    // Search through messages
    const searchResults = [];
    const lowerQuery = query.toLowerCase();

    messages.forEach((message, messageIndex) => {
      const content = typeof message.content === 'string'
        ? message.content
        : message.content[0]?.text || '';

      if (content.toLowerCase().includes(lowerQuery)) {
        // Find all occurrences in this message
        const lines = content.split('\n');
        lines.forEach((line, lineIndex) => {
          if (line.toLowerCase().includes(lowerQuery)) {
            searchResults.push({
              messageIndex,
              line: line.trim(),
              role: message.role,
              lineIndex
            });
          }
        });
      }
    });

    setResults(searchResults);
    setCurrentIndex(searchResults.length > 0 ? 0 : -1);
  }, [query, messages]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        // Previous result
        handlePrevious();
      } else {
        // Next result
        handleNext();
      }
    }
  };

  const handleNext = () => {
    if (results.length === 0) return;
    const nextIndex = (currentIndex + 1) % results.length;
    setCurrentIndex(nextIndex);
    onResultClick(results[nextIndex].messageIndex);
  };

  const handlePrevious = () => {
    if (results.length === 0) return;
    const prevIndex = currentIndex - 1 < 0 ? results.length - 1 : currentIndex - 1;
    setCurrentIndex(prevIndex);
    onResultClick(results[prevIndex].messageIndex);
  };

  if (!isOpen) return null;

  return (
    <div className="search-bar-overlay">
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search in conversation... (Enter for next, Shift+Enter for previous)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          {query && (
            <div className="search-results-count">
              {results.length > 0 ? `${currentIndex + 1} / ${results.length}` : 'No results'}
            </div>
          )}
          <button className="search-close-btn" onClick={onClose} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>

        {/* Navigation buttons */}
        {results.length > 0 && (
          <div className="search-navigation">
            <button
              className="search-nav-btn"
              onClick={handlePrevious}
              title="Previous (Shift+Enter)"
            >
              ↑
            </button>
            <button
              className="search-nav-btn"
              onClick={handleNext}
              title="Next (Enter)"
            >
              ↓
            </button>
          </div>
        )}

        {/* Results preview */}
        {results.length > 0 && currentIndex >= 0 && (
          <div className="search-preview">
            <div className="search-preview-role">
              {results[currentIndex].role === 'user' ? 'You' : 'Claude'}
            </div>
            <div className="search-preview-text">
              {results[currentIndex].line}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
