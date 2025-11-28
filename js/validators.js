/**
 * JSON Toolbox - Validators Module
 * JSON syntax and schema validation using AJV
 */

const Validators = {
  // AJV configuration
  config: {
    allErrors: true,
    strict: false
  },

  /**
   * Get AJV instance with current settings
   * @param {boolean} [strict=false] - Whether to use strict mode
   * @returns {object} AJV instance
   */
  getAjv(strict = false) {
    return new Ajv7({
      allErrors: this.config.allErrors,
      strict: strict
    });
  },

  /**
   * Validate JSON syntax
   * @param {string} jsonString - JSON string to validate
   * @returns {{ ok: boolean, value?: any, error?: string, position?: number }}
   */
  validateSyntax(jsonString) {
    try {
      const value = JSON.parse(jsonString);
      return { ok: true, value };
    } catch (e) {
      const posMatch = e.message.match(/at position (\d+)/);
      return {
        ok: false,
        error: e.message,
        position: posMatch ? parseInt(posMatch[1]) : null
      };
    }
  },

  /**
   * Validate JSON against schema
   * @param {string|object} json - JSON to validate (string or object)
   * @param {string|object} schema - JSON Schema (string or object)
   * @param {boolean} [strict=false] - Use strict mode
   * @returns {{ ok: boolean, errors?: Array, errorMessages?: string[] }}
   */
  validateSchema(json, schema, strict = false) {
    // Parse JSON if string
    let jsonData;
    if (typeof json === 'string') {
      const syntaxResult = this.validateSyntax(json);
      if (!syntaxResult.ok) {
        return {
          ok: false,
          errors: [{ message: 'Invalid JSON syntax', details: syntaxResult.error }],
          errorMessages: [`JSON syntax error: ${syntaxResult.error}`]
        };
      }
      jsonData = syntaxResult.value;
    } else {
      jsonData = json;
    }

    // Parse schema if string
    let schemaObj;
    if (typeof schema === 'string') {
      try {
        schemaObj = JSON.parse(schema);
      } catch (e) {
        return {
          ok: false,
          errors: [{ message: 'Invalid schema syntax', details: e.message }],
          errorMessages: [`Schema parse error: ${e.message}`]
        };
      }
    } else {
      schemaObj = schema;
    }

    // Validate
    try {
      const ajv = this.getAjv(strict);
      const validate = ajv.compile(schemaObj);
      const valid = validate(jsonData);

      if (valid) {
        return { ok: true };
      } else {
        const errors = validate.errors || [];
        const errorMessages = errors.map((e, i) => 
          `${i + 1}. ${e.instancePath || '/'}: ${e.message}`
        );
        return { ok: false, errors, errorMessages };
      }
    } catch (e) {
      return {
        ok: false,
        errors: [{ message: 'Schema compilation error', details: e.message }],
        errorMessages: [`Schema error: ${e.message}`]
      };
    }
  },

  /**
   * Get detailed validation report
   * @param {string} jsonString - JSON string
   * @returns {object} Detailed report
   */
  getDetailedReport(jsonString) {
    const syntaxResult = this.validateSyntax(jsonString);
    
    if (!syntaxResult.ok) {
      return {
        valid: false,
        syntaxValid: false,
        error: syntaxResult.error,
        position: syntaxResult.position
      };
    }

    const value = syntaxResult.value;
    
    return {
      valid: true,
      syntaxValid: true,
      type: Array.isArray(value) ? 'array' : typeof value,
      stats: this.getJsonStats(value),
      structure: this.getStructure(value)
    };
  },

  /**
   * Get JSON statistics
   * @param {any} value - Parsed JSON value
   * @returns {object} Statistics
   */
  getJsonStats(value) {
    const stats = {
      depth: 0,
      keyCount: 0,
      arrayCount: 0,
      objectCount: 0,
      stringCount: 0,
      numberCount: 0,
      booleanCount: 0,
      nullCount: 0
    };

    const traverse = (obj, depth = 0) => {
      stats.depth = Math.max(stats.depth, depth);

      if (obj === null) {
        stats.nullCount++;
      } else if (Array.isArray(obj)) {
        stats.arrayCount++;
        obj.forEach(item => traverse(item, depth + 1));
      } else if (typeof obj === 'object') {
        stats.objectCount++;
        const keys = Object.keys(obj);
        stats.keyCount += keys.length;
        keys.forEach(key => traverse(obj[key], depth + 1));
      } else if (typeof obj === 'string') {
        stats.stringCount++;
      } else if (typeof obj === 'number') {
        stats.numberCount++;
      } else if (typeof obj === 'boolean') {
        stats.booleanCount++;
      }
    };

    traverse(value);
    return stats;
  },

  /**
   * Get JSON structure overview
   * @param {any} value - Parsed JSON value
   * @param {number} [maxDepth=3] - Maximum depth to analyze
   * @returns {object} Structure overview
   */
  getStructure(value, maxDepth = 3) {
    const analyze = (obj, depth = 0) => {
      if (depth > maxDepth) return { type: '...' };

      if (obj === null) return { type: 'null' };
      if (Array.isArray(obj)) {
        if (obj.length === 0) return { type: 'array', items: [] };
        return {
          type: 'array',
          length: obj.length,
          items: obj.slice(0, 3).map(item => analyze(item, depth + 1))
        };
      }
      if (typeof obj === 'object') {
        const keys = Object.keys(obj);
        if (keys.length === 0) return { type: 'object', keys: [] };
        const result = { type: 'object', keys: {} };
        keys.slice(0, 10).forEach(key => {
          result.keys[key] = analyze(obj[key], depth + 1);
        });
        if (keys.length > 10) result.moreKeys = keys.length - 10;
        return result;
      }
      return { type: typeof obj };
    };

    return analyze(value);
  },

  /**
   * Check if value matches expected type
   * @param {any} value - Value to check
   * @param {string} expectedType - Expected type
   * @returns {boolean}
   */
  isType(value, expectedType) {
    switch (expectedType) {
      case 'null': return value === null;
      case 'array': return Array.isArray(value);
      case 'object': return typeof value === 'object' && value !== null && !Array.isArray(value);
      case 'string': return typeof value === 'string';
      case 'number': return typeof value === 'number';
      case 'boolean': return typeof value === 'boolean';
      case 'integer': return Number.isInteger(value);
      default: return false;
    }
  },

  /**
   * Generate sample JSON Schema from JSON data
   * @param {any} value - Parsed JSON value
   * @returns {object} Generated schema
   */
  generateSchema(value) {
    const generate = (obj) => {
      if (obj === null) return { type: 'null' };
      if (Array.isArray(obj)) {
        if (obj.length === 0) return { type: 'array' };
        return {
          type: 'array',
          items: generate(obj[0])
        };
      }
      if (typeof obj === 'object') {
        const schema = {
          type: 'object',
          properties: {},
          required: Object.keys(obj)
        };
        Object.entries(obj).forEach(([key, val]) => {
          schema.properties[key] = generate(val);
        });
        return schema;
      }
      if (typeof obj === 'string') return { type: 'string' };
      if (typeof obj === 'number') {
        return Number.isInteger(obj) ? { type: 'integer' } : { type: 'number' };
      }
      if (typeof obj === 'boolean') return { type: 'boolean' };
      return {};
    };

    return {
      $schema: 'http://json-schema.org/draft-07/schema#',
      ...generate(value)
    };
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Validators;
}

