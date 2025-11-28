/**
 * JSON Toolbox - Converters Module
 * CSV, YAML, Base64 and other format conversions
 */

const Converters = {
  /**
   * Convert CSV to JSON
   * @param {string} csvText - CSV content
   * @param {object} [options] - PapaParse options
   * @returns {{ ok: boolean, data?: Array, errors?: Array, meta?: object }}
   */
  csvToJson(csvText, options = {}) {
    if (!csvText || !csvText.trim()) {
      return { ok: false, errors: [{ message: 'CSV input is empty' }] };
    }

    try {
      const defaultOptions = {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        ...options
      };

      const result = Papa.parse(csvText, defaultOptions);

      return {
        ok: true,
        data: result.data,
        errors: result.errors,
        meta: result.meta
      };
    } catch (e) {
      return { ok: false, errors: [{ message: e.message }] };
    }
  },

  /**
   * Convert JSON to CSV
   * @param {Array|object} jsonData - JSON data to convert
   * @param {object} [options] - PapaParse unparse options
   * @returns {{ ok: boolean, csv?: string, error?: string }}
   */
  jsonToCsv(jsonData, options = {}) {
    try {
      // Ensure data is array
      const data = Array.isArray(jsonData) ? jsonData : [jsonData];
      
      if (data.length === 0) {
        return { ok: false, error: 'No data to convert' };
      }

      const csv = Papa.unparse(data, {
        quotes: true,
        ...options
      });

      return { ok: true, csv };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Convert YAML to JSON
   * @param {string} yamlText - YAML content
   * @returns {{ ok: boolean, data?: any, error?: string }}
   */
  yamlToJson(yamlText) {
    if (!yamlText || !yamlText.trim()) {
      return { ok: false, error: 'YAML input is empty' };
    }

    try {
      const data = jsyaml.load(yamlText);
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Convert JSON to YAML
   * @param {any} jsonData - JSON data (object or string)
   * @param {object} [options] - js-yaml dump options
   * @returns {{ ok: boolean, yaml?: string, error?: string }}
   */
  jsonToYaml(jsonData, options = {}) {
    try {
      let data = jsonData;
      if (typeof jsonData === 'string') {
        data = JSON.parse(jsonData);
      }

      const yaml = jsyaml.dump(data, {
        noRefs: true,
        lineWidth: -1,
        ...options
      });

      return { ok: true, yaml };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Decode Base64 to text/JSON
   * @param {string} base64Text - Base64 encoded string
   * @returns {{ ok: boolean, text?: string, json?: any, isJson: boolean, error?: string }}
   */
  base64Decode(base64Text) {
    if (!base64Text || !base64Text.trim()) {
      return { ok: false, error: 'Base64 input is empty' };
    }

    try {
      let decoded;
      
      // Try standard atob first
      try {
        decoded = atob(base64Text.trim());
      } catch (_) {
        // Try UTF-8 decode for unicode content
        decoded = decodeURIComponent(
          Array.prototype.map.call(
            atob(base64Text.trim()),
            c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
          ).join('')
        );
      }

      // Try to parse as JSON
      try {
        const json = JSON.parse(decoded);
        return { ok: true, text: decoded, json, isJson: true };
      } catch (_) {
        return { ok: true, text: decoded, isJson: false };
      }
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Encode text to Base64
   * @param {string} text - Text to encode
   * @returns {{ ok: boolean, base64?: string, error?: string }}
   */
  base64Encode(text) {
    if (!text) {
      return { ok: false, error: 'Input is empty' };
    }

    try {
      // Handle UTF-8 characters
      const base64 = btoa(unescape(encodeURIComponent(text)));
      return { ok: true, base64 };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Convert JSON to TypeScript interface
   * @param {any} jsonData - JSON data
   * @param {string} [interfaceName='Root'] - Name for the root interface
   * @returns {{ ok: boolean, typescript?: string, error?: string }}
   */
  jsonToTypeScript(jsonData, interfaceName = 'Root') {
    try {
      let data = jsonData;
      if (typeof jsonData === 'string') {
        data = JSON.parse(jsonData);
      }

      const interfaces = [];
      const generated = new Set();

      const getType = (value, name = '') => {
        if (value === null) return 'null';
        if (Array.isArray(value)) {
          if (value.length === 0) return 'any[]';
          const itemType = getType(value[0], name + 'Item');
          return `${itemType}[]`;
        }
        if (typeof value === 'object') {
          const interfaceName = this.toPascalCase(name) || 'Object';
          if (!generated.has(interfaceName)) {
            generated.add(interfaceName);
            generateInterface(value, interfaceName);
          }
          return interfaceName;
        }
        if (typeof value === 'string') return 'string';
        if (typeof value === 'number') return 'number';
        if (typeof value === 'boolean') return 'boolean';
        return 'any';
      };

      const generateInterface = (obj, name) => {
        const props = Object.entries(obj).map(([key, value]) => {
          const type = getType(value, key);
          const safeName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`;
          return `  ${safeName}: ${type};`;
        });

        interfaces.push(`interface ${name} {\n${props.join('\n')}\n}`);
      };

      getType(data, interfaceName);

      return { ok: true, typescript: interfaces.reverse().join('\n\n') };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Convert JSON to Zod schema
   * @param {any} jsonData - JSON data
   * @param {string} [schemaName='schema'] - Name for the schema
   * @returns {{ ok: boolean, zod?: string, error?: string }}
   */
  jsonToZod(jsonData, schemaName = 'schema') {
    try {
      let data = jsonData;
      if (typeof jsonData === 'string') {
        data = JSON.parse(jsonData);
      }

      const getZodType = (value) => {
        if (value === null) return 'z.null()';
        if (Array.isArray(value)) {
          if (value.length === 0) return 'z.array(z.any())';
          return `z.array(${getZodType(value[0])})`;
        }
        if (typeof value === 'object') {
          const props = Object.entries(value).map(([key, val]) => {
            const safeName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`;
            return `  ${safeName}: ${getZodType(val)}`;
          });
          return `z.object({\n${props.join(',\n')}\n})`;
        }
        if (typeof value === 'string') return 'z.string()';
        if (typeof value === 'number') {
          return Number.isInteger(value) ? 'z.number().int()' : 'z.number()';
        }
        if (typeof value === 'boolean') return 'z.boolean()';
        return 'z.any()';
      };

      const zodSchema = `const ${schemaName} = ${getZodType(data)};`;
      return { ok: true, zod: zodSchema };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * URL encode JSON
   * @param {any} jsonData - JSON data
   * @returns {{ ok: boolean, encoded?: string, error?: string }}
   */
  urlEncode(jsonData) {
    try {
      const str = typeof jsonData === 'string' ? jsonData : JSON.stringify(jsonData);
      return { ok: true, encoded: encodeURIComponent(str) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * URL decode to JSON
   * @param {string} encoded - URL encoded string
   * @returns {{ ok: boolean, text?: string, json?: any, isJson: boolean, error?: string }}
   */
  urlDecode(encoded) {
    try {
      const text = decodeURIComponent(encoded);
      try {
        const json = JSON.parse(text);
        return { ok: true, text, json, isJson: true };
      } catch (_) {
        return { ok: true, text, isJson: false };
      }
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Helper: Convert string to PascalCase
   * @param {string} str - Input string
   * @returns {string} PascalCase string
   */
  toPascalCase(str) {
    return str
      .replace(/[-_](.)/g, (_, c) => c.toUpperCase())
      .replace(/^(.)/, c => c.toUpperCase());
  },

  /**
   * Escape JSON string for use in code
   * @param {string} jsonString - JSON string
   * @returns {string} Escaped string
   */
  escapeForCode(jsonString) {
    return jsonString
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  },

  /**
   * Unescape JSON string
   * @param {string} escapedString - Escaped string
   * @returns {string} Unescaped string
   */
  unescapeFromCode(escapedString) {
    return escapedString
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Converters;
}

