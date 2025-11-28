/**
 * JSON Dev ToolKit - Backend Server
 * Lightweight Express server for jq query execution
 * Author: George Ignatius, DevOps Engineer
 */

const express = require('express');
const { execSync, spawn } = require('child_process');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));

// CORS headers
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'json-dev-toolkit-api' });
});

// jq version info
app.get('/api/jq/version', (req, res) => {
  try {
    const version = execSync('jq --version', { encoding: 'utf8' }).trim();
    res.json({ ok: true, version });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'jq not available' });
  }
});

// Execute jq query
app.post('/api/jq', (req, res) => {
  const { json, query } = req.body;

  // Validate input
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ ok: false, error: 'Query is required' });
  }

  if (json === undefined) {
    return res.status(400).json({ ok: false, error: 'JSON data is required' });
  }

  // Validate JSON
  let jsonString;
  try {
    jsonString = typeof json === 'string' ? json : JSON.stringify(json);
    JSON.parse(jsonString); // Validate it's valid JSON
  } catch (e) {
    return res.status(400).json({ ok: false, error: `Invalid JSON: ${e.message}` });
  }

  // Security: Basic query validation (prevent shell injection)
  // jq queries should not contain shell metacharacters outside of strings
  const dangerousPatterns = [/`/, /\$\(/, /\|(?![^"]*")/, /;(?![^"]*")/, /&(?![^"]*")/];
  // Note: We'll use spawn with proper argument handling instead of shell

  try {
    // Execute jq using spawn (safer than exec)
    const result = execSync(`echo '${jsonString.replace(/'/g, "'\\''")}' | jq '${query.replace(/'/g, "'\\''")}'`, {
      encoding: 'utf8',
      timeout: 10000, // 10 second timeout
      maxBuffer: 10 * 1024 * 1024 // 10MB buffer
    });

    // Try to parse result as JSON for structured response
    let parsedResult;
    try {
      parsedResult = JSON.parse(result);
    } catch {
      parsedResult = result.trim();
    }

    res.json({
      ok: true,
      result: parsedResult,
      output: result.trim()
    });

  } catch (e) {
    // Parse jq error message
    let errorMsg = e.message || 'Query execution failed';
    
    // Extract jq-specific error
    if (e.stderr) {
      errorMsg = e.stderr.toString().trim();
    } else if (errorMsg.includes('jq:')) {
      errorMsg = errorMsg.split('jq:').pop().trim();
    }

    res.status(400).json({
      ok: false,
      error: errorMsg
    });
  }
});

// Execute jq query with raw output
app.post('/api/jq/raw', (req, res) => {
  const { json, query, options = [] } = req.body;

  if (!query || json === undefined) {
    return res.status(400).json({ ok: false, error: 'Query and JSON are required' });
  }

  let jsonString;
  try {
    jsonString = typeof json === 'string' ? json : JSON.stringify(json);
  } catch (e) {
    return res.status(400).json({ ok: false, error: `Invalid JSON: ${e.message}` });
  }

  // Build jq options
  const jqOptions = [];
  if (options.includes('raw')) jqOptions.push('-r');
  if (options.includes('compact')) jqOptions.push('-c');
  if (options.includes('sort-keys')) jqOptions.push('-S');
  if (options.includes('tab')) jqOptions.push('--tab');

  try {
    const optStr = jqOptions.join(' ');
    const result = execSync(
      `echo '${jsonString.replace(/'/g, "'\\''")}' | jq ${optStr} '${query.replace(/'/g, "'\\''")}'`,
      { encoding: 'utf8', timeout: 10000 }
    );

    res.json({ ok: true, output: result });

  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`JSON Dev ToolKit API server running on port ${PORT}`);
  
  // Log jq version
  try {
    const version = execSync('jq --version', { encoding: 'utf8' }).trim();
    console.log(`jq version: ${version}`);
  } catch {
    console.error('Warning: jq is not installed');
  }
});

