# JSON Toolbox - Docker Image with jq backend
# Uses nginx for static files + Node.js for jq API

FROM node:20-alpine

LABEL maintainer="George Ignatius <DevOps Engineer>"
LABEL description="JSON Dev ToolKit - Client-side JSON editor with server-side jq execution"
LABEL version="1.1.0"
LABEL author="George Ignatius"

# Install dependencies: nginx, jq, supervisor, curl
RUN apk add --no-cache \
    nginx \
    jq \
    supervisor \
    curl \
    && mkdir -p /run/nginx \
    && mkdir -p /var/log/supervisor

# Create app directory
WORKDIR /app

# Copy and install Node.js dependencies
COPY server/package.json ./server/
RUN cd server && npm install --production

# Copy server code
COPY server/ ./server/

# Copy nginx configuration
COPY nginx.conf /etc/nginx/http.d/default.conf

# Copy static files
COPY index.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/

# Create assets directory
RUN mkdir -p /usr/share/nginx/html/assets

# Set permissions
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

# Copy supervisor configuration
COPY supervisord.conf /etc/supervisord.conf

# Expose ports
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD curl -f http://localhost/health || exit 1

# Start supervisor (manages nginx + node)
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisord.conf"]
