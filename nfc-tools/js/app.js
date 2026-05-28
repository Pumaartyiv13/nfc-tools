/**
 * NFC Toolkit — Main Application (PWA)
 * Handles routing, UI interactions, form submissions, NFC operations,
 * service worker registration, and PWA install prompt.
 */

(function () {
  'use strict';

  // ============================
  // Initialize
  // ============================
  const nfc = new NFCManager();
  let currentSection = 'home';
  let cloneStep = 1;
  let deferredInstallPrompt = null;
  const isMobile = window.innerWidth <= 768;

  // ============================
  // DOM Ready
  // ============================
  document.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();
    checkBrowserCompat();
    initRouter();
    initSidebar();
    initBottomNav();
    initReadSection();
    initWriteForms();
    initWriteTabsMobile();
    initSocialPlatformToggle();
    initCustomTypeToggle();
    initCloneSection();
    initEraseSection();
    initRippleEffect();
    initPWAInstall();
  });

  // ============================
  // Service Worker Registration
  // ============================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then((reg) => {
            console.log('SW registered:', reg.scope);
          })
          .catch((err) => {
            console.log('SW registration failed:', err);
          });
      });
    }
  }

  // ============================
  // PWA Install Prompt
  // ============================
  function initPWAInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;

      // Show custom install banner
      const prompt = document.getElementById('install-prompt');
      if (prompt) {
        setTimeout(() => prompt.classList.add('show'), 2000);
      }
    });

    const btnInstall = document.getElementById('btn-install');
    const btnDismiss = document.getElementById('btn-install-dismiss');

    if (btnInstall) {
      btnInstall.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          showToast('success', 'Հավելվածը հաջողությամբ տեղադրվեց:');
        }
        deferredInstallPrompt = null;
        document.getElementById('install-prompt').classList.remove('show');
      });
    }

    if (btnDismiss) {
      btnDismiss.addEventListener('click', () => {
        document.getElementById('install-prompt').classList.remove('show');
      });
    }

    // Hide banner if already installed
    window.addEventListener('appinstalled', () => {
      const prompt = document.getElementById('install-prompt');
      if (prompt) prompt.classList.remove('show');
      deferredInstallPrompt = null;
    });
  }

  // ============================
  // Browser Compatibility Check
  // ============================
  function checkBrowserCompat() {
    if (!nfc.isSupported()) {
      const banner = document.getElementById('compat-banner');
      if (banner) banner.classList.add('show');
    }
  }

  // ============================
  // Hash Router
  // ============================
  function initRouter() {
    function handleRoute() {
      const hash = window.location.hash.slice(1) || 'home';
      navigateTo(hash);
    }

    window.addEventListener('hashchange', handleRoute);
    handleRoute();
  }

  function navigateTo(sectionId) {
    const isMobileNow = window.innerWidth <= 768;

    // On mobile, redirect individual write sections to combined write page
    if (isMobileNow && sectionId.startsWith('write-')) {
      const writeType = sectionId.replace('write-', '');
      showSection('write');
      activateWriteTab(writeType);
      updateBottomNav('write');
      updateSidebarNav(sectionId);
      nfc.abort();
      return;
    }

    showSection(sectionId);

    // Update nav
    if (isMobileNow) {
      updateBottomNav(sectionId);
    }
    updateSidebarNav(sectionId);

    // Close mobile sidebar
    closeSidebar();

    // Abort any running NFC operations
    nfc.abort();
  }

  function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(sec => {
      sec.classList.remove('active');
    });

    const target = document.getElementById(`section-${sectionId}`);
    if (target) {
      target.classList.add('active');
      currentSection = sectionId;
    } else {
      const home = document.getElementById('section-home');
      if (home) home.classList.add('active');
      currentSection = 'home';
    }
  }

  function updateSidebarNav(sectionId) {
    document.querySelectorAll('.sidebar .nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-section') === sectionId) {
        item.classList.add('active');
      }
    });
  }

  function updateBottomNav(sectionId) {
    // Map sections to bottom nav items
    let navSection = sectionId;
    if (sectionId.startsWith('write')) navSection = 'write';

    document.querySelectorAll('.bottom-nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-section') === navSection) {
        item.classList.add('active');
      }
    });
  }

  // ============================
  // Bottom Navigation (Mobile)
  // ============================
  function initBottomNav() {
    const bottomNav = document.getElementById('bottom-nav');
    if (!bottomNav) return;

    bottomNav.addEventListener('click', (e) => {
      const item = e.target.closest('.bottom-nav-item');
      if (!item) return;
      e.preventDefault();

      const section = item.getAttribute('data-section');
      if (section === 'write') {
        window.location.hash = '#write-url';
      } else {
        window.location.hash = `#${section}`;
      }
    });
  }

  // ============================
  // Mobile Write Tabs
  // ============================
  function initWriteTabsMobile() {
    const writeOptions = document.querySelectorAll('#section-write .write-option');
    writeOptions.forEach(option => {
      option.addEventListener('click', () => {
        const writeType = option.getAttribute('data-write');
        activateWriteTab(writeType);
      });
    });
  }

  function activateWriteTab(writeType) {
    // Update option active state
    document.querySelectorAll('#section-write .write-option').forEach(opt => {
      opt.classList.remove('active');
      if (opt.getAttribute('data-write') === writeType) {
        opt.classList.add('active');
      }
    });

    // Show matching form
    document.querySelectorAll('#section-write .write-form').forEach(form => {
      form.classList.remove('active');
      if (form.getAttribute('data-write-form') === writeType) {
        form.classList.add('active');
      }
    });
  }

  // ============================
  // Sidebar (Desktop/Tablet)
  // ============================
  function initSidebar() {
    const hamburger = document.getElementById('hamburger');
    const overlay = document.getElementById('overlay');

    if (hamburger) {
      hamburger.addEventListener('click', toggleSidebar);
    }
    if (overlay) {
      overlay.addEventListener('click', closeSidebar);
    }
  }

  function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const hamburger = document.getElementById('hamburger');
    const overlay = document.getElementById('overlay');

    sidebar.classList.toggle('open');
    hamburger.classList.toggle('open');
    overlay.classList.toggle('show');
  }

  function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const hamburger = document.getElementById('hamburger');
    const overlay = document.getElementById('overlay');

    if (sidebar) sidebar.classList.remove('open');
    if (hamburger) hamburger.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }

  // ============================
  // Read Section
  // ============================
  function initReadSection() {
    const btnScan = document.getElementById('btn-read-scan');
    const btnAgain = document.getElementById('btn-read-again');

    if (btnScan) btnScan.addEventListener('click', startReadScan);
    if (btnAgain) btnAgain.addEventListener('click', resetReadSection);
  }

  async function startReadScan() {
    const iconContainer = document.getElementById('read-icon-container');
    const status = document.getElementById('read-status');
    const hint = document.getElementById('read-hint');
    const btn = document.getElementById('btn-read-scan');
    const results = document.getElementById('read-results');
    const scanArea = document.getElementById('read-scan-area');

    iconContainer.classList.add('scanning');
    status.textContent = 'Սկանավորում...';
    status.style.color = 'var(--accent-cyan)';
    hint.textContent = 'Պահեք NFC պիտակը սարքի հետևի մասին';
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Սկանավորում...';

    try {
      const result = await nfc.scan();

      // Abort scan after successful read to prevent further callbacks
      nfc.abort();

      status.textContent = 'Պիտակը հաջողությամբ կարդացվեց!';
      status.style.color = 'var(--accent-green)';
      hint.textContent = '';
      iconContainer.classList.remove('scanning');

      displayReadResults(result);

      // Show results, hide scan area with a small delay to ensure DOM updates
      setTimeout(() => {
        scanArea.style.display = 'none';
        results.style.display = 'block';
      }, 50);

      showToast('success', 'NFC պիտակը հաջողությամբ կարդացվեց!');
    } catch (error) {
      iconContainer.classList.remove('scanning');
      status.textContent = 'Սկանավորումը ձախողվեց';
      status.style.color = 'var(--accent-red)';
      hint.textContent = error.message;
      btn.disabled = false;
      btn.innerHTML = '\u{1F4D6} Փորձել կրկին';

      showToast('error', error.message);
    }
  }

  function displayReadResults(result) {
    const container = document.getElementById('read-results-content');
    if (!container) return;

    let html = `
      <div class="result-item">
        <span class="result-label">Սերիական համար</span>
        <span class="result-value">${escapeHtml(result.serialNumber)}</span>
      </div>
      <div class="result-item">
        <span class="result-label">Գրառումներ</span>
        <span class="result-value">${result.recordCount} գրառում(ներ) գտնվեց</span>
      </div>
    `;

    if (result.records && result.records.length > 0) {
      html += '<div class="divider"></div>';
      html += '<h4 style="margin-bottom: var(--space-md); color: var(--text-secondary);">NDEF Գրառումներ</h4>';

      result.records.forEach((record, index) => {
        const displayType = record.displayType || 'Անհայտ';
        const data = record.data || '(տվյալներ չկան)';
        html += `
          <div class="result-record">
            <div class="result-record-type">#${index + 1} \u2014 ${escapeHtml(displayType)}</div>
            <div class="result-record-data">${escapeHtml(String(data))}</div>
          </div>
        `;
      });
    } else {
      html += '<div class="divider"></div>';
      html += '<p style="color: var(--text-muted); text-align: center; padding: var(--space-md);">Պիտակը դատարկ է կամ գրառումներ չեն գտնվել</p>';
    }

    container.innerHTML = html;
  }

  function resetReadSection() {
    const scanArea = document.getElementById('read-scan-area');
    const results = document.getElementById('read-results');
    const iconContainer = document.getElementById('read-icon-container');
    const status = document.getElementById('read-status');
    const hint = document.getElementById('read-hint');
    const btn = document.getElementById('btn-read-scan');

    scanArea.style.display = '';
    results.style.display = 'none';
    iconContainer.classList.remove('scanning');
    status.textContent = 'Պատրաստ է սկանավորման';
    status.style.color = '';
    hint.textContent = 'Սեղմեք ստորև գտնվող կոճակը՝ սկանավորումը սկսելու համար';
    btn.disabled = false;
    btn.innerHTML = '\u{1F4D6} Սկսել սկանավորումը';
  }

  // ============================
  // Write Forms
  // ============================
  function initWriteForms() {
    // Desktop forms
    bindForm('form-write-url', async () => {
      const url = document.getElementById('input-url').value.trim();
      if (!NFCUtils.isValidUrl(url)) throw new Error('Խնդրում ենք մուտքագրել վավեր URL');
      return nfc.writeUrl(url);
    });

    bindForm('form-write-text', async () => {
      const text = document.getElementById('input-text').value;
      if (!text.trim()) throw new Error('Խնդրում ենք մուտքագրել տեքստ');
      return nfc.writeText(text);
    });

    bindForm('form-write-wifi', async () => {
      const ssid = document.getElementById('input-wifi-ssid').value.trim();
      const password = document.getElementById('input-wifi-password').value;
      const encryption = document.getElementById('input-wifi-encryption').value;
      const hidden = document.getElementById('input-wifi-hidden').checked;
      if (!ssid) throw new Error('Խնդրում ենք մուտքագրել ցանցի անունը');
      return nfc.writeWifi(ssid, password, encryption, hidden);
    });

    bindForm('form-write-phone', async () => {
      const phone = document.getElementById('input-phone').value.trim();
      if (!NFCUtils.isValidPhone(phone)) throw new Error('Խնդրում ենք մուտքագրել վավեր հեռախոսահամար');
      return nfc.writePhone(phone);
    });

    bindForm('form-write-email', async () => {
      const email = document.getElementById('input-email').value.trim();
      const subject = document.getElementById('input-email-subject').value.trim();
      const body = document.getElementById('input-email-body').value.trim();
      if (!NFCUtils.isValidEmail(email)) throw new Error('Խնդրում ենք մուտքագրել վավեր էլ. նամակ');
      return nfc.writeEmail(email, subject, body);
    });

    bindForm('form-write-sms', async () => {
      const number = document.getElementById('input-sms-number').value.trim();
      const body = document.getElementById('input-sms-body').value;
      if (!NFCUtils.isValidPhone(number)) throw new Error('Խնդրում ենք մուտքագրել վավեր հեռախոսահամար');
      return nfc.writeSms(number, body);
    });

    bindForm('form-write-social', async () => {
      const platform = document.getElementById('input-social-platform').value;
      if (platform === 'custom') {
        const url = document.getElementById('input-social-custom-url').value.trim();
        if (!NFCUtils.isValidUrl(url)) throw new Error('Խնդրում ենք մուտքագրել վավեր URL');
        return nfc.writeSocialMedia('custom', url);
      } else {
        const username = document.getElementById('input-social-username').value.trim();
        if (!username) throw new Error('Խնդրում ենք մուտքագրել օգտագործողի անունը');
        return nfc.writeSocialMedia(platform, username);
      }
    });

    bindForm('form-write-bluetooth', async () => {
      const mac = document.getElementById('input-bt-mac').value.trim();
      const name = document.getElementById('input-bt-name').value.trim();
      if (!NFCUtils.isValidMac(mac)) throw new Error('Սխալ MAC հասցե (AA:BB:CC:DD:EE:FF)');
      return nfc.writeBluetooth(mac, name);
    });

    bindForm('form-write-custom', async () => {
      const recordType = document.getElementById('input-custom-type').value;
      const data = document.getElementById('input-custom-data').value;
      const mime = document.getElementById('input-custom-mime').value.trim();
      const external = document.getElementById('input-custom-external').value.trim();
      if (!data.trim()) throw new Error('Խնդրում ենք մուտքագրել տվյալներ');
      return nfc.writeCustom(recordType, data, mime, external);
    });

    // Mobile inner forms (same logic, different IDs)
    bindForm('form-write-url-inner', async () => {
      const url = document.getElementById('input-url-m').value.trim();
      if (!NFCUtils.isValidUrl(url)) throw new Error('Խնդրում ենք մուտքագրել վավեր URL');
      return nfc.writeUrl(url);
    });

    bindForm('form-write-text-inner', async () => {
      const text = document.getElementById('input-text-m').value;
      if (!text.trim()) throw new Error('Խնդրում ենք մուտքագրել տեքստ');
      return nfc.writeText(text);
    });

    bindForm('form-write-wifi-inner', async () => {
      const ssid = document.getElementById('input-wifi-ssid-m').value.trim();
      const password = document.getElementById('input-wifi-password-m').value;
      const encryption = document.getElementById('input-wifi-encryption-m').value;
      const hidden = document.getElementById('input-wifi-hidden-m').checked;
      if (!ssid) throw new Error('Խնդրում ենք մուտքագրել ցանցի անունը');
      return nfc.writeWifi(ssid, password, encryption, hidden);
    });

    bindForm('form-write-phone-inner', async () => {
      const phone = document.getElementById('input-phone-m').value.trim();
      if (!NFCUtils.isValidPhone(phone)) throw new Error('Խնդրում ենք մուտքագրել վավեր հեռախոսահամար');
      return nfc.writePhone(phone);
    });

    bindForm('form-write-email-inner', async () => {
      const email = document.getElementById('input-email-m').value.trim();
      const subject = document.getElementById('input-email-subject-m').value.trim();
      const body = document.getElementById('input-email-body-m').value.trim();
      if (!NFCUtils.isValidEmail(email)) throw new Error('Խնդրում ենք մուտքագրել վավեր էլ. նամակ');
      return nfc.writeEmail(email, subject, body);
    });

    bindForm('form-write-sms-inner', async () => {
      const number = document.getElementById('input-sms-number-m').value.trim();
      const body = document.getElementById('input-sms-body-m').value;
      if (!NFCUtils.isValidPhone(number)) throw new Error('Խնդրում ենք մուտքագրել վավեր հեռախոսահամար');
      return nfc.writeSms(number, body);
    });

    bindForm('form-write-social-inner', async () => {
      const platform = document.getElementById('input-social-platform-m').value;
      if (platform === 'custom') {
        const url = document.getElementById('input-social-custom-url-m').value.trim();
        if (!NFCUtils.isValidUrl(url)) throw new Error('Խնդրում ենք մուտքագրել վավեր URL');
        return nfc.writeSocialMedia('custom', url);
      } else {
        const username = document.getElementById('input-social-username-m').value.trim();
        if (!username) throw new Error('Խնդրում ենք մուտքագրել օգտագործողի անունը');
        return nfc.writeSocialMedia(platform, username);
      }
    });

    bindForm('form-write-bluetooth-inner', async () => {
      const mac = document.getElementById('input-bt-mac-m').value.trim();
      const name = document.getElementById('input-bt-name-m').value.trim();
      if (!NFCUtils.isValidMac(mac)) throw new Error('Սխալ MAC հասցե');
      return nfc.writeBluetooth(mac, name);
    });

    bindForm('form-write-custom-inner', async () => {
      const recordType = document.getElementById('input-custom-type-m').value;
      const data = document.getElementById('input-custom-data-m').value;
      const mime = document.getElementById('input-custom-mime-m').value.trim();
      const external = document.getElementById('input-custom-external-m').value.trim();
      if (!data.trim()) throw new Error('Խնդրում ենք մուտքագրել տվյալներ');
      return nfc.writeCustom(recordType, data, mime, external);
    });
  }

  function bindForm(formId, handler) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;

      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Հպեք NFC պիտակը...';

      showToast('info', 'Պահեք NFC պիտակը սարքի մոտ...');

      try {
        await handler();
        showToast('success', 'Տվյալները հաջողությամբ գրվեցին NFC պիտակին!');
        btn.innerHTML = '\u2705 Գրվեց!';
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.disabled = false;
        }, 2000);
      } catch (error) {
        showToast('error', error.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  // ============================
  // Social Platform Toggle (both desktop & mobile)
  // ============================
  function initSocialPlatformToggle() {
    setupSocialToggle('input-social-platform', 'social-username-group', 'social-custom-group', 'social-url-preview');
    setupSocialToggle('input-social-platform-m', 'social-username-group-m', 'social-custom-group-m', 'social-url-preview-m');
  }

  function setupSocialToggle(selectId, usernameGroupId, customGroupId, previewId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    select.addEventListener('change', () => {
      const isCustom = select.value === 'custom';
      const ug = document.getElementById(usernameGroupId);
      const cg = document.getElementById(customGroupId);
      const hint = document.getElementById(previewId);

      if (ug) ug.style.display = isCustom ? 'none' : 'block';
      if (cg) cg.style.display = isCustom ? 'block' : 'none';

      if (hint && !isCustom) {
        const template = NFCUtils.SOCIAL_TEMPLATES[select.value];
        if (template) {
          hint.textContent = `URL: ${template.replace('{username}', 'yourname')}`;
        }
      }
    });
  }

  // ============================
  // Custom Type Toggle (both desktop & mobile)
  // ============================
  function initCustomTypeToggle() {
    setupCustomToggle('input-custom-type', 'custom-mime-group', 'custom-external-group');
    setupCustomToggle('input-custom-type-m', 'custom-mime-group-m', 'custom-external-group-m');
  }

  function setupCustomToggle(selectId, mimeGroupId, externalGroupId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    select.addEventListener('change', () => {
      const mg = document.getElementById(mimeGroupId);
      const eg = document.getElementById(externalGroupId);
      if (mg) mg.style.display = select.value === 'mime' ? 'block' : 'none';
      if (eg) eg.style.display = select.value === 'external' ? 'block' : 'none';
    });
  }

  // ============================
  // Clone Section
  // ============================
  function initCloneSection() {
    const btnClone = document.getElementById('btn-clone');
    if (!btnClone) return;
    btnClone.addEventListener('click', handleClone);
  }

  async function handleClone() {
    const iconContainer = document.getElementById('clone-icon-container');
    const status = document.getElementById('clone-status');
    const hint = document.getElementById('clone-hint');
    const btn = document.getElementById('btn-clone');
    const step1 = document.getElementById('clone-step-1');
    const step2 = document.getElementById('clone-step-2');

    if (cloneStep === 1) {
      iconContainer.classList.add('scanning');
      status.textContent = 'Կարդալում է աղբյուրի պիտակը...';
      hint.textContent = 'Պահեք աղբյուրի NFC պիտակը սարքին մոտ';
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Կարդալում...';

      try {
        const result = await nfc.cloneRead();
        step1.classList.remove('active');
        step1.classList.add('done');
        step2.classList.add('active');
        iconContainer.classList.remove('scanning');
        status.textContent = `Աղբյուրը կարդացվեց! (${result.recordCount} գրառում)`;
        status.style.color = 'var(--accent-green)';
        hint.textContent = 'Հիմա սեղմեք կոճակը՝ թիրախին պիտակին գրելու համար';
        btn.innerHTML = '\u{1F4CB} Գրել թիրախին պիտակին';
        btn.disabled = false;
        cloneStep = 2;
        showToast('success', `Աղբյուրի պիտակը կարդացվեց՝ ${result.recordCount} գրառում(ներ)`);
      } catch (error) {
        iconContainer.classList.remove('scanning');
        status.textContent = 'Կարդալումը ձախողվեց';
        status.style.color = 'var(--accent-red)';
        hint.textContent = error.message;
        btn.innerHTML = '\u{1F4CB} Փորձել կրկին';
        btn.disabled = false;
        showToast('error', error.message);
      }
    } else if (cloneStep === 2) {
      iconContainer.classList.add('scanning');
      status.textContent = 'Գրվում է թիրախին պիտակին...';
      status.style.color = 'var(--accent-cyan)';
      hint.textContent = 'Պահեք թիրախին NFC պիտակը սարքին մոտ';
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Գրվում...';

      try {
        await nfc.cloneWrite();
        iconContainer.classList.remove('scanning');
        step2.classList.remove('active');
        step2.classList.add('done');
        status.textContent = 'Պիտակը հաջողությամբ կրկնվեց!';
        status.style.color = 'var(--accent-green)';
        hint.textContent = '';
        btn.innerHTML = '\u{1F504} Կրկնել այլ պիտակ';
        btn.disabled = false;
        cloneStep = 1;

        setTimeout(() => {
          step1.classList.remove('done');
          step1.classList.add('active');
          step2.classList.remove('done');
          status.textContent = 'Քայլ 1՝ Կարդալ աղբյուրի պիտակը';
          status.style.color = '';
          hint.textContent = 'Սեղմեք կոճակը՝ աղբյուրի պիտակը կարդալու համար';
          btn.innerHTML = '\u{1F4CB} Սկսել կրկնումը';
        }, 3000);

        showToast('success', 'NFC պիտակը հաջողությամբ կրկնվեց!');
      } catch (error) {
        iconContainer.classList.remove('scanning');
        status.textContent = 'Գրումը ձախողվեց';
        status.style.color = 'var(--accent-red)';
        hint.textContent = error.message;
        btn.innerHTML = '\u{1F4CB} Փորձել կրկին';
        btn.disabled = false;
        showToast('error', error.message);
      }
    }
  }

  // ============================
  // Erase Section
  // ============================
  function initEraseSection() {
    const btnErase = document.getElementById('btn-erase');
    if (!btnErase) return;
    btnErase.addEventListener('click', handleErase);
  }

  async function handleErase() {
    const iconContainer = document.getElementById('erase-icon-container');
    const status = document.getElementById('erase-status');
    const hint = document.getElementById('erase-hint');
    const btn = document.getElementById('btn-erase');

    if (!confirm('Վստահ՞ եք որ ցանկանում եք ջնջել այս NFC պիտակը՟ Սա հնարավոր չէ հետ վերադարձնել։')) {
      return;
    }

    iconContainer.classList.add('scanning');
    status.textContent = 'Ջնջվում է...';
    status.style.color = 'var(--accent-orange)';
    hint.textContent = 'Պահեք NFC պիտակը սարքին մոտ';
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Ջնջվում...';

    try {
      await nfc.erase();
      iconContainer.classList.remove('scanning');
      status.textContent = 'Պիտակը ջնջվեց!';
      status.style.color = 'var(--accent-green)';
      hint.textContent = 'Բոլոր տվյալները հեռացվեցին պիտակից';
      btn.innerHTML = '\u2705 Պատրաստ է!';

      setTimeout(() => {
        status.textContent = 'Պատրաստ է ջնջման';
        status.style.color = '';
        hint.textContent = 'Սա մշտապես կջնջի բոլոր տվյալները պիտակից';
        btn.innerHTML = '\u{1F5D1}\uFE0F Ջնջել պիտակը';
        btn.disabled = false;
      }, 3000);

      showToast('success', 'NFC պիտակը հաջողությամբ ջնջվեց!');
    } catch (error) {
      iconContainer.classList.remove('scanning');
      status.textContent = 'Ջնջումը ձախողվեց';
      status.style.color = 'var(--accent-red)';
      hint.textContent = error.message;
      btn.innerHTML = '\u{1F5D1}\uFE0F Փորձել կրկին';
      btn.disabled = false;
      showToast('error', error.message);
    }
  }

  // ============================
  // Toast Notifications
  // ============================
  function showToast(type, message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: '\u2705',
      error: '\u274C',
      info: '\u2139\uFE0F',
      warning: '\u26A0\uFE0F'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || '\u2139\uFE0F'}</span>
      <span class="toast-message">${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove());
    }, 4000);
  }

  // ============================
  // Ripple Effect
  // ============================
  function initRippleEffect() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn');
      if (!btn) return;

      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  // ============================
  // Helpers
  // ============================
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Expose for debugging
  window.NFCToolkitApp = { nfc, showToast };

})();
