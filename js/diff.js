/**
 * JSON Toolbox - Diff Module
 * JSON comparison and diff visualization
 */

const Diff = {
  // jsondiffpatch instance
  _instance: null,

  /**
   * Get or create jsondiffpatch instance
   * @returns {object} jsondiffpatch instance
   */
  getInstance() {
    if (this._instance) return this._instance;

    // Handle different versions of jsondiffpatch
    if (typeof jsondiffpatch !== 'undefined') {
      if (typeof jsondiffpatch.create === 'function') {
        // Version 0.5+ uses create()
        this._instance = jsondiffpatch.create();
      } else if (typeof jsondiffpatch.diff === 'function') {
        // Older versions have diff directly
        this._instance = jsondiffpatch;
      } else {
        // Try default export
        this._instance = jsondiffpatch.default || jsondiffpatch;
      }
    }
    return this._instance;
  },

  /**
   * Get formatters
   * @returns {object} formatters object
   */
  getFormatters() {
    if (typeof jsondiffpatch !== 'undefined') {
      return jsondiffpatch.formatters || 
             (jsondiffpatch.default && jsondiffpatch.default.formatters) ||
             {};
    }
    return {};
  },

  /**
   * Compare two JSON objects/strings
   * @param {string|object} left - Left side (original)
   * @param {string|object} right - Right side (modified)
   * @returns {{ ok: boolean, delta?: object, html?: string, stats?: object, error?: string }}
   */
  compare(left, right) {
    try {
      // Check if jsondiffpatch is available
      if (typeof jsondiffpatch === 'undefined') {
        return { ok: false, error: 'jsondiffpatch library not loaded. Please check your internet connection.' };
      }

      // Parse if strings
      const leftObj = typeof left === 'string' ? JSON.parse(left) : left;
      const rightObj = typeof right === 'string' ? JSON.parse(right) : right;

      // Get instance and compute diff
      const instance = this.getInstance();
      const delta = instance.diff(leftObj, rightObj);

      // Generate HTML visualization
      let html = '<div class="small">No differences found</div>';
      if (delta) {
        const formatters = this.getFormatters();
        if (formatters.html && formatters.html.format) {
          html = formatters.html.format(delta, leftObj);
        } else {
          // Fallback: show raw delta
          html = `<pre>${JSON.stringify(delta, null, 2)}</pre>`;
        }
      }

      // Get statistics
      const stats = this.getDiffStats(delta);

      return { ok: true, delta, html, stats };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Get diff statistics
   * @param {object} delta - jsondiffpatch delta object
   * @returns {object} Statistics
   */
  getDiffStats(delta) {
    if (!delta) {
      return { added: 0, removed: 0, modified: 0, unchanged: 0, total: 0 };
    }

    const stats = { added: 0, removed: 0, modified: 0 };

    const traverse = (d) => {
      if (!d || typeof d !== 'object') return;

      Object.keys(d).forEach(key => {
        const value = d[key];

        if (key === '_t') return; // Skip type marker

        if (Array.isArray(value)) {
          if (value.length === 1) {
            // Added
            stats.added++;
          } else if (value.length === 2) {
            // Modified
            stats.modified++;
          } else if (value.length === 3 && value[2] === 0) {
            // Removed
            stats.removed++;
          } else if (value.length === 3 && value[2] === 2) {
            // Text diff (modified)
            stats.modified++;
          } else if (value.length === 3 && value[2] === 3) {
            // Array move
            stats.modified++;
          }
        } else if (typeof value === 'object') {
          traverse(value);
        }
      });
    };

    traverse(delta);
    stats.total = stats.added + stats.removed + stats.modified;

    return stats;
  },

  /**
   * Get plain text diff
   * @param {object} delta - jsondiffpatch delta object
   * @param {object} left - Original object
   * @returns {string} Text representation
   */
  toText(delta, left) {
    if (!delta) return 'No differences';
    
    try {
      return jsondiffpatch.formatters.console.format(delta, left);
    } catch (e) {
      return `Error formatting diff: ${e.message}`;
    }
  },

  /**
   * Get annotated HTML diff
   * @param {object} delta - jsondiffpatch delta object
   * @param {object} left - Original object
   * @returns {string} Annotated HTML
   */
  toAnnotatedHtml(delta, left) {
    if (!delta) {
      return '<div class="diff-empty">No differences found</div>';
    }

    try {
      const html = jsondiffpatch.formatters.html.format(delta, left);
      return `
        <div class="diff-container">
          <div class="diff-legend">
            <span class="diff-added-legend">● Added</span>
            <span class="diff-removed-legend">● Removed</span>
            <span class="diff-modified-legend">● Modified</span>
          </div>
          ${html}
        </div>
      `;
    } catch (e) {
      return `<div class="diff-error">Error: ${Utils.escapeHtml(e.message)}</div>`;
    }
  },

  /**
   * Patch original with delta
   * @param {object} original - Original object
   * @param {object} delta - Delta to apply
   * @returns {{ ok: boolean, result?: object, error?: string }}
   */
  patch(original, delta) {
    try {
      const instance = this.getInstance();
      const result = instance.patch(Utils.deepClone(original), delta);
      return { ok: true, result };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Reverse a delta
   * @param {object} delta - Delta to reverse
   * @returns {object} Reversed delta
   */
  reverse(delta) {
    const instance = this.getInstance();
    return instance.reverse(delta);
  },

  /**
   * Unpatch - reverse the changes
   * @param {object} modified - Modified object
   * @param {object} delta - Delta that was applied
   * @returns {{ ok: boolean, result?: object, error?: string }}
   */
  unpatch(modified, delta) {
    try {
      const instance = this.getInstance();
      const result = instance.unpatch(Utils.deepClone(modified), delta);
      return { ok: true, result };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Get list of changed paths
   * @param {object} delta - Delta object
   * @param {string} [prefix=''] - Path prefix
   * @returns {Array<{path: string, type: string}>} List of changed paths
   */
  getChangedPaths(delta, prefix = '') {
    const changes = [];

    if (!delta || typeof delta !== 'object') return changes;

    Object.keys(delta).forEach(key => {
      if (key === '_t') return;

      const value = delta[key];
      const path = prefix ? `${prefix}.${key}` : key;

      if (Array.isArray(value)) {
        if (value.length === 1) {
          changes.push({ path, type: 'added' });
        } else if (value.length === 2) {
          changes.push({ path, type: 'modified' });
        } else if (value.length === 3 && value[2] === 0) {
          changes.push({ path, type: 'removed' });
        }
      } else if (typeof value === 'object') {
        changes.push(...this.getChangedPaths(value, path));
      }
    });

    return changes;
  },

  /**
   * Check if two JSON strings/objects are equal
   * @param {string|object} a - First value
   * @param {string|object} b - Second value
   * @returns {boolean}
   */
  isEqual(a, b) {
    try {
      const objA = typeof a === 'string' ? JSON.parse(a) : a;
      const objB = typeof b === 'string' ? JSON.parse(b) : b;
      return JSON.stringify(objA) === JSON.stringify(objB);
    } catch {
      return false;
    }
  },

  /**
   * Get value at path
   * @param {object} obj - Object to query
   * @param {string} path - Dot notation path
   * @returns {any} Value at path
   */
  getAtPath(obj, path) {
    return path.split('.').reduce((current, key) => {
      if (current === undefined || current === null) return undefined;
      // Handle array indices
      if (key.startsWith('[') && key.endsWith(']')) {
        const index = parseInt(key.slice(1, -1));
        return current[index];
      }
      return current[key];
    }, obj);
  },

  /**
   * Create a visual side-by-side comparison
   * @param {string|object} left - Left value
   * @param {string|object} right - Right value
   * @returns {{ ok: boolean, html?: string, error?: string }}
   */
  sideBySide(left, right) {
    try {
      const leftStr = typeof left === 'string' ? left : JSON.stringify(left, null, 2);
      const rightStr = typeof right === 'string' ? right : JSON.stringify(right, null, 2);

      const leftLines = leftStr.split('\n');
      const rightLines = rightStr.split('\n');
      const maxLines = Math.max(leftLines.length, rightLines.length);

      let html = '<div class="side-by-side-diff">';
      html += '<div class="side-left"><pre>';
      for (let i = 0; i < maxLines; i++) {
        const line = leftLines[i] || '';
        html += `<div class="line">${Utils.escapeHtml(line)}</div>`;
      }
      html += '</pre></div>';
      html += '<div class="side-right"><pre>';
      for (let i = 0; i < maxLines; i++) {
        const line = rightLines[i] || '';
        html += `<div class="line">${Utils.escapeHtml(line)}</div>`;
      }
      html += '</pre></div>';
      html += '</div>';

      return { ok: true, html };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Diff;
}

