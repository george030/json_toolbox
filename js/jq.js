/**
 * JSON Dev ToolKit - JQ Query Module
 * Server-side jq execution via API
 * Author: George Ignatius, DevOps Engineer
 */

const JQ = {
  // API endpoint
  apiUrl: '/api/jq',

  // Ready state
  ready: false,
  version: null,

  // Query history
  history: [],
  maxHistory: 50,

  // Common jq examples for quick reference
  examples: [
    { query: '.', description: 'Identity - return entire JSON' },
    { query: '.[]', description: 'Iterate array elements' },
    { query: '.foo', description: 'Access property "foo"' },
    { query: '.foo.bar', description: 'Nested property access' },
    { query: '.foo[]', description: 'Iterate array in property' },
    { query: '.[0]', description: 'First array element' },
    { query: '.[-1]', description: 'Last array element' },
    { query: '.[2:5]', description: 'Array slice (index 2 to 4)' },
    { query: 'keys', description: 'Get object keys' },
    { query: 'length', description: 'Get length of array/string/object' },
    { query: 'type', description: 'Get type of value' },
    { query: '.[] | .name', description: 'Extract "name" from each element' },
    { query: 'map(.name)', description: 'Map to extract names' },
    { query: 'map(select(.age > 30))', description: 'Filter by condition' },
    { query: 'select(.active == true)', description: 'Select matching objects' },
    { query: 'sort_by(.name)', description: 'Sort array by property' },
    { query: 'group_by(.category)', description: 'Group by property' },
    { query: 'unique', description: 'Remove duplicates' },
    { query: 'flatten', description: 'Flatten nested arrays' },
    { query: 'reverse', description: 'Reverse array' },
    { query: 'first', description: 'First element' },
    { query: 'last', description: 'Last element' },
    { query: 'add', description: 'Sum numbers or concat arrays/strings' },
    { query: 'min', description: 'Minimum value' },
    { query: 'max', description: 'Maximum value' },
    { query: '{name, age}', description: 'Build object with selected keys' },
    { query: '[.[] | {name, age}]', description: 'Transform array elements' },
    { query: 'to_entries', description: 'Convert object to key-value pairs' },
    { query: 'from_entries', description: 'Convert key-value pairs to object' },
    { query: 'has("key")', description: 'Check if key exists' },
    { query: 'contains("text")', description: 'Check if contains value' },
    { query: 'split(",")', description: 'Split string by delimiter' },
    { query: 'join(",")', description: 'Join array with delimiter' },
    { query: 'ascii_downcase', description: 'Lowercase string' },
    { query: 'ascii_upcase', description: 'Uppercase string' },
    { query: 'ltrimstr("prefix")', description: 'Remove prefix' },
    { query: 'rtrimstr("suffix")', description: 'Remove suffix' },
    { query: 'gsub("old"; "new")', description: 'Replace all occurrences' },
    { query: 'test("regex")', description: 'Test regex match' },
    { query: '@base64', description: 'Encode to base64' },
    { query: '@base64d', description: 'Decode from base64' },
    { query: '@uri', description: 'URI encode' },
    { query: '@csv', description: 'Format as CSV' },
    { query: '@json', description: 'Format as JSON string' }
  ],

  /**
   * Initialize - check if jq API is available
   * @returns {Promise<boolean>}
   */
  async init() {
    if (this.ready) return true;

    try {
      const response = await fetch('/api/jq/version', {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        this.version = data.version;
        this.ready = true;
        Logger.info(`jq backend initialized: ${this.version}`);
        return true;
      }
    } catch (e) {
      console.error('Failed to connect to jq API:', e);
    }

    this.ready = false;
    Logger.error('jq API not available');
    return false;
  },

  /**
   * Run jq query on JSON data via API
   * @param {string|object} json - JSON data
   * @param {string} query - jq query string
   * @returns {Promise<{ok: boolean, result?: any, output?: string, error?: string}>}
   */
  async run(json, query) {
    // Ensure initialized
    if (!this.ready) {
      await this.init();
    }

    // Parse JSON if string
    let jsonData;
    if (typeof json === 'string') {
      try {
        jsonData = JSON.parse(json);
      } catch (e) {
        return { ok: false, error: `Invalid JSON: ${e.message}` };
      }
    } else {
      jsonData = json;
    }

    // Validate query
    if (!query || !query.trim()) {
      return { ok: false, error: 'Query is empty' };
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          json: jsonData,
          query: query.trim()
        })
      });

      const data = await response.json();

      if (data.ok) {
        // Add to history
        this.addToHistory(query);
        return {
          ok: true,
          result: data.result,
          output: data.output
        };
      } else {
        return {
          ok: false,
          error: data.error || 'Query failed'
        };
      }
    } catch (e) {
      return {
        ok: false,
        error: `API error: ${e.message}`
      };
    }
  },

  /**
   * Run jq query with options
   * @param {any} json - JSON data
   * @param {string} query - jq query
   * @param {string[]} options - jq options (raw, compact, sort-keys, tab)
   * @returns {Promise<{ok: boolean, output?: string, error?: string}>}
   */
  async runRaw(json, query, options = []) {
    if (!this.ready) await this.init();

    try {
      const response = await fetch('/api/jq/raw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json, query, options })
      });

      return await response.json();
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Add query to history
   * @param {string} query
   */
  addToHistory(query) {
    const index = this.history.indexOf(query);
    if (index > -1) {
      this.history.splice(index, 1);
    }
    this.history.unshift(query);
    if (this.history.length > this.maxHistory) {
      this.history = this.history.slice(0, this.maxHistory);
    }
    this.saveHistory();
  },

  /**
   * Get query history
   * @returns {string[]}
   */
  getHistory() {
    return [...this.history];
  },

  /**
   * Clear history
   */
  clearHistory() {
    this.history = [];
    this.saveHistory();
  },

  /**
   * Save history to localStorage
   */
  saveHistory() {
    try {
      localStorage.setItem('jsonToolbox_jqHistory', JSON.stringify(this.history));
    } catch (e) {
      // Ignore storage errors
    }
  },

  /**
   * Load history from localStorage
   */
  loadHistory() {
    try {
      const saved = localStorage.getItem('jsonToolbox_jqHistory');
      if (saved) {
        this.history = JSON.parse(saved);
      }
    } catch (e) {
      this.history = [];
    }
  },

  /**
   * Get examples list
   * @returns {Array<{query: string, description: string}>}
   */
  getExamples() {
    return [...this.examples];
  },

  /**
   * Render examples as HTML
   * @returns {string}
   */
  renderExamplesHtml() {
    return this.examples.map(ex => `
      <div class="jq-example" data-query="${Utils.escapeHtml(ex.query)}" 
           style="cursor:pointer;padding:4px 8px;border-radius:4px;display:flex;justify-content:space-between;gap:8px"
           onmouseover="this.style.background='rgba(255,255,255,0.05)'"
           onmouseout="this.style.background='transparent'">
        <code style="color:var(--color-primary)">${Utils.escapeHtml(ex.query)}</code>
        <span class="small" style="opacity:0.7">${Utils.escapeHtml(ex.description)}</span>
      </div>
    `).join('');
  },

  /**
   * Render history as HTML
   * @returns {string}
   */
  renderHistoryHtml() {
    if (this.history.length === 0) {
      return '<div class="small" style="opacity:0.5;padding:8px">No query history yet</div>';
    }

    return this.history.slice(0, 10).map(q => `
      <div class="jq-history-item" data-query="${Utils.escapeHtml(q)}"
           style="cursor:pointer;padding:4px 8px;border-radius:4px;font-family:var(--font-mono);font-size:12px"
           onmouseover="this.style.background='rgba(255,255,255,0.05)'"
           onmouseout="this.style.background='transparent'">
        ${Utils.escapeHtml(Utils.truncate(q, 50))}
      </div>
    `).join('');
  },

  /**
   * Check if jq is ready
   * @returns {boolean}
   */
  isReady() {
    return this.ready;
  },

  /**
   * Get jq version
   * @returns {string|null}
   */
  getVersion() {
    return this.version;
  }
};

// Load history on module load
JQ.loadHistory();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = JQ;
}
