# 博客评论自动填充（Firefox 扩展）

在博客文章页的评论表单里，自动填入**昵称、邮箱、网址**。空白字段才填，已有内容不覆盖。

这是 `博客评论自动填充-Edge扩展` 的 Firefox 版本，功能与 Edge 版一致，仅调整了 Firefox 需要的清单配置并补充了图标。

## 安装（Firefox 140 及以上）

### 方式一：临时加载（无需签名，重启 Firefox 后失效）

1. 打开 Firefox，地址栏输入 `about:debugging#/runtime/this-firefox`
2. 点「临时载入附加组件…」（Load Temporary Add-on…）
3. 选择本文件夹里的 `manifest.json`
4. 工具栏的拼图菜单里把「博客评论自动填充」固定出来，点开 → 「编辑昵称 / 邮箱 / 网址」填写并保存

> 临时加载在每次重启 Firefox 后都要重新载入一次。

### 方式二：打包成 .xpi（仍为未签名包）

```bash
cd "/Volumes/文件/AI/工具任务数据/博客评论自动填充-Firefox扩展"
./build.sh
```

脚本会生成 `dist/博客评论自动填充-firefox-1.1.2.xpi`（文件名随 `manifest.json` 中的版本号自动变化）。未签名的 `.xpi` 不能在正式版 Firefox 里直接永久安装，需要提交 [AMO](https://addons.mozilla.org/developers/) 签名后安装，或改用 Firefox Developer Edition / Nightly 并把 `xpinstall.signatures.required` 设为 `false`。

## 使用

- 打开任意博客文章页，评论表单中空的昵称/邮箱/网址会被自动填入
- 异步加载或点击「回复」后才出现的表单也会被补填（扩展会监听页面变化）
- 弹窗里可以：
  - 针对**当前站点**开关自动填充
  - 全局开关自动填充
  - 点「立即填充此页」手动触发一次（不覆盖已有内容）
- 网址填 `example.com` 也可以，填入时会自动补成 `https://example.com`

## 首次安装后的站点权限

Firefox 的 Manifest V3 把 `host_permissions` 当作可由用户收回的站点权限。安装时在提示里允许「访问所有网站的数据」后，内容脚本才会在页面上自动填充；如果装完后没反应，打开 `about:addons` → 「博客评论自动填充」→「权限」，确认站点访问权限是开启状态。

## 识别方式与安全

- 综合 `input` 的 `type`、`name`、`id`、`autocomplete`、`placeholder`、`label`、`aria-label` 文字打分，覆盖 WordPress、Typecho、Hexo 等常见评论字段（`author`/`email`/`url`、`nickname`/`mail`/`link` 等）以及中英文提示文字
- 跳过：含密码的登录/注册表单、`type=search` 搜索框、验证码、支付/账单相关字段、隐藏/禁用/只读字段
- `www.` 前缀会被忽略，因此 `www.example.com` 与 `example.com` 的站点开关是同一个
- 身份信息只保存在浏览器的扩展存储（`storage.sync`）里，不联网、不上传；若 Firefox 登录了账号并开启同步，会随扩展设置一起同步

## 限制

- 封闭的 Shadow DOM（`mode: "closed"`）以及用 `contenteditable` 自绘的评论正文框不会被填充；开放的 Shadow DOM（如 Halo 的评论组件 comment-widget）已支持，会自动进入各层 shadowRoot 查找输入框
- 评论系统在跨域 iframe 中（如 Disqus）时，「本站点」开关按 iframe 自身的域名判断，而不是外层博客域名
- 个别站点的字段命名过于特殊时可能识别不到，此时可先点「立即填充此页」验证；仍不行可以调整 [matcher.js](matcher.js) 里的规则

## 从 Edge 版迁移时改了什么

| 位置 | 改动 |
| --- | --- |
| `manifest.json` | 增加 `browser_specific_settings.gecko`（扩展 ID、`strict_min_version: 142.0`、`data_collection_permissions: none`）；增加 `icons` 与 `action.default_icon`；版本号 `1.0.0` → `1.1.2` |
| `icons/` | 新增 16/32/48/96 PNG 图标 |
| `build.sh` | 新增打包脚本，生成 `.xpi` 并做语法检查 |
| `matcher.js` | ① 修复属性拼接后的边界判断：`name`/`id` 等多个属性改为逐个匹配，`comment_author` 这类字段不会再因为后面跟着空格而漏判；② 补充字段同义词：昵称/名称/名字/称呼/姓名/用户名、链接/网址/网站/主页/域名、电子邮件/邮件/邮箱/email |
| `content.js` | 支持开放 Shadow DOM：递归收集页面里的 shadowRoot、监听其内部变化，并在各层 shadowRoot 内查找评论输入框（实测 Halo 评论组件 comment-widget 的嵌套 shadowRoot 可正常填充）；`label[for]` 查找限定在元素所在的 root |
| 其余 JS / HTML / CSS | 与 Edge 版保持一致（Firefox 支持 `chrome.*` 命名空间和回调写法） |

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `manifest.json` | 扩展清单（MV3，Firefox 配置） |
| `matcher.js` | 字段识别规则与网址/域名归一化（纯函数，可单独测试） |
| `content.js` | 页面内自动填充、动态表单监听、手动填充消息处理 |
| `popup.html/css/js` | 工具栏弹窗：站点开关、立即填充、入口 |
| `options.html/css/js` | 设置页：昵称/邮箱/网址、全局开关、停用站点列表 |
| `icons/` | 扩展与工具栏图标 |
| `build.sh` | 语法检查并打包 `.xpi` |

## 开发

```bash
node --check matcher.js
node --check content.js
node --check popup.js
node --check options.js
```

修改代码后，在 `about:debugging#/runtime/this-firefox` 里点该扩展的「重新载入」，再刷新目标网页即可生效。
