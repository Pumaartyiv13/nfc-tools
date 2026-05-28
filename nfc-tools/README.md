# NFC Toolkit 📡

A free, open-source web-based NFC tag reader and writer. No app download required — works directly in your browser.

## ✨ Features

- **📖 Read Tags** — Scan NFC tags and view all NDEF records, serial numbers, and tag info
- **🔗 Write URL** — Write website links to NFC tags
- **📝 Write Text** — Store plain text messages
- **📶 WiFi Config** — Share WiFi credentials via NFC tap
- **📞 Phone Number** — Quick-dial on tap
- **✉️ Email** — Open compose window on tap
- **💬 SMS** — Pre-fill SMS messages
- **🌐 Social Media** — Link to Instagram, Twitter, TikTok, and more
- **🔵 Bluetooth** — Write Bluetooth pairing info
- **⚙️ Custom Data** — Write arbitrary NDEF records
- **📋 Clone Tag** — Copy data from one tag to another
- **🗑️ Erase Tag** — Wipe all data from a tag

## 🌐 Browser Support

Web NFC is only supported on **Chromium-based browsers on Android** (Chrome 89+, Edge, Samsung Internet).

| Browser | Supported |
|:---|:---:|
| Chrome for Android | ✅ |
| Edge for Android | ✅ |
| Samsung Internet | ✅ |
| Chrome Desktop | ❌ |
| Safari (iOS/Mac) | ❌ |
| Firefox | ❌ |

## 🚀 Deployment

### GitHub Pages (Recommended)

1. Create a new GitHub repository
2. Push this project:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/nfc-tools.git
   git push -u origin main
   ```
3. Go to **Settings → Pages → Deploy from branch → main**
4. Your site will be available at `https://YOUR_USERNAME.github.io/nfc-tools/`

### Local Development

```bash
npx -y serve .
```

## 📄 License

MIT License — free to use, modify, and distribute.
