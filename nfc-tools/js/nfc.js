/**
 * NFC Toolkit — NFC Manager
 * Wrapper around the Web NFC API for read, write, clone, and erase operations.
 */

class NFCManager {
  constructor() {
    this._reader = null;
    this._abortController = null;
    this._cloneData = null;
  }

  /**
   * Check if Web NFC is supported in the current browser
   */
  isSupported() {
    return 'NDEFReader' in window;
  }

  /**
   * Abort any active NFC operation
   */
  abort() {
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
  }

  /**
   * Scan and read an NFC tag.
   * Returns a promise that resolves with { serialNumber, message }
   */
  async scan() {
    if (!this.isSupported()) {
      throw new Error('Web NFC-ն չի աջակցվում այս բրաուզերում');
    }

    this.abort();
    this._abortController = new AbortController();
    this._reader = new NDEFReader();

    return new Promise(async (resolve, reject) => {
      try {
        await this._reader.scan({ signal: this._abortController.signal });

        this._reader.onreading = (event) => {
          const { serialNumber, message } = event;
          const records = [];

          for (const record of message.records) {
            records.push(NFCUtils.parseNdefRecord(record));
          }

          resolve({
            serialNumber: serialNumber || 'N/A',
            recordCount: message.records.length,
            records
          });
        };

        this._reader.onreadingerror = () => {
          reject(new Error('Չհաջողվեց կարդալ NFC պիտակը։ Փորձեք պահել պիտակը անշարժ'));
        };
      } catch (error) {
        if (error.name === 'AbortError') {
          reject(new Error('Սկանավորումը չեղարկվեց'));
        } else if (error.name === 'NotAllowedError') {
          reject(new Error('NFC թույլտվությունը մերժվեց։ Խնդրում ենք թույլատրել NFC-ի հասանելիությունը։'));
        } else {
          reject(new Error(`Սկանավորումը ձախողվեց՝ ${error.message}`));
        }
      }
    });
  }

  /**
   * Write a URL to an NFC tag
   */
  async writeUrl(url) {
    return this._write({
      records: [{ recordType: 'url', data: url }]
    });
  }

  /**
   * Write plain text to an NFC tag
   */
  async writeText(text) {
    return this._write({
      records: [{ recordType: 'text', data: text }]
    });
  }

  /**
   * Write WiFi configuration to an NFC tag
   */
  async writeWifi(ssid, password, encryption, hidden) {
    const wifiConfig = NFCUtils.buildWifiConfig(ssid, password, encryption, hidden);
    return this._write({
      records: [{
        recordType: 'mime',
        mediaType: 'application/vnd.wfa.wsc',
        data: new TextEncoder().encode(wifiConfig)
      }]
    });
  }

  /**
   * Write a phone number (tel: URI) to an NFC tag
   */
  async writePhone(number) {
    const sanitized = NFCUtils.sanitizePhone(number);
    return this._write({
      records: [{ recordType: 'url', data: `tel:${sanitized}` }]
    });
  }

  /**
   * Write an email address (mailto: URI) to an NFC tag
   */
  async writeEmail(email, subject, body) {
    const mailtoUrl = NFCUtils.buildMailtoUrl(email, subject, body);
    return this._write({
      records: [{ recordType: 'url', data: mailtoUrl }]
    });
  }

  /**
   * Write an SMS action to an NFC tag
   */
  async writeSms(number, body) {
    const smsUrl = NFCUtils.buildSmsUrl(NFCUtils.sanitizePhone(number), body);
    return this._write({
      records: [{ recordType: 'url', data: smsUrl }]
    });
  }

  /**
   * Write a social media profile link to an NFC tag
   */
  async writeSocialMedia(platform, username) {
    let url;
    if (platform === 'custom') {
      url = username; // username is actually a URL in this case
    } else {
      url = NFCUtils.buildSocialUrl(platform, username);
    }
    return this._write({
      records: [{ recordType: 'url', data: url }]
    });
  }

  /**
   * Write Bluetooth pairing info to an NFC tag
   * Uses a simplified approach with mime type
   */
  async writeBluetooth(macAddress, deviceName) {
    const data = deviceName ? `${macAddress}|${deviceName}` : macAddress;
    return this._write({
      records: [{
        recordType: 'mime',
        mediaType: 'application/vnd.bluetooth.ep.oob',
        data: new TextEncoder().encode(data)
      }]
    });
  }

  /**
   * Write custom NDEF record(s)
   */
  async writeCustom(recordType, data, mimeType, externalType) {
    const record = {};

    switch (recordType) {
      case 'text':
        record.recordType = 'text';
        record.data = data;
        break;
      case 'url':
        record.recordType = 'url';
        record.data = data;
        break;
      case 'mime':
        record.recordType = 'mime';
        record.mediaType = mimeType || 'application/octet-stream';
        record.data = new TextEncoder().encode(data);
        break;
      case 'external':
        record.recordType = externalType || 'example.com:custom';
        record.data = new TextEncoder().encode(data);
        break;
      default:
        record.recordType = 'text';
        record.data = data;
    }

    return this._write({ records: [record] });
  }

  /**
   * Clone an NFC tag (2-step process)
   * Step 1: Read source tag data
   * Step 2: Write that data to a target tag
   */
  async cloneRead() {
    const result = await this.scan();
    this._cloneData = result;
    return result;
  }

  async cloneWrite() {
    if (!this._cloneData || !this._cloneData.records) {
      throw new Error('Կրկնման տվյալներ չկան։ Նախ կարդացեք աղբյուրի պիտակը։');
    }

    // Rebuild NDEF records from parsed data
    const records = this._cloneData.records.map(parsed => {
      const record = {};
      if (parsed.type === 'text') {
        record.recordType = 'text';
        record.data = parsed.data;
      } else if (parsed.type === 'url' || parsed.type === 'absolute-url') {
        record.recordType = 'url';
        record.data = parsed.data;
      } else if (parsed.type === 'mime') {
        record.recordType = 'mime';
        record.mediaType = parsed.mediaType || 'application/octet-stream';
        record.data = new TextEncoder().encode(parsed.data || '');
      } else {
        // Default: write as text
        record.recordType = 'text';
        record.data = parsed.data || '';
      }
      return record;
    });

    return this._write({ records });
  }

  /**
   * Erase an NFC tag by writing an empty NDEF message
   */
  async erase() {
    return this._write({
      records: [{ recordType: 'empty' }]
    });
  }

  /**
   * Internal write method
   */
  async _write(message) {
    if (!this.isSupported()) {
      throw new Error('Web NFC-ն չի աջակցվում այս բրաուզերում');
    }

    this.abort();
    this._abortController = new AbortController();

    try {
      const writer = new NDEFReader();
      await writer.write(message, { signal: this._abortController.signal });
      return true;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Գրումը չեղարկվեց');
      } else if (error.name === 'NotAllowedError') {
        throw new Error('NFC թույլտվությունը մերժվեց։ Խնդրում ենք թույլատրել NFC-ի հասանելիությունը։');
      } else if (error.name === 'NotReadableError') {
        throw new Error('Պիտակը գրելի չէ կամ կողպված է։');
      } else {
        throw new Error(`Գրումը ձախողվեց՝ ${error.message}`);
      }
    }
  }
}
