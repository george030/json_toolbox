/**
 * JSON Toolbox - Utility Functions
 * Shared helper functions used across modules
 */

const Utils = {
  /**
   * Escape HTML entities to prevent XSS
   * @param {string} str - String to escape
   * @returns {string} Escaped string
   */
  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  /**
   * Get current ISO timestamp
   * @returns {string} ISO formatted timestamp
   */
  now() {
    return new Date().toISOString();
  },

  /**
   * Download text content as a file
   * @param {string} filename - Name of the file to download
   * @param {string} text - Content of the file
   * @param {string} [type='text/plain'] - MIME type
   */
  download(filename, text, type = 'text/plain') {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * Download JSON content as a file
   * @param {string} filename - Name of the file
   * @param {object} data - JSON data to download
   * @param {boolean} [pretty=true] - Whether to prettify the JSON
   */
  downloadJson(filename, data, pretty = true) {
    const text = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    this.download(filename, text, 'application/json');
  },

  /**
   * Copy text to clipboard
   * @param {string} text - Text to copy
   * @returns {Promise<boolean>} Success status
   */
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      return false;
    }
  },

  /**
   * Read text from clipboard
   * @returns {Promise<string|null>} Clipboard text or null
   */
  async readFromClipboard() {
    try {
      return await navigator.clipboard.readText();
    } catch (err) {
      console.error('Failed to read from clipboard:', err);
      return null;
    }
  },

  /**
   * Read file as text
   * @param {File} file - File object to read
   * @returns {Promise<string>} File contents
   */
  readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  },

  /**
   * Debounce function execution
   * @param {Function} func - Function to debounce
   * @param {number} wait - Wait time in ms
   * @returns {Function} Debounced function
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Throttle function execution
   * @param {Function} func - Function to throttle
   * @param {number} limit - Time limit in ms
   * @returns {Function} Throttled function
   */
  throttle(func, limit) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  },

  /**
   * Format bytes to human readable string
   * @param {number} bytes - Bytes to format
   * @param {number} [decimals=2] - Decimal places
   * @returns {string} Formatted string
   */
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  },

  /**
   * Generate a unique ID
   * @param {string} [prefix=''] - Optional prefix
   * @returns {string} Unique ID
   */
  generateId(prefix = '') {
    return prefix + Math.random().toString(36).substring(2, 11);
  },

  /**
   * Deep clone an object
   * @param {object} obj - Object to clone
   * @returns {object} Cloned object
   */
  deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  },

  /**
   * Check if string is valid JSON
   * @param {string} str - String to validate
   * @returns {boolean} Whether string is valid JSON
   */
  isValidJson(str) {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Parse JSON safely with error info
   * @param {string} str - JSON string to parse
   * @returns {{ ok: boolean, value?: any, error?: string }} Parse result
   */
  safeJsonParse(str) {
    try {
      return { ok: true, value: JSON.parse(str) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Get nested value from object using dot notation
   * @param {object} obj - Source object
   * @param {string} path - Dot notation path (e.g., 'user.name')
   * @param {*} [defaultValue] - Default value if not found
   * @returns {*} Value at path or default
   */
  getNestedValue(obj, path, defaultValue = undefined) {
    const keys = path.split('.');
    let result = obj;
    for (const key of keys) {
      if (result == null) return defaultValue;
      result = result[key];
    }
    return result !== undefined ? result : defaultValue;
  },

  /**
   * Truncate string to specified length
   * @param {string} str - String to truncate
   * @param {number} length - Max length
   * @param {string} [suffix='...'] - Suffix to append
   * @returns {string} Truncated string
   */
  truncate(str, length, suffix = '...') {
    if (str.length <= length) return str;
    return str.substring(0, length - suffix.length) + suffix;
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
}

