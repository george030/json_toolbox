/**
 * JSON Toolbox - Editor Module
 * Ace editor setup, configuration, and helpers
 */

const Editor = {
  // Ace editor instance
  instance: null,

  // Configuration
  config: {
    theme: 'ace/theme/monokai',
    lightTheme: 'ace/theme/chrome',
    mode: 'ace/mode/json',
    fontSize: 13,
    tabSize: 2,
    showPrintMargin: false,
    enableBasicAutocompletion: true,
    enableSnippets: true,
    enableLiveAutocompletion: true
  },

  /**
   * Initialize Ace editor
   * @param {string|HTMLElement} container - Container element or ID
   * @returns {object} Ace editor instance
   */
  init(container) {
    const element = typeof container === 'string' 
      ? document.getElementById(container) 
      : container;

    if (!element) {
      console.error('Editor container not found');
      return null;
    }

    this.instance = ace.edit(element);
    this.instance.setTheme(this.config.theme);
    this.instance.session.setMode(this.config.mode);
    this.instance.setOptions({
      enableBasicAutocompletion: this.config.enableBasicAutocompletion,
      enableSnippets: this.config.enableSnippets,
      enableLiveAutocompletion: this.config.enableLiveAutocompletion,
      fontSize: this.config.fontSize
    });
    this.instance.session.setUseWorker(true);
    this.instance.setShowPrintMargin(this.config.showPrintMargin);
    this.instance.session.setTabSize(this.config.tabSize);

    // Set initial sample content
    const sample = JSON.stringify({
      name: "George",
      age: 34,
      email: "g@example.com",
      roles: ["dev", "admin"]
    }, null, 2);
    this.instance.session.setValue(sample);

    return this.instance;
  },

  /**
   * Get editor content
   * @returns {string} Editor content
   */
  getValue() {
    return this.instance ? this.instance.getValue() : '';
  },

  /**
   * Set editor content
   * @param {string} value - Content to set
   * @param {number} [cursorPos=-1] - Cursor position (-1 for start)
   */
  setValue(value, cursorPos = -1) {
    if (this.instance) {
      this.instance.setValue(value, cursorPos);
    }
  },

  /**
   * Clear editor content
   */
  clear() {
    this.setValue('', -1);
  },

  /**
   * Prettify JSON content
   * @returns {{ ok: boolean, error?: string }}
   */
  prettify() {
    try {
      const value = JSON.parse(this.getValue());
      this.setValue(JSON.stringify(value, null, 2), -1);
      this.clearAnnotations();
      return { ok: true };
    } catch (e) {
      this.annotateError(e);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Minify JSON content
   * @returns {{ ok: boolean, error?: string }}
   */
  minify() {
    try {
      const value = JSON.parse(this.getValue());
      this.setValue(JSON.stringify(value), -1);
      this.clearAnnotations();
      return { ok: true };
    } catch (e) {
      this.annotateError(e);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Auto format (toggle between pretty and minified)
   * @returns {{ ok: boolean, error?: string }}
   */
  autoFormat() {
    const content = this.getValue();
    if (!content.includes('\n')) {
      return this.prettify();
    } else {
      return this.minify();
    }
  },

  /**
   * Validate JSON syntax
   * @returns {{ ok: boolean, value?: any, error?: string }}
   */
  validate() {
    try {
      const value = JSON.parse(this.getValue());
      this.clearAnnotations();
      return { ok: true, value };
    } catch (e) {
      this.annotateError(e);
      return { ok: false, error: e.message };
    }
  },

  /**
   * Annotate error in editor
   * @param {Error|string} err - Error to annotate
   */
  annotateError(err) {
    if (!this.instance) return;

    const msg = String(err.message || err || 'Unknown error');
    const posMatch = msg.match(/at position (\d+)/);
    
    if (posMatch) {
      const pos = parseInt(posMatch[1]);
      const text = this.getValue();
      const sub = text.slice(0, pos);
      const row = sub.split('\n').length - 1;
      const col = pos - sub.lastIndexOf('\n') - 1;
      
      this.instance.session.setAnnotations([{
        row,
        column: col,
        text: msg,
        type: 'error'
      }]);
    } else {
      // Fallback: annotate first line
      this.instance.session.setAnnotations([{
        row: 0,
        column: 0,
        text: msg,
        type: 'error'
      }]);
    }
  },

  /**
   * Clear all annotations
   */
  clearAnnotations() {
    if (this.instance) {
      this.instance.session.clearAnnotations();
    }
  },

  /**
   * Add warning annotation
   * @param {number} row - Line number (0-indexed)
   * @param {string} message - Warning message
   */
  annotateWarning(row, message) {
    if (!this.instance) return;
    
    const current = this.instance.session.getAnnotations();
    current.push({
      row,
      column: 0,
      text: message,
      type: 'warning'
    });
    this.instance.session.setAnnotations(current);
  },

  /**
   * Set theme
   * @param {boolean} isDark - Whether to use dark theme
   */
  setTheme(isDark) {
    if (this.instance) {
      this.instance.setTheme(isDark ? this.config.theme : this.config.lightTheme);
    }
  },

  /**
   * Toggle line numbers
   * @param {boolean} show - Whether to show line numbers
   */
  setShowLineNumbers(show) {
    if (this.instance) {
      this.instance.renderer.setShowGutter(show);
    }
  },

  /**
   * Set font size
   * @param {number} size - Font size in pixels
   */
  setFontSize(size) {
    if (this.instance) {
      this.instance.setFontSize(size);
    }
  },

  /**
   * Focus the editor
   */
  focus() {
    if (this.instance) {
      this.instance.focus();
    }
  },

  /**
   * Get cursor position
   * @returns {{ row: number, column: number }}
   */
  getCursorPosition() {
    return this.instance ? this.instance.getCursorPosition() : { row: 0, column: 0 };
  },

  /**
   * Go to specific line
   * @param {number} line - Line number (1-indexed)
   */
  goToLine(line) {
    if (this.instance) {
      this.instance.gotoLine(line, 0, true);
    }
  },

  /**
   * Get selection text
   * @returns {string}
   */
  getSelection() {
    return this.instance ? this.instance.getSelectedText() : '';
  },

  /**
   * Insert text at cursor
   * @param {string} text - Text to insert
   */
  insert(text) {
    if (this.instance) {
      this.instance.insert(text);
    }
  },

  /**
   * Find and select text
   * @param {string} needle - Text to find
   * @param {object} [options] - Search options
   */
  find(needle, options = {}) {
    if (this.instance) {
      this.instance.find(needle, {
        backwards: false,
        wrap: true,
        caseSensitive: false,
        wholeWord: false,
        regExp: false,
        ...options
      });
    }
  },

  /**
   * Replace text
   * @param {string} replacement - Replacement text
   */
  replace(replacement) {
    if (this.instance) {
      this.instance.replace(replacement);
    }
  },

  /**
   * Replace all occurrences
   * @param {string} needle - Text to find
   * @param {string} replacement - Replacement text
   */
  replaceAll(needle, replacement) {
    if (this.instance) {
      this.instance.replaceAll(replacement);
    }
  },

  /**
   * Undo last action
   */
  undo() {
    if (this.instance) {
      this.instance.undo();
    }
  },

  /**
   * Redo last undone action
   */
  redo() {
    if (this.instance) {
      this.instance.redo();
    }
  },

  /**
   * Get editor statistics
   * @returns {object} Stats object
   */
  getStats() {
    const content = this.getValue();
    const lines = content.split('\n');
    
    return {
      lines: lines.length,
      characters: content.length,
      bytes: new Blob([content]).size,
      bytesFormatted: Utils.formatBytes(new Blob([content]).size)
    };
  },

  /**
   * Register change listener
   * @param {Function} callback - Callback function
   */
  onChange(callback) {
    if (this.instance) {
      this.instance.session.on('change', callback);
    }
  },

  /**
   * Get Ace instance for advanced operations
   * @returns {object} Ace editor instance
   */
  getInstance() {
    return this.instance;
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Editor;
}

