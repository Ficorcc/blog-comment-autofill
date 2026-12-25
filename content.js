(() => {
  'use strict';

  const { classifyField, normalizeUrl, normalizeHost } = globalThis.BlogAutofillMatcher;

  const DEFAULTS = {
    profile: { nickname: '', email: '', url: '' },
    autoFill: true,
    disabledHosts: []
  };

  const ALLOWED_TYPES = new Set(['text', 'email', 'url']);
  const SKIP_FIELD = /(search|query|keyword|subject|captcha|\bcard\b|billing|payment|验证码|搜索|查询|关键词|支付|付款|银行卡|信用卡|密码|password)/i;
  const SKIP_FORM = /(login|log-?in|sign-?in|sign-?up|signup|register|auth|password|search|checkout|billing|payment)/i;
  const REFILL_DELAY = 400;

  const host = normalizeHost(location.hostname);
  let settings = null;
  let timer = null;

  // 有些评论组件（如 Halo 的 comment-widget）把表单放在开放 Shadow DOM 里，
  // document.querySelectorAll 看不到，需要把各层 shadowRoot 也纳入查找范围。
  const shadowRoots = [];

  function registerShadowRoot(shadowRoot) {
    if (shadowRoots.includes(shadowRoot)) return;
    shadowRoots.push(shadowRoot);
    observer.observe(shadowRoot, { childList: true, subtree: true });
    collectShadowRoots(shadowRoot);
  }

  function collectShadowRoots(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    if (root.nodeType === Node.ELEMENT_NODE && root.shadowRoot) registerShadowRoot(root.shadowRoot);
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) registerShadowRoot(el.shadowRoot);
    }
  }

  function isVisible(el) {
    if (!el.getClientRects().length) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  }

  function attributeText(el) {
    return [el.getAttribute('name'), el.id, el.getAttribute('data-name')]
      .filter(Boolean)
      .join(' ');
  }

  function labelText(el) {
    const parts = [];
    if (el.id) {
      const escaped = globalThis.CSS && CSS.escape ? CSS.escape(el.id) : el.id;
      const root = el.getRootNode();
      const explicit = root && root.querySelector ? root.querySelector(`label[for="${escaped}"]`) : null;
      if (explicit) parts.push(explicit.textContent);
    }
    const wrapping = el.closest('label');
    if (wrapping) parts.push(wrapping.textContent);
    parts.push(el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('title'));
    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  function isSkipped(el, attrs, label) {
    const form = el.closest('form');
    if (form) {
      const password = form.querySelector(
        'input[type="password"], input[autocomplete="current-password"], input[autocomplete="new-password"]'
      );
      if (password) return true;
      if (form.querySelector('input[type="search"]')) return true;
      const signature = [
        form.getAttribute('action'),
        form.id,
        form.getAttribute('name'),
        form.getAttribute('class')
      ]
        .filter(Boolean)
        .join(' ');
      if (SKIP_FORM.test(signature)) return true;
    }
    return SKIP_FIELD.test(`${attrs} ${label}`);
  }

  function setNativeValue(el, value) {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (descriptor && descriptor.set) descriptor.set.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fillAll(force) {
    if (!settings) return 0;
    // 自定义元素可能在挂载之后才创建嵌套 shadowRoot，这里补一次扫描。
    collectShadowRoots(document);

    if (!force) {
      if (settings.autoFill === false) return 0;
      const disabled = Array.isArray(settings.disabledHosts) ? settings.disabledHosts : [];
      if (disabled.includes(host)) return 0;
    }

    const profile = settings.profile || {};
    const values = {
      nickname: String(profile.nickname || '').trim(),
      email: String(profile.email || '').trim(),
      url: normalizeUrl(profile.url)
    };
    if (!values.nickname && !values.email && !values.url) return 0;

    let filled = 0;
    const roots = [document];
    for (const shadowRoot of shadowRoots) {
      if (shadowRoot.host && shadowRoot.host.isConnected) roots.push(shadowRoot);
    }
    for (const root of roots) {
    for (const el of root.querySelectorAll('input')) {
      if (!(el instanceof HTMLInputElement)) continue;
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (!ALLOWED_TYPES.has(type)) continue;
      if (el.disabled || el.readOnly) continue;
      if (el.value.trim() !== '') continue;
      if (!isVisible(el)) continue;

      const attrs = attributeText(el);
      const label = labelText(el);
      if (isSkipped(el, attrs, label)) continue;

      const key = classifyField({
        type,
        attrs,
        autocomplete: (el.getAttribute('autocomplete') || '').toLowerCase(),
        label
      });
      if (!key || !values[key]) continue;

      setNativeValue(el, values[key]);
      filled += 1;
    }
    }
    return filled;
  }

  function scheduleFill() {
    clearTimeout(timer);
    timer = setTimeout(() => fillAll(false), REFILL_DELAY);
  }

  chrome.storage.sync.get(DEFAULTS, stored => {
    settings = stored;
    fillAll(false);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !settings) return;
    for (const key of Object.keys(changes)) settings[key] = changes[key].newValue;
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.type === 'FILL_NOW') {
      sendResponse({ filled: fillAll(true), host });
    }
  });

  // 评论表单常由脚本异步插入，或点击“回复”后才出现。
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) collectShadowRoots(node);
      }
    }
    scheduleFill();
  });
  collectShadowRoots(document);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { collectShadowRoots(document); fillAll(false); }, { once: true });
  window.addEventListener('load', () => { collectShadowRoots(document); fillAll(false); }, { once: true });
})();
