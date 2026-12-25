'use strict';

const DEFAULTS = {
  profile: { nickname: '', email: '', url: '' },
  autoFill: true,
  disabledHosts: []
};

const els = {
  form: document.getElementById('profileForm'),
  nickname: document.getElementById('nickname'),
  email: document.getElementById('email'),
  url: document.getElementById('url'),
  autoFill: document.getElementById('autoFill'),
  status: document.getElementById('status'),
  hostList: document.getElementById('hostList'),
  emptyHosts: document.getElementById('emptyHosts')
};

let disabledHosts = [];
let statusTimer = null;

function setStatus(text, tone) {
  els.status.textContent = text || '';
  els.status.dataset.tone = tone || '';
  clearTimeout(statusTimer);
  if (text) {
    statusTimer = setTimeout(() => {
      els.status.textContent = '';
      els.status.dataset.tone = '';
    }, 2600);
  }
}

function renderHosts() {
  els.hostList.textContent = '';
  els.emptyHosts.hidden = disabledHosts.length > 0;

  for (const host of disabledHosts) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = host;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'link danger';
    remove.textContent = '移除';
    remove.addEventListener('click', async () => {
      disabledHosts = disabledHosts.filter(item => item !== host);
      await chrome.storage.sync.set({ disabledHosts });
      renderHosts();
      setStatus('已移除', 'ok');
    });

    item.append(name, remove);
    els.hostList.append(item);
  }
}

async function load() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  const profile = stored.profile || {};

  els.nickname.value = String(profile.nickname || '');
  els.email.value = String(profile.email || '');
  els.url.value = String(profile.url || '');
  els.autoFill.checked = stored.autoFill !== false;
  disabledHosts = Array.isArray(stored.disabledHosts) ? stored.disabledHosts : [];
  renderHosts();
}

els.form.addEventListener('submit', async event => {
  event.preventDefault();

  const profile = {
    nickname: els.nickname.value.trim(),
    email: els.email.value.trim(),
    url: els.url.value.trim()
  };

  await chrome.storage.sync.set({ profile, autoFill: els.autoFill.checked });

  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
    setStatus('已保存，但邮箱格式看起来不太对', 'warn');
  } else {
    setStatus('已保存', 'ok');
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync' || !changes.disabledHosts) return;
  disabledHosts = Array.isArray(changes.disabledHosts.newValue) ? changes.disabledHosts.newValue : [];
  renderHosts();
});

load();
