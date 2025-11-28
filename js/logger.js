/**
 * JSON Dev ToolKit - Logger Module
 * Client-side logging with browser and IP details
 * Author: George Ignatius, DevOps Engineer
 */

const Logger = {
  // Log storage
  logs: [],
  
  // Configuration
  config: {
    maxLogs: 1000,
    autoLog: true,
    includeClientInfo: true
  },

  /**
   * Add a log entry
   * @param {string} level - Log level (info, warn, error)
   * @param {string} msg - Log message
   * @param {object} [meta] - Additional metadata
   */
  log(level, msg, meta = null) {
    const entry = {
      id: Utils.generateId('log_'),
      ts: Utils.now(),
      level,
      msg,
      meta,
      client: this.config.includeClientInfo && ClientInfo.isFetched() 
        ? ClientInfo.getSummary() 
        : null
    };

    this.logs.unshift(entry);

    // Trim logs if exceeding max
    if (this.logs.length > this.config.maxLogs) {
      this.logs = this.logs.slice(0, this.config.maxLogs);
    }

    this.render();
    return entry;
  },

  /**
   * Log info message
   * @param {string} msg - Message
   * @param {object} [meta] - Metadata
   */
  info(msg, meta) {
    return this.log('info', msg, meta);
  },

  /**
   * Log warning message
   * @param {string} msg - Message
   * @param {object} [meta] - Metadata
   */
  warn(msg, meta) {
    return this.log('warn', msg, meta);
  },

  /**
   * Log error message
   * @param {string} msg - Message
   * @param {object} [meta] - Metadata
   */
  error(msg, meta) {
    return this.log('error', msg, meta);
  },

  /**
   * Clear all logs
   */
  clear() {
    this.logs = [];
    this.render();
    this.info('Logs cleared');
  },

  /**
   * Get all logs
   * @returns {Array} Array of log entries
   */
  getAll() {
    return [...this.logs];
  },

  /**
   * Get logs by level
   * @param {string} level - Log level to filter
   * @returns {Array} Filtered logs
   */
  getByLevel(level) {
    return this.logs.filter(l => l.level === level);
  },

  /**
   * Search logs
   * @param {string} query - Search query
   * @returns {Array} Matching logs
   */
  search(query) {
    const q = query.toLowerCase();
    return this.logs.filter(l => 
      l.msg.toLowerCase().includes(q) ||
      (l.meta && JSON.stringify(l.meta).toLowerCase().includes(q))
    );
  },

  /**
   * Render logs to the DOM
   */
  render() {
    const el = document.getElementById('logs');
    if (!el) return;

    if (this.logs.length === 0) {
      el.textContent = 'No logs yet.';
      return;
    }

    el.innerHTML = this.logs.map(l => {
      const color = l.level === 'error' ? 'var(--log-error)' 
                  : l.level === 'warn' ? 'var(--log-warn)' 
                  : 'var(--log-info)';
      
      const clientTag = l.client 
        ? `<span style="opacity:0.6;font-size:10px;margin-left:8px">[${l.client.ip || '?'} • ${l.client.browser || '?'}]</span>` 
        : '';

      return `
        <div class="log-entry">
          <div class="log-timestamp">
            ${l.ts} • <b class="log-level" style="color:${color}">${l.level.toUpperCase()}</b>${clientTag}
          </div>
          <div class="log-message">${Utils.escapeHtml(String(l.msg))}</div>
          ${l.meta ? `<div class="log-meta">${Utils.escapeHtml(JSON.stringify(l.meta))}</div>` : ''}
        </div>
      `;
    }).join('');
  },

  /**
   * Download logs as text file
   */
  download() {
    const header = ClientInfo.isFetched() 
      ? `=== JSON Toolbox Logs ===
Generated: ${Utils.now()}

${ClientInfo.getFullReport()}

--- Activity Log ---
`
      : `=== JSON Toolbox Logs ===
Generated: ${Utils.now()}

--- Activity Log ---
`;

    const logContent = this.logs.map(l => {
      const clientStr = l.client ? ` [${l.client.ip}|${l.client.browser}]` : '';
      return `${l.ts} [${l.level.toUpperCase()}]${clientStr} ${l.msg}${l.meta ? ' ' + JSON.stringify(l.meta) : ''}`;
    }).join('\n');

    Utils.download('json-toolbox-logs.txt', header + logContent);
    this.info('Logs downloaded');
  },

  /**
   * Export logs as JSON
   * @returns {string} JSON string of logs
   */
  exportJson() {
    return JSON.stringify({
      exportDate: Utils.now(),
      clientInfo: ClientInfo.isFetched() ? ClientInfo.getData() : null,
      logs: this.logs
    }, null, 2);
  },

  /**
   * Download logs as JSON
   */
  downloadJson() {
    Utils.download('json-toolbox-logs.json', this.exportJson(), 'application/json');
    this.info('Logs exported as JSON');
  },

  /**
   * Get log statistics
   * @returns {object} Statistics object
   */
  getStats() {
    return {
      total: this.logs.length,
      info: this.logs.filter(l => l.level === 'info').length,
      warn: this.logs.filter(l => l.level === 'warn').length,
      error: this.logs.filter(l => l.level === 'error').length,
      oldest: this.logs.length > 0 ? this.logs[this.logs.length - 1].ts : null,
      newest: this.logs.length > 0 ? this.logs[0].ts : null
    };
  },

  /**
   * Configure logger
   * @param {object} options - Configuration options
   */
  configure(options) {
    this.config = { ...this.config, ...options };
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Logger;
}

