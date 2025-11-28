/**
 * JSON Toolbox - Keyboard Shortcuts Module
 * Global keyboard shortcuts and bindings
 */

const Shortcuts = {
  // Registered shortcuts
  shortcuts: [],

  // Configuration
  config: {
    enabled: true,
    showHints: true
  },

  /**
   * Initialize keyboard shortcuts
   */
  init() {
    window.addEventListener('keydown', this.handleKeyDown.bind(this));
    this.registerDefaults();
    Logger.info('Keyboard shortcuts initialized');
  },

  /**
   * Handle keydown events
   * @param {KeyboardEvent} e - Keyboard event
   */
  handleKeyDown(e) {
    if (!this.config.enabled) return;

    // Skip if typing in input/textarea (unless it's the editor)
    const target = e.target;
    if (target.tagName === 'INPUT' || 
        (target.tagName === 'TEXTAREA' && !target.closest('.ace_editor'))) {
      return;
    }

    const shortcut = this.findShortcut(e);
    if (shortcut) {
      e.preventDefault();
      shortcut.handler(e);
      if (shortcut.log) {
        Logger.info(`Keyboard: ${shortcut.description}`);
      }
    }
  },

  /**
   * Find matching shortcut
   * @param {KeyboardEvent} e - Keyboard event
   * @returns {object|null} Matching shortcut or null
   */
  findShortcut(e) {
    return this.shortcuts.find(s => {
      const modMatch = (
        (s.ctrl === undefined || s.ctrl === (e.ctrlKey || e.metaKey)) &&
        (s.shift === undefined || s.shift === e.shiftKey) &&
        (s.alt === undefined || s.alt === e.altKey)
      );
      const keyMatch = s.key.toLowerCase() === e.key.toLowerCase();
      return modMatch && keyMatch;
    });
  },

  /**
   * Register a keyboard shortcut
   * @param {object} shortcut - Shortcut definition
   */
  register(shortcut) {
    const existing = this.shortcuts.findIndex(s => 
      s.key === shortcut.key && 
      s.ctrl === shortcut.ctrl && 
      s.shift === shortcut.shift && 
      s.alt === shortcut.alt
    );

    if (existing >= 0) {
      this.shortcuts[existing] = shortcut;
    } else {
      this.shortcuts.push(shortcut);
    }
  },

  /**
   * Unregister a shortcut
   * @param {string} key - Key to unregister
   * @param {object} [modifiers] - Modifier keys
   */
  unregister(key, modifiers = {}) {
    this.shortcuts = this.shortcuts.filter(s => 
      !(s.key === key && 
        s.ctrl === modifiers.ctrl && 
        s.shift === modifiers.shift && 
        s.alt === modifiers.alt)
    );
  },

  /**
   * Register default shortcuts
   */
  registerDefaults() {
    // Save
    this.register({
      key: 's',
      ctrl: true,
      description: 'Save (Ctrl+S)',
      log: true,
      handler: () => {
        document.getElementById('saveFile')?.click();
      }
    });

    // Prettify
    this.register({
      key: 'f',
      ctrl: true,
      shift: true,
      description: 'Prettify (Ctrl+Shift+F)',
      log: true,
      handler: () => {
        document.getElementById('prettify')?.click();
      }
    });

    // Minify
    this.register({
      key: 'b',
      ctrl: true,
      description: 'Minify (Ctrl+B)',
      log: true,
      handler: () => {
        document.getElementById('minify')?.click();
      }
    });

    // Validate
    this.register({
      key: 'Enter',
      ctrl: true,
      description: 'Validate (Ctrl+Enter)',
      log: true,
      handler: () => {
        document.getElementById('validateBtn')?.click();
      }
    });

    // Open file
    this.register({
      key: 'o',
      ctrl: true,
      description: 'Open file (Ctrl+O)',
      log: true,
      handler: () => {
        document.getElementById('openFile')?.click();
      }
    });

    // Copy
    this.register({
      key: 'c',
      ctrl: true,
      shift: true,
      description: 'Copy all (Ctrl+Shift+C)',
      log: true,
      handler: () => {
        document.getElementById('copyBtn')?.click();
      }
    });

    // Clear
    this.register({
      key: 'Delete',
      ctrl: true,
      description: 'Clear editor (Ctrl+Delete)',
      log: true,
      handler: () => {
        document.getElementById('clearBtn')?.click();
      }
    });

    // Toggle dark mode
    this.register({
      key: 'd',
      ctrl: true,
      shift: true,
      description: 'Toggle dark mode (Ctrl+Shift+D)',
      log: true,
      handler: () => {
        document.getElementById('darkToggle')?.click();
      }
    });

    // Show help
    this.register({
      key: '?',
      shift: true,
      description: 'Show shortcuts (Shift+?)',
      log: false,
      handler: () => {
        this.showHelp();
      }
    });

    // Escape to focus editor
    this.register({
      key: 'Escape',
      description: 'Focus editor (Escape)',
      log: false,
      handler: () => {
        Editor.focus();
      }
    });

    // Schema validation
    this.register({
      key: 'e',
      ctrl: true,
      shift: true,
      description: 'Schema validate (Ctrl+Shift+E)',
      log: true,
      handler: () => {
        document.getElementById('schemaValidateBtn')?.click();
      }
    });

    // Tab navigation
    this.register({
      key: '1',
      alt: true,
      description: 'Editor tab (Alt+1)',
      handler: () => this.switchTab('editor')
    });

    this.register({
      key: '2',
      alt: true,
      description: 'jq Query tab (Alt+2)',
      handler: () => this.switchTab('jq')
    });

    this.register({
      key: '3',
      alt: true,
      description: 'Schema tab (Alt+3)',
      handler: () => this.switchTab('schema')
    });

    this.register({
      key: '4',
      alt: true,
      description: 'Diff tab (Alt+4)',
      handler: () => this.switchTab('diff')
    });

    this.register({
      key: '5',
      alt: true,
      description: 'Converters tab (Alt+5)',
      handler: () => this.switchTab('convert')
    });

    this.register({
      key: '6',
      alt: true,
      description: 'Logs tab (Alt+6)',
      handler: () => this.switchTab('logs')
    });

    // jq specific shortcut
    this.register({
      key: 'j',
      ctrl: true,
      shift: true,
      description: 'Run jq query (Ctrl+Shift+J)',
      log: true,
      handler: () => {
        document.getElementById('runJqBtn')?.click();
      }
    });
  },

  /**
   * Switch to a tab
   * @param {string} tabName - Tab name
   */
  switchTab(tabName) {
    const btn = document.querySelector(`[data-tab="${tabName}"]`);
    if (btn) btn.click();
  },

  /**
   * Show shortcuts help dialog
   */
  showHelp() {
    const shortcuts = this.shortcuts
      .filter(s => s.description)
      .map(s => {
        const mods = [];
        if (s.ctrl) mods.push('Ctrl');
        if (s.shift) mods.push('Shift');
        if (s.alt) mods.push('Alt');
        mods.push(s.key);
        return {
          keys: mods.join('+'),
          description: s.description.split('(')[0].trim()
        };
      });

    const html = `
      <div id="shortcutsModal" style="
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
      " onclick="this.remove()">
        <div style="
          background: var(--bg-card, #0b1220);
          border-radius: 12px;
          padding: 24px;
          max-width: 400px;
          width: 90%;
          box-shadow: 0 20px 40px rgba(0,0,0,0.5);
        " onclick="event.stopPropagation()">
          <h3 style="margin: 0 0 16px; color: var(--color-primary, #0ea5e9);">⌨️ Keyboard Shortcuts</h3>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${shortcuts.map(s => `
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; background: rgba(255,255,255,0.03); border-radius: 6px;">
                <span style="color: var(--text-muted, #9aa4b2);">${s.description}</span>
                <kbd style="background: rgba(255,255,255,0.06); padding: 4px 8px; border-radius: 4px; font-size: 12px;">${s.keys}</kbd>
              </div>
            `).join('')}
          </div>
          <div style="margin-top: 16px; text-align: center; color: var(--text-muted);">
            <small>Press Escape or click outside to close</small>
          </div>
        </div>
      </div>
    `;

    const div = document.createElement('div');
    div.innerHTML = html;
    document.body.appendChild(div.firstElementChild);

    // Close on Escape
    const closeHandler = (e) => {
      if (e.key === 'Escape') {
        document.getElementById('shortcutsModal')?.remove();
        window.removeEventListener('keydown', closeHandler);
      }
    };
    window.addEventListener('keydown', closeHandler);
  },

  /**
   * Get all registered shortcuts
   * @returns {Array} List of shortcuts
   */
  getAll() {
    return [...this.shortcuts];
  },

  /**
   * Enable/disable shortcuts
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.config.enabled = enabled;
  },

  /**
   * Get formatted shortcut string
   * @param {object} shortcut - Shortcut object
   * @returns {string} Formatted string like "Ctrl+S"
   */
  format(shortcut) {
    const parts = [];
    if (shortcut.ctrl) parts.push('Ctrl');
    if (shortcut.shift) parts.push('Shift');
    if (shortcut.alt) parts.push('Alt');
    parts.push(shortcut.key);
    return parts.join('+');
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Shortcuts;
}

