/**
 * JSON Toolbox - Storage Module
 * LocalStorage persistence for editor content and settings
 */

const Storage = {
  // Storage keys
  KEYS: {
    EDITOR_CONTENT: 'jsonToolbox_editorContent',
    SCHEMA_CONTENT: 'jsonToolbox_schemaContent',
    SETTINGS: 'jsonToolbox_settings',
    HISTORY: 'jsonToolbox_history',
    THEME: 'jsonToolbox_theme'
  },

  // Default settings
  defaultSettings: {
    showLineNumbers: true,
    autoLog: true,
    strictSchema: false,
    darkMode: true,
    autoPaste: false,
    autoSave: true,
    autoSaveInterval: 30000 // 30 seconds
  },

  /**
   * Check if localStorage is available
   * @returns {boolean}
   */
  isAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  },

  /**
   * Save data to localStorage
   * @param {string} key - Storage key
   * @param {*} value - Value to store
   * @returns {boolean} Success status
   */
  set(key, value) {
    if (!this.isAvailable()) return false;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage set failed:', e);
      return false;
    }
  },

  /**
   * Get data from localStorage
   * @param {string} key - Storage key
   * @param {*} [defaultValue=null] - Default value if not found
   * @returns {*} Stored value or default
   */
  get(key, defaultValue = null) {
    if (!this.isAvailable()) return defaultValue;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.error('Storage get failed:', e);
      return defaultValue;
    }
  },

  /**
   * Remove item from localStorage
   * @param {string} key - Storage key
   */
  remove(key) {
    if (!this.isAvailable()) return;
    localStorage.removeItem(key);
  },

  /**
   * Clear all JSON Toolbox data from localStorage
   */
  clearAll() {
    if (!this.isAvailable()) return;
    Object.values(this.KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  },

  // ============ Editor Content ============

  /**
   * Save editor content
   * @param {string} content - Editor content
   */
  saveEditorContent(content) {
    this.set(this.KEYS.EDITOR_CONTENT, {
      content,
      savedAt: Utils.now()
    });
  },

  /**
   * Get saved editor content
   * @returns {object|null} Saved content with timestamp
   */
  getEditorContent() {
    return this.get(this.KEYS.EDITOR_CONTENT);
  },

  // ============ Schema Content ============

  /**
   * Save schema content
   * @param {string} content - Schema content
   */
  saveSchemaContent(content) {
    this.set(this.KEYS.SCHEMA_CONTENT, {
      content,
      savedAt: Utils.now()
    });
  },

  /**
   * Get saved schema content
   * @returns {object|null} Saved schema with timestamp
   */
  getSchemaContent() {
    return this.get(this.KEYS.SCHEMA_CONTENT);
  },

  // ============ Settings ============

  /**
   * Save settings
   * @param {object} settings - Settings object
   */
  saveSettings(settings) {
    this.set(this.KEYS.SETTINGS, settings);
  },

  /**
   * Get settings
   * @returns {object} Settings object with defaults applied
   */
  getSettings() {
    const saved = this.get(this.KEYS.SETTINGS, {});
    return { ...this.defaultSettings, ...saved };
  },

  /**
   * Update a single setting
   * @param {string} key - Setting key
   * @param {*} value - Setting value
   */
  updateSetting(key, value) {
    const settings = this.getSettings();
    settings[key] = value;
    this.saveSettings(settings);
  },

  // ============ History ============

  /**
   * Add entry to history
   * @param {string} content - Content to save
   * @param {string} [label] - Optional label
   */
  addToHistory(content, label = '') {
    const history = this.getHistory();
    const entry = {
      id: Utils.generateId('hist_'),
      content,
      label: label || `Snapshot ${history.length + 1}`,
      savedAt: Utils.now()
    };

    history.unshift(entry);

    // Keep only last 20 entries
    if (history.length > 20) {
      history.splice(20);
    }

    this.set(this.KEYS.HISTORY, history);
    return entry;
  },

  /**
   * Get history entries
   * @returns {Array} History entries
   */
  getHistory() {
    return this.get(this.KEYS.HISTORY, []);
  },

  /**
   * Get history entry by ID
   * @param {string} id - Entry ID
   * @returns {object|null} History entry
   */
  getHistoryEntry(id) {
    const history = this.getHistory();
    return history.find(h => h.id === id) || null;
  },

  /**
   * Delete history entry
   * @param {string} id - Entry ID
   */
  deleteHistoryEntry(id) {
    const history = this.getHistory();
    const filtered = history.filter(h => h.id !== id);
    this.set(this.KEYS.HISTORY, filtered);
  },

  /**
   * Clear all history
   */
  clearHistory() {
    this.remove(this.KEYS.HISTORY);
  },

  // ============ Theme ============

  /**
   * Save theme preference
   * @param {string} theme - Theme name ('dark' or 'light')
   */
  saveTheme(theme) {
    this.set(this.KEYS.THEME, theme);
  },

  /**
   * Get theme preference
   * @returns {string} Theme name
   */
  getTheme() {
    return this.get(this.KEYS.THEME, 'dark');
  },

  // ============ Auto-save ============

  autoSaveTimer: null,

  /**
   * Start auto-save timer
   * @param {Function} saveCallback - Function to call for saving
   */
  startAutoSave(saveCallback) {
    const settings = this.getSettings();
    if (!settings.autoSave) return;

    this.stopAutoSave();
    this.autoSaveTimer = setInterval(() => {
      saveCallback();
    }, settings.autoSaveInterval);
  },

  /**
   * Stop auto-save timer
   */
  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  },

  /**
   * Get storage usage info
   * @returns {object} Storage usage statistics
   */
  getUsageInfo() {
    if (!this.isAvailable()) {
      return { available: false };
    }

    let totalSize = 0;
    const breakdown = {};

    Object.entries(this.KEYS).forEach(([name, key]) => {
      const item = localStorage.getItem(key);
      const size = item ? new Blob([item]).size : 0;
      breakdown[name] = Utils.formatBytes(size);
      totalSize += size;
    });

    return {
      available: true,
      total: Utils.formatBytes(totalSize),
      breakdown
    };
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Storage;
}

