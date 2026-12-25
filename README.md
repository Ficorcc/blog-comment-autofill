# 博客评论自动填充（Edge 分支 · Microsoft Edge 扩展）

> 当前分支为 `edge`，专门维护 Microsoft Edge 版本；通用主干在 `main`，Firefox 适配在 `firefox`。

在博客文章页的评论表单里，自动填入**昵称、邮箱、网址**。空白字段才填，已有内容不覆盖。本分支面向 Microsoft Edge（MV3）。

## 安装

1. 打开 Edge，地址栏输入 `edge://extensions/`
2. 打开左下角（或侧边栏）的「开发人员模式」
3. 点「加载解压缩的扩展」，选择**本文件夹**（包含 `manifest.json` 的那一层）
4. 在工具栏的扩展菜单里固定「博客评论自动填充」图标，点开 → 「编辑昵称 / 邮箱 / 网址」填写并保存

## 使用

- 打开任意博客文章页，评论表单中空的昵称/邮箱/网址会被自动填入
- 异步加载或点击「回复」后才出现的表单也会被补填（扩展会监听页面变化）
- 弹窗里可以：
  - 针对**当前站点**开关自动填充
  - 全局开关自动填充
  - 点「立即填充此页」手动触发一次（不覆盖已有内容）
- 网址填 `example.com` 也可以，填入时会自动补成 `https://example.com`

## 识别方式与安全

- 综合 `input` 的 `type`、`name`、`id`、`autocomplete`、`placeholder`、`label`、`aria-label` 文字打分，覆盖 WordPress、Typecho、Hexo 等常见评论字段（`author`/`email`/`url`、`nickname`/`mail`/`link` 等）以及中英文提示文字
- 跳过：含密码的登录/注册表单、`type=search` 搜索框、验证码、支付/账单相关字段、隐藏/禁用/只读字段
- `www.` 前缀会被忽略，因此 `www.example.com` 与 `example.com` 的站点开关是同一个
- 身份信息只保存在浏览器的扩展存储（`chrome.storage.sync`）里，不联网、不上传；若 Edge 开启了配置同步，会随扩展设置一起同步

## 限制

- Shadow DOM 内、以及用 `contenteditable` 自绘的表单不会被填充
- 评论系统在跨域 iframe 中（如 Disqus）时，「本站点」开关按 iframe 自身的域名判断，而不是外层博客域名
- 个别站点的字段命名过于特殊时可能识别不到，此时可先点「立即填充此页」验证；仍不行可以调整 [matcher.js](matcher.js) 里的规则

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `manifest.json` | 扩展清单（MV3） |
| `matcher.js` | 字段识别规则与网址/域名归一化（纯函数，可单独测试） |
| `content.js` | 页面内自动填充、动态表单监听、手动填充消息处理 |
| `popup.html/css/js` | 工具栏弹窗：站点开关、立即填充、入口 |
| `options.html/css/js` | 设置页：昵称/邮箱/网址、全局开关、停用站点列表 |

## 开发

```bash
node --check matcher.js
node --check content.js
node --check popup.js
node --check options.js
```

修改代码后，在 `edge://extensions/` 里点该扩展的「刷新」按钮，再刷新目标网页即可生效。
