/**
 * JSON Dev ToolKit - Main Application
 * Application initialization and event binding
 * Author: George Ignatius, DevOps Engineer
 */

const App = {
  /**
   * Initialize the application
   */
  async init() {
    // Initialize editor
    Editor.init('editorWrap');

    // Initialize keyboard shortcuts
    Shortcuts.init();

    // Load saved settings
    this.loadSettings();

    // Load saved content
    this.loadSavedContent();

    // Bind event handlers
    this.bindEvents();

    // Initialize client info detection
    this.initClientInfo();

    // Start auto-save
    this.startAutoSave();

    // Initial log
    Logger.render();
    Logger.info('App started');

    // Expose public API
    this.exposeAPI();
  },

  /**
   * Load settings from storage
   */
  loadSettings() {
    const settings = Storage.getSettings();
    
    // Apply dark mode
    const darkToggle = document.getElementById('darkToggle');
    if (darkToggle) {
      darkToggle.checked = settings.darkMode;
      if (!settings.darkMode) {
        document.body.classList.add('light');
        Editor.setTheme(false);
      }
    }

    // Apply line numbers
    const lineNumbers = document.getElementById('enableLineNumbers');
    if (lineNumbers) {
      lineNumbers.checked = settings.showLineNumbers;
      Editor.setShowLineNumbers(settings.showLineNumbers);
    }

    // Apply auto-log
    const autoLog = document.getElementById('enableAutoLog');
    if (autoLog) {
      autoLog.checked = settings.autoLog;
      Logger.configure({ autoLog: settings.autoLog });
    }

    // Apply strict schema
    const strictSchema = document.getElementById('enableStrictSchema');
    if (strictSchema) {
      strictSchema.checked = settings.strictSchema;
    }

    // Apply auto-paste
    const autoPaste = document.getElementById('autoPaste');
    if (autoPaste) {
      autoPaste.checked = settings.autoPaste;
    }
  },

  /**
   * Load saved content from storage
   */
  loadSavedContent() {
    // Load editor content
    const savedEditor = Storage.getEditorContent();
    if (savedEditor && savedEditor.content) {
      Editor.setValue(savedEditor.content, -1);
      Logger.info('Restored editor content from last session');
    }

    // Load schema content
    const savedSchema = Storage.getSchemaContent();
    if (savedSchema && savedSchema.content) {
      const schemaText = document.getElementById('schemaText');
      if (schemaText) {
        schemaText.value = savedSchema.content;
      }
    }
  },

  /**
   * Start auto-save timer
   */
  startAutoSave() {
    Storage.startAutoSave(() => {
      Storage.saveEditorContent(Editor.getValue());
      const schemaText = document.getElementById('schemaText');
      if (schemaText) {
        Storage.saveSchemaContent(schemaText.value);
      }
    });
  },

  /**
   * Initialize client info detection
   */
  async initClientInfo() {
    const statusEl = document.getElementById('clientStatus');
    const infoEl = document.getElementById('clientInfo');

    try {
      await ClientInfo.init();
      if (statusEl) statusEl.textContent = '✓ Detected';
      ClientInfo.render(infoEl);
    } catch (e) {
      if (statusEl) statusEl.textContent = '✗ Detection failed';
      Logger.error('Client info detection failed', { error: e.message });
    }
  },

  /**
   * Bind all event handlers
   */
  bindEvents() {
    this.bindMenuEvents();
    this.bindEditorEvents();
    this.bindJqEvents();
    this.bindSchemaEvents();
    this.bindDiffEvents();
    this.bindConverterEvents();
    this.bindLogEvents();
    this.bindSettingsEvents();
    this.bindFileEvents();
  },

  /**
   * Bind menu navigation events
   */
  bindMenuEvents() {
    const menu = document.getElementById('menu');
    if (!menu) return;

    menu.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;

      Array.from(menu.children).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.showPane(btn.dataset.tab);
    });
  },

  /**
   * Show/hide panes based on tab selection
   * @param {string} name - Tab name
   */
  showPane(name) {
    const panes = ['jqPane', 'schemaPane', 'diffPane', 'convertPane', 'logsPane', 'settingsPane'];
    
    panes.forEach(id => {
      const pane = document.getElementById(id);
      if (pane) {
        const paneName = id.replace('Pane', '').toLowerCase();
        const shouldShow = paneName === name.toLowerCase();
        pane.style.display = shouldShow && name !== 'editor' ? 'block' : 'none';
      }
    });

    // Initialize jq when switching to jq tab
    if (name === 'jq') {
      this.initJqPane();
    }
  },

  /**
   * Initialize jq pane
   */
  async initJqPane() {
    const statusEl = document.getElementById('jqStatus');
    const examplesEl = document.getElementById('jqExamples');
    const historyEl = document.getElementById('jqHistory');

    // Populate examples
    if (examplesEl && !examplesEl.dataset.loaded) {
      examplesEl.innerHTML = JQ.renderExamplesHtml();
      examplesEl.dataset.loaded = 'true';

      // Add click handlers to examples
      examplesEl.querySelectorAll('.jq-example').forEach(el => {
        el.addEventListener('click', () => {
          document.getElementById('jqQuery').value = el.dataset.query;
          document.getElementById('jqQuery').focus();
        });
      });
    }

    // Populate history
    if (historyEl) {
      historyEl.innerHTML = JQ.renderHistoryHtml();
      
      // Add click handlers to history items
      historyEl.querySelectorAll('.jq-history-item').forEach(el => {
        el.addEventListener('click', () => {
          document.getElementById('jqQuery').value = el.dataset.query;
          document.getElementById('jqQuery').focus();
        });
      });
    }

    // Initialize jq backend
    if (!JQ.isReady()) {
      if (statusEl) statusEl.textContent = 'Connecting...';
      const success = await JQ.init();
      if (statusEl) {
        if (success) {
          statusEl.textContent = JQ.getVersion() || 'Ready';
          statusEl.title = 'Connected to jq backend';
          statusEl.style.color = 'var(--color-primary)';
        } else {
          statusEl.textContent = 'API unavailable';
          statusEl.title = 'Could not connect to jq backend API';
          statusEl.style.color = 'var(--log-error)';
        }
      }
    }
  },

  /**
   * Bind editor action events
   */
  bindEditorEvents() {
    // Prettify
    this.bindClick('prettify', () => {
      const result = Editor.prettify();
      if (result.ok) {
        Logger.info('Prettified JSON');
        this.setStatus('Prettified');
      } else {
        Logger.error('Prettify failed', { error: result.error });
        this.setStatus('Invalid JSON');
      }
    });

    // Minify
    this.bindClick('minify', () => {
      const result = Editor.minify();
      if (result.ok) {
        Logger.info('Minified JSON');
        this.setStatus('Minified');
      } else {
        Logger.error('Minify failed', { error: result.error });
        this.setStatus('Invalid JSON');
      }
    });

    // Auto format
    this.bindClick('autoFormat', () => {
      const result = Editor.autoFormat();
      if (result.ok) {
        Logger.info('Auto format applied');
      }
    });

    // Validate
    const validateHandler = () => {
      const result = Editor.validate();
      if (result.ok) {
        Logger.info('JSON syntax valid');
        this.setStatus('Valid JSON');
      } else {
        Logger.error('JSON syntax error', { error: result.error });
        this.setStatus('Syntax error');
      }
    };
    this.bindClick('validateBtn', validateHandler);
    this.bindClick('btnValidate', validateHandler);

    // Copy
    this.bindClick('copyBtn', async () => {
      const success = await Utils.copyToClipboard(Editor.getValue());
      if (success) {
        Logger.info('Copied editor content to clipboard');
        this.setStatus('Copied');
      } else {
        Logger.error('Copy failed');
      }
    });

    // Download
    this.bindClick('downloadBtn', () => {
      Utils.download('data.json', Editor.getValue());
      Logger.info('Downloaded editor content');
    });

    // Clear
    this.bindClick('clearBtn', () => {
      Editor.clear();
      Logger.info('Editor cleared');
    });

    // Auto-paste
    const autoPaste = document.getElementById('autoPaste');
    if (autoPaste) {
      autoPaste.addEventListener('change', async (ev) => {
        Storage.updateSetting('autoPaste', ev.target.checked);
        if (ev.target.checked) {
          const text = await Utils.readFromClipboard();
          if (text && text.trim()) {
            Editor.setValue(text, -1);
            Logger.info('Auto-pasted clipboard into editor');
          }
        }
      });
    }
  },

  /**
   * Bind jq query events
   */
  bindJqEvents() {
    const jqQuery = document.getElementById('jqQuery');
    const jqOutput = document.getElementById('jqOutput');
    const jqError = document.getElementById('jqError');
    const jqStatus = document.getElementById('jqStatus');

    // Run jq query
    const runJqQuery = async () => {
      const query = jqQuery?.value?.trim();
      if (!query) {
        if (jqError) {
          jqError.textContent = 'Please enter a query';
          jqError.style.display = 'block';
        }
        return;
      }

      // Hide previous error
      if (jqError) jqError.style.display = 'none';
      if (jqStatus) jqStatus.textContent = 'Running...';

      const result = await JQ.run(Editor.getValue(), query);

      if (result.ok) {
        if (jqOutput) jqOutput.textContent = result.output;
        if (jqStatus) jqStatus.textContent = 'Success';
        Logger.info('jq query executed', { query: Utils.truncate(query, 50) });

        // Update history display
        const historyEl = document.getElementById('jqHistory');
        if (historyEl) {
          historyEl.innerHTML = JQ.renderHistoryHtml();
          historyEl.querySelectorAll('.jq-history-item').forEach(el => {
            el.addEventListener('click', () => {
              jqQuery.value = el.dataset.query;
              jqQuery.focus();
            });
          });
        }
      } else {
        if (jqOutput) jqOutput.innerHTML = '<div class="small" style="opacity:0.5">Query failed</div>';
        if (jqError) {
          jqError.textContent = result.error;
          jqError.style.display = 'block';
        }
        if (jqStatus) jqStatus.textContent = 'Error';
        Logger.error('jq query failed', { query: Utils.truncate(query, 50), error: result.error });
      }
    };

    this.bindClick('runJqBtn', runJqQuery);

    // Run on Enter key
    if (jqQuery) {
      jqQuery.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runJqQuery();
        }
      });
    }

    // Copy jq result to editor
    this.bindClick('jqToEditorBtn', () => {
      const output = jqOutput?.textContent;
      if (output && output !== 'Query results will appear here...') {
        Editor.setValue(output, -1);
        Logger.info('jq output copied to editor');
        this.setStatus('jq result loaded');
      }
    });

    // Copy output to clipboard
    this.bindClick('copyJqOutput', async () => {
      const output = jqOutput?.textContent;
      if (output) {
        await Utils.copyToClipboard(output);
        Logger.info('jq output copied to clipboard');
      }
    });

    // Clear output
    this.bindClick('clearJqOutput', () => {
      if (jqOutput) jqOutput.innerHTML = '<div class="small" style="opacity:0.5">Query results will appear here...</div>';
      if (jqError) jqError.style.display = 'none';
      if (jqQuery) jqQuery.value = '';
      if (jqStatus) jqStatus.textContent = 'Ready';
    });
  },

  /**
   * Bind schema validation events
   */
  bindSchemaEvents() {
    const schemaValidateHandler = () => {
      const schemaText = document.getElementById('schemaText')?.value?.trim();
      const schemaResult = document.getElementById('schemaResult');
      
      const syntaxResult = Editor.validate();
      if (!syntaxResult.ok) {
        Logger.warn('Cannot run schema validation: JSON syntax error');
        return;
      }

      if (!schemaText) {
        Logger.warn('No schema provided');
        if (schemaResult) schemaResult.textContent = 'No schema provided.';
        return;
      }

      const strict = document.getElementById('enableStrictSchema')?.checked || false;
      const result = Validators.validateSchema(Editor.getValue(), schemaText, strict);

      if (result.ok) {
        if (schemaResult) schemaResult.textContent = 'JSON is valid against schema.';
        Logger.info('Schema validation passed');
      } else {
        if (schemaResult) schemaResult.textContent = result.errorMessages?.join('\n') || 'Validation failed';
        Logger.error('Schema validation failed', { errors: result.errors });
      }
    };

    this.bindClick('schemaValidateBtn', schemaValidateHandler);
    this.bindClick('btnSchemaValidate', schemaValidateHandler);
    this.bindClick('applySchemaBtn', schemaValidateHandler);

    // Upload schema
    this.bindClick('uploadSchemaBtn', () => {
      document.getElementById('schemaFileInput')?.click();
    });

    const schemaFileInput = document.getElementById('schemaFileInput');
    if (schemaFileInput) {
      schemaFileInput.addEventListener('change', async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        
        const content = await Utils.readFileAsText(file);
        document.getElementById('schemaText').value = content;
        Logger.info('Schema file loaded', { name: file.name, size: file.size });
      });
    }
  },

  /**
   * Bind diff tool events
   */
  bindDiffEvents() {
    this.bindClick('loadCompare', () => {
      document.getElementById('compareText').value = Editor.getValue();
      Logger.info('Loaded editor content into compare box');
    });

    this.bindClick('runDiff', () => {
      const compareText = document.getElementById('compareText')?.value || '{}';
      const diffOutput = document.getElementById('diffOutput');

      const result = Diff.compare(Editor.getValue(), compareText);

      if (result.ok) {
        if (diffOutput) diffOutput.innerHTML = result.html;
        Logger.info('Diff computed', { stats: result.stats });
      } else {
        if (diffOutput) diffOutput.textContent = 'Error computing diff: ' + result.error;
        Logger.error('Diff failed', { error: result.error });
      }
    });
  },

  /**
   * Bind converter events
   */
  bindConverterEvents() {
    // CSV to JSON
    this.bindClick('csvToJsonBtn', () => {
      const csvText = document.getElementById('csvInput')?.value;
      if (!csvText?.trim()) {
        Logger.warn('CSV input empty');
        return;
      }

      const result = Converters.csvToJson(csvText);
      if (result.ok) {
        Editor.setValue(JSON.stringify(result.data, null, 2), -1);
        Logger.info('CSV converted to JSON', { rows: result.data.length });
        this.setStatus('CSV → JSON converted');
      } else {
        Logger.error('CSV → JSON failed', { errors: result.errors });
      }
    });

    // CSV file upload
    const csvFile = document.getElementById('csvFile');
    if (csvFile) {
      csvFile.addEventListener('change', async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        
        const content = await Utils.readFileAsText(file);
        document.getElementById('csvInput').value = content;
        Logger.info('CSV file loaded', { name: file.name, size: file.size });
      });
    }

    // YAML to JSON
    this.bindClick('yamlToJson', () => {
      const yamlText = document.getElementById('yamlInput')?.value;
      const result = Converters.yamlToJson(yamlText);

      if (result.ok) {
        Editor.setValue(JSON.stringify(result.data, null, 2), -1);
        Logger.info('YAML converted to JSON');
        this.setStatus('YAML → JSON');
      } else {
        Logger.error('YAML → JSON failed', { error: result.error });
        this.setStatus('YAML parse error');
      }
    });

    // JSON to YAML
    this.bindClick('jsonToYaml', () => {
      const result = Converters.jsonToYaml(Editor.getValue());

      if (result.ok) {
        document.getElementById('yamlInput').value = result.yaml;
        Logger.info('JSON converted to YAML');
        this.setStatus('JSON → YAML');
      } else {
        Logger.error('JSON → YAML failed', { error: result.error });
        this.setStatus('JSON parse error');
      }
    });

    // Base64 decode
    this.bindClick('b64Decode', () => {
      const b64Text = document.getElementById('b64Input')?.value?.trim();
      if (!b64Text) return;

      const result = Converters.base64Decode(b64Text);
      const output = document.getElementById('b64Output');

      if (result.ok) {
        if (result.isJson) {
          output.textContent = JSON.stringify(result.json, null, 2);
          Logger.info('Base64 decoded to JSON');
        } else {
          output.textContent = result.text;
          Logger.info('Base64 decoded to text');
        }
      } else {
        output.textContent = 'Decode failed: ' + result.error;
        Logger.error('Base64 decode failed', { error: result.error });
      }
    });

    // Paste to editor
    this.bindClick('pasteToEditor', async () => {
      const text = await Utils.readFromClipboard();
      if (text) {
        Editor.setValue(text, -1);
        Logger.info('Pasted clipboard into editor');
      } else {
        Logger.error('Clipboard paste failed');
      }
    });
  },

  /**
   * Bind log panel events
   */
  bindLogEvents() {
    this.bindClick('downloadLogsBtn', () => Logger.download());
    this.bindClick('btnDownloadLogs', () => Logger.download());

    this.bindClick('clearLogsBtn', () => Logger.clear());
    this.bindClick('btnClearLogs', () => Logger.clear());

    this.bindClick('refreshClientBtn', async () => {
      const statusEl = document.getElementById('clientStatus');
      if (statusEl) statusEl.textContent = 'Refreshing...';
      
      ClientInfo.data.fetched = false;
      await ClientInfo.init();
      ClientInfo.render(document.getElementById('clientInfo'));
      
      if (statusEl) statusEl.textContent = '✓ Refreshed';
    });
  },

  /**
   * Bind settings events
   */
  bindSettingsEvents() {
    // Line numbers
    const lineNumbers = document.getElementById('enableLineNumbers');
    if (lineNumbers) {
      lineNumbers.addEventListener('change', (ev) => {
        Editor.setShowLineNumbers(ev.target.checked);
        Storage.updateSetting('showLineNumbers', ev.target.checked);
        Logger.info('Toggled line numbers', { enabled: ev.target.checked });
      });
    }

    // Auto-log
    const autoLog = document.getElementById('enableAutoLog');
    if (autoLog) {
      autoLog.addEventListener('change', (ev) => {
        Logger.configure({ autoLog: ev.target.checked });
        Storage.updateSetting('autoLog', ev.target.checked);
        Logger.info('Toggled auto logging', { enabled: ev.target.checked });
      });
    }

    // Dark mode
    const darkToggle = document.getElementById('darkToggle');
    if (darkToggle) {
      darkToggle.addEventListener('change', (ev) => {
        if (ev.target.checked) {
          document.body.classList.remove('light');
          Editor.setTheme(true);
        } else {
          document.body.classList.add('light');
          Editor.setTheme(false);
        }
        Storage.updateSetting('darkMode', ev.target.checked);
        Storage.saveTheme(ev.target.checked ? 'dark' : 'light');
      });
    }

    // Strict schema
    const strictSchema = document.getElementById('enableStrictSchema');
    if (strictSchema) {
      strictSchema.addEventListener('change', (ev) => {
        Storage.updateSetting('strictSchema', ev.target.checked);
      });
    }
  },

  /**
   * Bind file handling events
   */
  bindFileEvents() {
    // Open file
    this.bindClick('openFile', () => {
      document.getElementById('fileInput')?.click();
    });

    const fileInput = document.getElementById('fileInput');
    if (fileInput) {
      fileInput.addEventListener('change', async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        
        const content = await Utils.readFileAsText(file);
        Editor.setValue(content, -1);
        Logger.info('Loaded file into editor', { name: file.name, size: file.size });
      });
    }

    // Save file
    this.bindClick('saveFile', () => {
      Utils.download('data.json', Editor.getValue());
      Logger.info('Saved editor content to file');
    });
  },

  /**
   * Helper: Bind click event to element
   * @param {string} id - Element ID
   * @param {Function} handler - Click handler
   */
  bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', handler);
    }
  },

  /**
   * Set status text
   * @param {string} text - Status text
   */
  setStatus(text) {
    const statusEl = document.getElementById('statusText');
    if (statusEl) statusEl.textContent = text;
  },

  /**
   * Expose public API
   */
  exposeAPI() {
    window.JSONToolbox = {
      // Editor
      getEditorValue: () => Editor.getValue(),
      setEditorValue: (v) => Editor.setValue(v, -1),
      prettify: () => Editor.prettify(),
      minify: () => Editor.minify(),
      validate: () => Editor.validate(),
      
      // Logging
      getLogs: () => Logger.getAll(),
      log: (msg, meta) => Logger.info(msg, meta),
      
      // Client Info
      getClientInfo: () => ClientInfo.getData(),
      refreshClientInfo: () => ClientInfo.init(),
      
      // Storage
      getHistory: () => Storage.getHistory(),
      saveToHistory: (label) => Storage.addToHistory(Editor.getValue(), label),
      
      // Converters
      csvToJson: (csv) => Converters.csvToJson(csv),
      yamlToJson: (yaml) => Converters.yamlToJson(yaml),
      jsonToYaml: (json) => Converters.jsonToYaml(json),
      
      // Validators
      validateSchema: (json, schema) => Validators.validateSchema(json, schema),
      generateSchema: (json) => Validators.generateSchema(json),
      
      // Diff
      diff: (a, b) => Diff.compare(a, b),
      
      // jq
      jq: (query) => JQ.run(Editor.getValue(), query),
      jqRaw: (json, query) => JQ.run(json, query),
      
      // Utils
      download: (name, content) => Utils.download(name, content),
      copyToClipboard: (text) => Utils.copyToClipboard(text)
    };
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = App;
}

