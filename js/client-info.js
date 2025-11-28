/**
 * JSON Toolbox - Client Information Module
 * Browser detection and IP geolocation
 */

const ClientInfo = {
  // Store client information
  data: {
    browser: null,
    ip: null,
    fetched: false
  },

  /**
   * Detect browser and device information from user agent
   * @returns {object} Browser information object
   */
  detectBrowser() {
    const ua = navigator.userAgent;
    let browser = 'Unknown';
    let version = '';
    let os = 'Unknown';
    let device = 'Desktop';

    // Detect browser
    if (ua.includes('Firefox/')) {
      browser = 'Firefox';
      version = ua.match(/Firefox\/(\d+\.?\d*)/)?.[1] || '';
    } else if (ua.includes('Edg/')) {
      browser = 'Edge';
      version = ua.match(/Edg\/(\d+\.?\d*)/)?.[1] || '';
    } else if (ua.includes('Chrome/')) {
      browser = 'Chrome';
      version = ua.match(/Chrome\/(\d+\.?\d*)/)?.[1] || '';
    } else if (ua.includes('Safari/') && !ua.includes('Chrome')) {
      browser = 'Safari';
      version = ua.match(/Version\/(\d+\.?\d*)/)?.[1] || '';
    } else if (ua.includes('Opera') || ua.includes('OPR/')) {
      browser = 'Opera';
      version = ua.match(/(?:Opera|OPR)\/(\d+\.?\d*)/)?.[1] || '';
    }

    // Detect OS
    if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
    else if (ua.includes('Windows NT 6.3')) os = 'Windows 8.1';
    else if (ua.includes('Windows NT 6.2')) os = 'Windows 8';
    else if (ua.includes('Windows NT 6.1')) os = 'Windows 7';
    else if (ua.includes('Mac OS X')) {
      os = 'macOS ' + (ua.match(/Mac OS X (\d+[._]\d+)/)?.[1]?.replace('_', '.') || '');
    } else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) {
      os = 'Android ' + (ua.match(/Android (\d+\.?\d*)/)?.[1] || '');
    } else if (ua.includes('iPhone') || ua.includes('iPad')) {
      os = 'iOS ' + (ua.match(/OS (\d+[._]\d+)/)?.[1]?.replace('_', '.') || '');
    }

    // Detect device type
    if (/Mobile|Android|iPhone|iPod/.test(ua)) device = 'Mobile';
    else if (/iPad|Tablet/.test(ua)) device = 'Tablet';

    return {
      browser: `${browser} ${version}`.trim(),
      browserName: browser,
      browserVersion: version,
      os,
      device,
      language: navigator.language || 'Unknown',
      languages: navigator.languages || [],
      platform: navigator.platform || 'Unknown',
      screenRes: `${screen.width}x${screen.height}`,
      screenWidth: screen.width,
      screenHeight: screen.height,
      colorDepth: screen.colorDepth,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown',
      timezoneOffset: new Date().getTimezoneOffset(),
      cookiesEnabled: navigator.cookieEnabled,
      online: navigator.onLine,
      doNotTrack: navigator.doNotTrack === '1',
      hardwareConcurrency: navigator.hardwareConcurrency || 'Unknown',
      maxTouchPoints: navigator.maxTouchPoints || 0,
      userAgent: ua
    };
  },

  /**
   * Fetch IP and geolocation details from external API
   * @returns {Promise<object>} IP and geolocation data
   */
  async fetchIPDetails() {
    try {
      // Using ipapi.co - free tier allows 1000 requests/day
      const response = await fetch('https://ipapi.co/json/', {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`IP fetch failed: ${response.status}`);
      }

      const data = await response.json();

      return {
        ip: data.ip || 'Unknown',
        version: data.version || 'Unknown',
        city: data.city || 'Unknown',
        region: data.region || 'Unknown',
        regionCode: data.region_code || 'Unknown',
        country: data.country_name || 'Unknown',
        countryCode: data.country_code || 'Unknown',
        continentCode: data.continent_code || 'Unknown',
        postal: data.postal || 'Unknown',
        lat: data.latitude || null,
        lon: data.longitude || null,
        timezone: data.timezone || 'Unknown',
        utcOffset: data.utc_offset || 'Unknown',
        currency: data.currency || 'Unknown',
        isp: data.org || 'Unknown',
        asn: data.asn || 'Unknown',
        inEU: data.in_eu || false
      };
    } catch (e) {
      console.warn('IP detection failed:', e);
      return {
        ip: 'Unable to detect',
        error: e.message
      };
    }
  },

  /**
   * Initialize and fetch all client information
   * @returns {Promise<object>} Complete client info
   */
  async init() {
    this.data.browser = this.detectBrowser();
    this.data.ip = await this.fetchIPDetails();
    this.data.fetched = true;
    return this.getData();
  },

  /**
   * Get current client data
   * @returns {object} Client data
   */
  getData() {
    return { ...this.data };
  },

  /**
   * Check if client info has been fetched
   * @returns {boolean}
   */
  isFetched() {
    return this.data.fetched;
  },

  /**
   * Render client info to DOM element
   * @param {HTMLElement} element - Target element
   */
  render(element) {
    if (!element || !this.data.fetched) return;

    const b = this.data.browser;
    const ip = this.data.ip;

    element.innerHTML = `
      <div class="client-info-grid">
        <div><strong>Browser:</strong> ${Utils.escapeHtml(b.browser)}</div>
        <div><strong>OS:</strong> ${Utils.escapeHtml(b.os)}</div>
        <div><strong>Device:</strong> ${Utils.escapeHtml(b.device)}</div>
        <div><strong>Screen:</strong> ${Utils.escapeHtml(b.screenRes)}</div>
        <div><strong>Language:</strong> ${Utils.escapeHtml(b.language)}</div>
        <div><strong>Timezone:</strong> ${Utils.escapeHtml(b.timezone)}</div>
        <div class="full-width" style="border-top:1px solid rgba(255,255,255,0.1);padding-top:6px;margin-top:4px">
          <strong>IP:</strong> ${Utils.escapeHtml(ip.ip || 'Detecting...')}
        </div>
        ${ip.city && ip.city !== 'Unknown' ? `<div><strong>Location:</strong> ${Utils.escapeHtml(ip.city)}, ${Utils.escapeHtml(ip.region)}</div>` : ''}
        ${ip.country && ip.country !== 'Unknown' ? `<div><strong>Country:</strong> ${Utils.escapeHtml(ip.country)} (${Utils.escapeHtml(ip.countryCode)})</div>` : ''}
        ${ip.isp && ip.isp !== 'Unknown' ? `<div class="full-width"><strong>ISP:</strong> ${Utils.escapeHtml(ip.isp)}</div>` : ''}
      </div>
    `;
  },

  /**
   * Get summary for logging
   * @returns {object} Summary object
   */
  getSummary() {
    if (!this.data.fetched) return null;
    return {
      ip: this.data.ip?.ip,
      browser: this.data.browser?.browser,
      os: this.data.browser?.os
    };
  },

  /**
   * Get full report for download
   * @returns {string} Formatted report
   */
  getFullReport() {
    if (!this.data.fetched) return 'Client info not yet fetched.';

    const b = this.data.browser;
    const ip = this.data.ip;

    return `
--- Client Information ---
IP Address: ${ip?.ip || 'Unknown'}
Location: ${ip?.city || '?'}, ${ip?.region || '?'}, ${ip?.country || '?'}
ISP: ${ip?.isp || 'Unknown'}
Browser: ${b?.browser || 'Unknown'}
OS: ${b?.os || 'Unknown'}
Device: ${b?.device || 'Unknown'}
Screen: ${b?.screenRes || 'Unknown'}
Language: ${b?.language || 'Unknown'}
Timezone: ${b?.timezone || 'Unknown'}
User Agent: ${b?.userAgent || 'Unknown'}
`.trim();
  }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ClientInfo;
}

