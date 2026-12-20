# 浏览器检测器 · Browser Detector

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hyp0selenia/whats-browser-worker)

一个面向桌面浏览器、手机浏览器和 App 内嵌 WebView 的检测工具。使用原生 HTML、CSS、JavaScript 和 Cloudflare Workers，无需数据库、KV、API 密钥或第三方检测服务。

## 一键部署

点击上方 **Deploy to Cloudflare** 按钮，按照页面提示授权 GitHub 和 Cloudflare，创建仓库及 Worker。首次部署后，向新仓库的生产分支推送代码，Cloudflare Workers Builds 会自动重新构建、部署。

### 绑定已有 GitHub 仓库

如果已经拥有本项目的 GitHub 仓库，可在 [Cloudflare 控制台](https://dash.cloudflare.com/) 中直接连接该仓库。

1. 打开 **Workers & Pages → 创建应用 → GitHub**（首次使用需授权 Cloudflare GitHub App）。
2. 选择 `whats-browser-worker` 仓库及生产分支 `main`。
3. 确认下表中的设置。已创建 Worker 的用户可以在其 **Settings → Builds** 中连接仓库。
4. 选择部署。完成后使用页面提供的 `workers.dev` 地址访问。

| 设置项 | 值 |
| --- | --- |
| Worker 名称 | `whats-browser-worker` |
| 生产分支 | `main` |
| 根目录 | 仓库根目录（`/`） |
| 构建命令 | 留空（Wrangler 部署时自动打包 Worker） |
| 部署命令 | `npx wrangler deploy` |
| 预览部署命令 | `npx wrangler preview` |
| Node.js | 仓库中的 `.node-version` 指定 24.x |

Cloudflare 默认使用 `npx wrangler deploy`，由根目录的 `wrangler.jsonc` 指定 `worker.js` 作为 Worker 入口，Wrangler 版本固定在 `package.json` 中。无需创建 GitHub Actions 或设置 Cloudflare API Token 来完成原生 Workers Builds 集成。

从旧版本升级时，如果曾在 Cloudflare 控制台手动配置 `cf` CLI 构建或部署命令，请改用上表中的命令再重新部署。若原本使用默认的 `npx wrangler deploy`，直接重新部署即可。

参考：[Deploy to Cloudflare 按钮](https://developers.cloudflare.com/workers/platform/deploy-buttons/) · [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)。

### 本地开发与 CLI 部署

建议使用 Node.js 24 LTS（24.15 及以上）或 Node.js 22.22.2 及以上的 22.x 版本。仓库的 `packageManager` 指定 npm 12.0.1，使 Cloudflare 构建环境与本地锁文件一致。

```bash
npm ci
npm test
npm run dev
```

打开终端中显示的本地地址。生产构建与部署命令：

```bash
npm run build
npx wrangler login
npm run deploy
```

`npm run build` 执行 Wrangler 部署预检，将打包结果写入 `dist/`。`npm run deploy` 会打包并直接部署。若使用 Cloudflare 控制台的 Worker 编辑器，可将 `worker.js` 的完整模块代码复制进去并部署。

## 检测功能

- 国内浏览器及应用：企业微信、微信、QQ/TIM、QQ 浏览器、UC、华为、小米、夸克、360、百度、搜狗、猎豹、傲游、2345、淘宝、支付宝、钉钉、微博、抖音、今日头条、小红书、美团、京东、拼多多、网易、Vivo、OPPO 等。
- 国际浏览器：Chrome、Chromium、Edge、Firefox、Safari、Opera、Brave、Vivaldi、Arc、三星浏览器等，以及 Android WebView、通用 WebView、Electron 和旧版 IE。
- 渲染引擎与系统识别，结合 UA 和可用的 Client Hints 改进浏览器版本、Windows 10/11、iPadOS 等推断。也可手动粘贴任意 User-Agent 在本地分析。
- 屏幕、视口、网络、语言、时区、硬件、触控、电池、插件、WebGL/GPU 和浏览器存储配额。
- 50+ 项 Web API 和特性可用性检查，包含 WebGPU、WebRTC、WebAuthn、WebTransport、Web Crypto 等。
- 当前 Worker 回显同源 HTTP 请求中的常用诊断头，并显示 Cloudflare 数据中心、国家/地区代码、HTTP 和 TLS 协议信息。
- 自动适配系统深浅色与移动端。支持复制 UA、复制完整报告、下载 JSON 和重新检测。

浏览器名称、系统和引擎由浏览器公开的信息推断。UA 可能被简化或伪装，部分套壳浏览器无法可靠区分。Web API 是否真正可用还受权限、隐私策略和安全上下文影响。

## 路由

| 路径 | 用途 |
| --- | --- |
| `/` | 检测页面 |
| `/app.js` | 浏览器检测逻辑 |
| `/style.css` | 页面样式 |
| `/api/headers` | 常用请求头和 Cloudflare 边缘连接信息（JSON） |
| `/healthz` | 健康检查（JSON） |

服务支持 GET 和 HEAD，诊断 JSON 响应禁止缓存。真实边缘数据仅在 Cloudflare 环境中可用，本地模拟值仅供开发。

## 隐私

客户端设备检测在浏览器执行，请求头回显只访问同源的 `/api/headers`。该接口返回白名单中的诊断头及有限的边缘连接信息，排除 Cookie、Authorization、Cloudflare 客户端 IP 等敏感请求头。项目不包含数据库、报告上传、外部检测 API 或统计脚本。JSON 下载及剪贴板输出由用户主动触发。

## 项目结构

```text
.
├── worker.js              # Worker 入口、HTML、CSS、检测脚本和 JSON 接口
├── wrangler.jsonc          # Cloudflare Workers 配置
├── package.json
├── package-lock.json       # 固定构建依赖
├── .node-version           # Workers Builds 的 Node.js 版本
├── test/
│   └── worker.test.js      # 路由与浏览器识别回归检测
├── README.md
└── LICENSE
```

MIT License
