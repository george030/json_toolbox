# 🛠️ JSON Dev ToolKit

A powerful, browser-based JSON editor, validator, and transformation tool with server-side jq query support. All processing happens locally — no data leaves your browser (except for jq queries which run on the container).

![Version](https://img.shields.io/badge/version-1.1.0-blue)
![Docker](https://img.shields.io/badge/docker-ready-brightgreen)
![License](https://img.shields.io/badge/license-MIT-green)

## 👨‍💻 Author

**George Ignatius**  
*DevOps Engineer*

## ✨ Features

### 📝 JSON Editor
- **Ace Editor** with syntax highlighting, line numbers, and error annotations
- **Prettify / Minify** JSON with one click
- **Auto-format** toggle between pretty and compact
- **Syntax validation** with inline error markers
- **File open/save** support
- **Clipboard integration** (copy, paste, auto-paste)
- **Dark/Light theme** toggle

### 🔍 jq Query (Server-side)
- **Full jq support** — real jq binary (v1.8.1) running in Docker
- **40+ example queries** with descriptions
- **Query history** persisted in localStorage
- **Copy results** to editor or clipboard
- Supports all jq filters: `map`, `select`, `sort_by`, `group_by`, `@base64`, regex, and more

### 📐 JSON Schema Validation
- **AJV validator** (Draft-07+)
- **Strict mode** option
- Upload or paste schema
- Detailed error messages with paths

### 🔀 JSON Diff
- **Visual diff** with added/removed/modified highlighting
- Compare editor content with pasted JSON
- Statistics (additions, deletions, modifications)

### 🔄 Format Converters
- **CSV → JSON** (with PapaParse)
- **YAML ↔ JSON** (bidirectional)
- **Base64 → JSON/Text** decoder

### 📜 Logging & Client Info
- **Activity logging** with timestamps
- **Browser detection** (name, version, OS, device)
- **IP geolocation** (city, country, ISP)
- **Download logs** as text file

### ⚙️ Settings
- Toggle line numbers
- Toggle auto-logging
- AJV strict mode
- Auto-save to localStorage

## 🐳 Docker Installation

### Quick Start

```bash
# Clone or navigate to the project
cd /path/to/json-toolbox

# Build and run with Docker Compose
docker-compose up -d

# Access at http://localhost:8888
```

### Manual Docker Commands

```bash
# Build the image
docker build -t json-toolbox:latest .

# Run the container
docker run -d \
  --name json-toolbox \
  -p 8888:80 \
  --restart unless-stopped \
  json-toolbox:latest

# View logs
docker logs -f json-toolbox

# Stop and remove
docker stop json-toolbox && docker rm json-toolbox
```

### Using Make

```bash
make build      # Build Docker image
make up         # Start with docker-compose
make down       # Stop containers
make logs       # View logs
make clean      # Remove container and image
make help       # Show all commands
```

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Docker Container                       │
│                                                          │
│  ┌──────────────────┐       ┌──────────────────────┐    │
│  │      nginx       │       │    Node.js API       │    │
│  │    (port 80)     │──────▶│    (port 3000)       │    │
│  │                  │       │                      │    │
│  │  Static Files:   │       │  POST /api/jq        │    │
│  │  - HTML/CSS/JS   │       │       │              │    │
│  │  - Ace Editor    │       │       ▼              │    │
│  └──────────────────┘       │    ┌──────┐          │    │
│                             │    │  jq  │          │    │
│                             │    │1.8.1 │          │    │
│                             │    └──────┘          │    │
│                             └──────────────────────┘    │
│                                                          │
│  Managed by: supervisord                                 │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
                  http://localhost:8888
```

## 📡 API Endpoints

### Health Check
```bash
GET /health
# Response: OK
```

### jq Version
```bash
GET /api/jq/version
# Response: {"ok":true,"version":"jq-1.8.1"}
```

### Execute jq Query
```bash
POST /api/jq
Content-Type: application/json

{
  "json": {"users": [{"name": "John"}, {"name": "Jane"}]},
  "query": ".users[] | .name"
}

# Response:
{
  "ok": true,
  "result": "\"John\"\n\"Jane\"",
  "output": "\"John\"\n\"Jane\""
}
```

### Execute jq with Options
```bash
POST /api/jq/raw
Content-Type: application/json

{
  "json": {"name": "test"},
  "query": ".",
  "options": ["compact", "sort-keys"]
}
```

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save file |
| `Ctrl+Shift+F` | Prettify JSON |
| `Ctrl+B` | Minify JSON |
| `Ctrl+Enter` | Validate JSON |
| `Ctrl+O` | Open file |
| `Ctrl+Shift+C` | Copy all |
| `Ctrl+Delete` | Clear editor |
| `Ctrl+Shift+D` | Toggle dark mode |
| `Ctrl+Shift+J` | Run jq query |
| `Shift+?` | Show shortcuts |
| `Alt+1-6` | Switch tabs |
| `Escape` | Focus editor |

## 📁 Project Structure

```
json-toolbox/
├── index.html              # Main HTML
├── css/
│   ├── variables.css       # CSS design tokens
│   ├── main.css            # Core layout
│   ├── components.css      # UI components
│   ├── editor.css          # Ace editor styles
│   └── themes/
│       ├── dark.css        # Dark theme
│       └── light.css       # Light theme
├── js/
│   ├── utils.js            # Utility functions
│   ├── client-info.js      # Browser/IP detection
│   ├── logger.js           # Logging system
│   ├── storage.js          # LocalStorage persistence
│   ├── editor.js           # Ace editor wrapper
│   ├── validators.js       # JSON/Schema validation
│   ├── converters.js       # CSV, YAML, Base64
│   ├── diff.js             # JSON diff tool
│   ├── jq.js               # jq API client
│   ├── shortcuts.js        # Keyboard shortcuts
│   └── app.js              # Main application
├── server/
│   ├── server.js           # Express API for jq
│   └── package.json        # Node.js dependencies
├── Dockerfile              # Multi-service container
├── docker-compose.yml      # Docker Compose config
├── nginx.conf              # Nginx configuration
├── supervisord.conf        # Process manager config
├── Makefile                # Build commands
└── README.md               # This file
```

## 🔧 Development

### Local Development (without Docker)

```bash
# Serve static files (Python)
cd json-toolbox
python3 -m http.server 8080

# Note: jq queries won't work without the API server
```

### Running the API Server Locally

```bash
# Install jq
sudo apt install jq  # Debian/Ubuntu
brew install jq      # macOS

# Install Node.js dependencies
cd server
npm install

# Start the API server
node server.js
# Runs on http://localhost:3000
```

## 🌐 External Libraries (CDN)

| Library | Version | Purpose |
|---------|---------|---------|
| [Ace Editor](https://ace.c9.io/) | 1.23.1 | Code editor |
| [AJV](https://ajv.js.org/) | 8.x | JSON Schema validation |
| [js-yaml](https://github.com/nodeca/js-yaml) | 4.1.0 | YAML parsing |
| [PapaParse](https://www.papaparse.com/) | 5.4.1 | CSV parsing |
| [jsondiffpatch](https://github.com/benjamine/jsondiffpatch) | 0.4.1 | JSON diff |

## 🔒 Security

- **No external data transmission** — all processing is local
- **jq queries** run in isolated Docker container
- **Input sanitization** on API endpoints
- **Security headers** configured in nginx
- **Read-only filesystem** option in Docker

## 📊 Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 🐛 Troubleshooting

### jq queries not working
```bash
# Check if API is running
curl http://localhost:8888/api/jq/version

# Check container logs
docker logs json-toolbox
```

### Cached old JavaScript
1. Hard refresh: `Ctrl+Shift+R`
2. Or open in incognito window
3. Or clear site data in DevTools

### Port already in use
```bash
# Change port in docker-compose.yml
ports:
  - "9999:80"  # Use different port
```

## 📝 License

MIT License — feel free to use, modify, and distribute.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with Docker
5. Submit a pull request

---

**Author:** George Ignatius | DevOps Engineer  
Made with ❤️ — All processing happens in your browser!

