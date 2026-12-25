(() => {
  'use strict';

  // 顺序决定同分时的优先级：邮箱 > 网址 > 昵称。
  // 例如 name="comment_author_url" 同时命中 author 与 url，应当判定为网址。
  const RULES = [
    {
      key: 'email',
      type: 'email',
      autocomplete: /^email$/i,
      attr: /(^|[-_])(e-?mail|mail|email_?address|mail_?address)([-_]|$)/i,
      label: /(e-?mail|mail|电子邮?件|电子邮箱|邮箱|邮件|@)/i
    },
    {
      key: 'url',
      type: 'url',
      autocomplete: /^url$/i,
      attr: /(^|[-_])(url|website|web|homepage|blog|site|link)([-_]|$)/i,
      label: /(网址|网站|站点|主页|个人主页|个人网站|个人站点|博客|链接|域名|web ?site|web ?address|home ?page|\burl\b|\blink\b|https?:\/\/)/i
    },
    {
      key: 'nickname',
      autocomplete: /^(name|nickname|username)$/i,
      attr: /(^|[-_])(author|name|nick|nickname|user|username|user_?name|display_?name|commenter|real_?name)([-_]|$)/i,
      label: /(昵称|名称|名字|姓名|称呼|大名|署名|网名|用户名|用户名称|显示名称|\bname\b|nick ?name|your name|display name|user ?name|\bauthor\b|\bnick\b)/i
    }
  ];

  const WEIGHTS = { type: 45, attr: 40, autocomplete: 35, label: 30 };
  const MIN_SCORE = 30;

  function classifyField({ type = 'text', attrs = '', autocomplete = '', label = '' } = {}) {
    // name/id 等属性在 content.js 里用空格拼在一起，这里拆开逐个匹配，
    // 否则 "comment_author dynauthor" 这类值会因为边界是空格而漏判。
    const attrParts = String(attrs).split(/\s+/).filter(Boolean);
    let best = null;
    for (const rule of RULES) {
      let score = 0;
      if (rule.type && type === rule.type) score += WEIGHTS.type;
      if (rule.autocomplete && rule.autocomplete.test(autocomplete)) score += WEIGHTS.autocomplete;
      if (attrParts.some(part => rule.attr.test(part))) score += WEIGHTS.attr;
      if (label && rule.label.test(label)) score += WEIGHTS.label;
      if (score >= MIN_SCORE && (!best || score > best.score)) best = { key: rule.key, score };
    }
    return best ? best.key : null;
  }

  function normalizeUrl(value) {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) return url;
    if (url.startsWith('//')) return `https:${url}`;
    return `https://${url}`;
  }

  function normalizeHost(host) {
    return String(host || '').trim().toLowerCase().replace(/^www\./, '');
  }

  const api = { classifyField, normalizeUrl, normalizeHost };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.BlogAutofillMatcher = api;
})();
