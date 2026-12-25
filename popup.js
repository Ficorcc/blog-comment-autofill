'use strict';

const DEFAULTS = {
  profile: { nickname: '', email: '', url: '' },
  autoFill: true,
  disabledHosts: []
};

const els = {
  host: document.getElementById('host'),
  siteAuto: document.getElementById('siteAuto'),
  globalAuto: document.getElementById('globalAuto'),
  fillNow: document.getElementById('fillNow'),
  status: document.getElementById('status'),
  openOptions: document.getElementById('openOptions'),
  profileHint: document.getElementById('profileHint')
};

let currentTab = null;

function normalizeHost(host) {
  return String(host || '').trim().toLowerCase().replace(/^www\./, '');
}

function setStatus(text, tone) {
  els.status.textContent = text || '';
  els.status.dataset.tone = tone || '';
}

function readTabHost(tab) {
  try {
    const parsed = new URL(tab && tab.url ? tab.url : '');
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return normalizeHost(parsed.hostname);
  } catch (error) {
    return '';
  }
}

function sendFill(tabId) {
  chrome.tabs.sendMessage(tabId, { type: 'FILL_NOW' }, response => {
    if (chrome.runtime.lastError || !response) {
      setStatus('当前页面没有可填充的内容，必要时刷新页面后再试。', 'warn');
      return;
    }
    if (response.filled > 0) setStatus(`已填充 ${response.filled} 个字段`, 'ok');
    else setStatus('页面上没有空的、可识别的评论字段。', 'warn');
  });
}

async function init() {
  const [tabs, stored] = await Promise.all([chrome.tabs.query({ active: true, currentWindow: true }), chrome.storage.sync.get(DEFAULTS)]);
  currentTab = tabs[0] || null;

  const profile = stored.profile || {};
  const disabledHosts = Array.isArray(stored.disabledHosts) ? stored.disabledHosts : [];
  const autoFill = stored.autoFill !== false;
  const host = readTabHost(currentTab);

  els.host.textContent = host || '此页面不支持';
  els.globalAuto.checked = autoFill;

  if (host) {
    els.siteAuto.disabled = false;
    els.siteAuto.checked = !disabledHosts.includes(host);
    els.fillNow.disabled = false;
  }

  const hasProfile = ['nickname', 'email', 'url'].some(key => String(profile[key] || '').trim());
  els.profileHint.textContent = hasProfile ? '' : '还没有设置身份信息，点击上方链接填写。';

  els.siteAuto.addEventListener('change', async () => {
    if (!host) return;
    const { disabledHosts: current = [] } = await chrome.storage.sync.get({ disabledHosts: [] });
    const next = new Set(Array.isArray(current) ? current : []);
    if (els.siteAuto.checked) next.delete(host);
    else next.add(host);
    await chrome.storage.sync.set({ disabledHosts: [...next] });
    setStatus(els.siteAuto.checked ? '已恢复本站点自动填充' : '已在本站点停用自动填充', 'ok');
    if (els.siteAuto.checked && currentTab && currentTab.id) sendFill(currentTab.id);
  });

  els.globalAuto.addEventListener('change', async () => {
    await chrome.storage.sync.set({ autoFill: els.globalAuto.checked });
    setStatus(els.globalAuto.checked ? '已开启所有站点自动填充' : '已关闭所有站点自动填充', 'ok');
  });

  els.fillNow.addEventListener('click', () => {
    if (!currentTab || !currentTab.id) {
      setStatus('无法访问当前标签页。', 'warn');
      return;
    }
    sendFill(currentTab.id);
  });

  els.openOptions.addEventListener('click', () => chrome.runtime.openOptionsPage());
}

init();
