/**
 * NFC Toolkit — Utility Functions
 * Helpers for NDEF parsing, WiFi config encoding, social media URLs, etc.
 */

const NFCUtils = {
  /**
   * URI protocol prefixes as defined in the NFC Forum URI Record Type Definition.
   */
  URI_PREFIXES: [
    '', 'http://www.', 'https://www.', 'http://', 'https://',
    'tel:', 'mailto:', 'ftp://anonymous:anonymous@', 'ftp://ftp.',
    'ftps://', 'sftp://', 'smb://', 'nfs://', 'ftp://', 'dav://',
    'news:', 'telnet://', 'imap:', 'rtsp://', 'urn:', 'pop:',
    'sip:', 'sips:', 'tftp:', 'btspp://', 'btl2cap://',
    'btgoep://', 'tcpobex://', 'irdaobex://', 'file://',
    'urn:epc:id:', 'urn:epc:tag:', 'urn:epc:pat:', 'urn:epc:raw:',
    'urn:epc:', 'urn:nfc:'
  ],

  /**
   * Social media URL templates
   */
  SOCIAL_TEMPLATES: {
    instagram: 'https://instagram.com/{username}',
    twitter: 'https://x.com/{username}',
    tiktok: 'https://tiktok.com/@{username}',
    facebook: 'https://facebook.com/{username}',
    linkedin: 'https://linkedin.com/in/{username}',
    youtube: 'https://youtube.com/@{username}',
    snapchat: 'https://snapchat.com/add/{username}',
    telegram: 'https://t.me/{username}',
  },

  /**
   * Build a social media profile URL from platform and username
   */
  buildSocialUrl(platform, username) {
    const template = this.SOCIAL_TEMPLATES[platform];
    if (!template) return username; // fallback: treat as direct URL
    // Strip leading @ if present
    const cleanUsername = username.replace(/^@/, '');
    return template.replace('{username}', cleanUsername);
  },

  /**
   * Build a mailto: URI with optional subject and body
   */
  buildMailtoUrl(email, subject, body) {
    let url = `mailto:${email}`;
    const params = [];
    if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
    if (body) params.push(`body=${encodeURIComponent(body)}`);
    if (params.length > 0) url += '?' + params.join('&');
    return url;
  },

  /**
   * Build an sms: URI with optional body
   */
  buildSmsUrl(number, body) {
    let url = `sms:${number}`;
    if (body) url += `?body=${encodeURIComponent(body)}`;
    return url;
  },

  /**
   * Build WiFi configuration as a MIME record payload.
   * Uses the standard "application/vnd.wfa.wsc" MIME type format.
   * For simplicity, we'll use a text-based WiFi URI scheme instead:
   * WIFI:T:WPA;S:mynetwork;P:mypass;;
   */
  buildWifiConfig(ssid, password, encryption, hidden) {
    let config = `WIFI:T:${encryption};S:${ssid};`;
    if (password) config += `P:${password};`;
    if (hidden) config += `H:true;`;
    config += ';';
    return config;
  },

  /**
   * Parse NDEF record data based on record type.
   */
  parseNdefRecord(record) {
    const result = {
      type: record.recordType,
      mediaType: record.mediaType || null,
      data: null,
      displayType: 'Անհայտ',
    };

    try {
      switch (record.recordType) {
        case 'text': {
          const decoder = new TextDecoder(record.encoding || 'utf-8');
          result.data = decoder.decode(record.data);
          result.displayType = 'Տեքստ';
          break;
        }
        case 'url': {
          const decoder = new TextDecoder();
          result.data = decoder.decode(record.data);
          result.displayType = 'URL';

          // Detect specific URL types
          if (result.data.startsWith('tel:')) {
            result.displayType = 'Հեռախոսահամար';
            result.data = result.data.replace('tel:', '');
          } else if (result.data.startsWith('mailto:')) {
            result.displayType = 'Էլ. նամակ';
          } else if (result.data.startsWith('sms:')) {
            result.displayType = 'SMS';
          } else if (result.data.startsWith('geo:')) {
            result.displayType = 'Տեղադրություն';
          }
          break;
        }
        case 'mime': {
          if (record.mediaType === 'application/vnd.wfa.wsc') {
            result.displayType = 'WiFi կարգավորում';
            try {
              const decoder = new TextDecoder();
              result.data = decoder.decode(record.data);
            } catch {
              result.data = this.bufferToHex(record.data);
            }
          } else if (record.mediaType && record.mediaType.startsWith('text/')) {
            try {
              const decoder = new TextDecoder();
              result.data = decoder.decode(record.data);
            } catch {
              result.data = this.bufferToHex(record.data);
            }
            result.displayType = `MIME (${record.mediaType})`;
          } else {
            result.displayType = `MIME (${record.mediaType || 'անհայտ'})`;
            result.data = this.bufferToHex(record.data);
          }
          break;
        }
        case 'smart-poster': {
          result.displayType = 'Smart Poster';
          try {
            const decoder = new TextDecoder();
            result.data = decoder.decode(record.data);
          } catch {
            result.data = this.bufferToHex(record.data);
          }
          break;
        }
        case 'absolute-url': {
          try {
            const decoder = new TextDecoder();
            result.data = decoder.decode(record.data);
          } catch {
            result.data = this.bufferToHex(record.data);
          }
          result.displayType = 'Բացարձակ URL';
          break;
        }
        case 'empty': {
          result.displayType = 'Դատարկ';
          result.data = '(դատարկ գրառում)';
          break;
        }
        default: {
          // External types or unknown
          if (record.recordType && record.recordType.includes(':')) {
            result.displayType = `Արտաքին (${record.recordType})`;
          }
          try {
            const decoder = new TextDecoder();
            result.data = decoder.decode(record.data);
          } catch {
            result.data = this.bufferToHex(record.data);
          }
          break;
        }
      }
    } catch (e) {
      result.data = `Սխալ վերլուծության ժամանակ՝ ${e.message}`;
    }

    return result;
  },

  /**
   * Convert an ArrayBuffer or DataView to hex string
   */
  bufferToHex(buffer) {
    if (!buffer) return '';
    const bytes = buffer instanceof DataView
      ? new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
      : new Uint8Array(buffer);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join(' ');
  },

  /**
   * Validate a MAC address format (AA:BB:CC:DD:EE:FF)
   */
  isValidMac(mac) {
    return /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(mac);
  },

  /**
   * Validate a URL
   */
  isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Validate an email address
   */
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  /**
   * Validate a phone number (loose check)
   */
  isValidPhone(phone) {
    return /^[\+]?[\d\s\-\(\)]{7,20}$/.test(phone.trim());
  },

  /**
   * Sanitize phone number for tel: URI
   */
  sanitizePhone(phone) {
    return phone.replace(/[\s\-\(\)]/g, '');
  },

  /**
   * Format bytes to human-readable
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(1)) + ' ' + sizes[i];
  }
};
