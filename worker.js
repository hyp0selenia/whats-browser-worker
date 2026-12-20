const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const REQUEST_HEADERS = [
  "accept", "accept-encoding", "accept-language", "cache-control",
  "dnt", "priority", "sec-fetch-dest", "sec-fetch-mode", "sec-fetch-site",
  "sec-fetch-user", "sec-gpc", "user-agent",
  "sec-ch-ua", "sec-ch-ua-arch", "sec-ch-ua-bitness", "sec-ch-ua-form-factors",
  "sec-ch-ua-full-version", "sec-ch-ua-full-version-list", "sec-ch-ua-mobile",
  "sec-ch-ua-model", "sec-ch-ua-platform", "sec-ch-ua-platform-version", "sec-ch-ua-wow64",
];

function response(request, body, type, status = 200, additionalHeaders = {}) {
  return new Response(request.method === "HEAD" ? null : body, {
    status,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": type,
      "Cache-Control": "no-cache",
      ...additionalHeaders,
    },
  });
}

function json(request, data) {
  return response(request, JSON.stringify(data), "application/json; charset=UTF-8", 200, {
    "Cache-Control": "private, no-store",
  });
}

function requestInfo(request) {
  const headers = {};
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers[name] = value;
  }
  const cf = request.cf || {};
  return {
    headers,
    edge: {
      colo: cf.colo ?? null,
      country: cf.country ?? null,
      httpProtocol: cf.httpProtocol ?? null,
      tlsVersion: cf.tlsVersion ?? null,
      tlsCipher: cf.tlsCipher ?? null,
    },
  };
}

export default {
  fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return response(request, "Method Not Allowed", "text/plain; charset=UTF-8", 405, {
        Allow: "GET, HEAD",
        "Cache-Control": "no-store",
      });
    }
    switch (pathname) {
      case "/":
        return response(request, HTML, "text/html; charset=UTF-8");
      case "/app.js":
        return response(request, CLIENT_JS, "text/javascript; charset=UTF-8");
      case "/style.css":
        return response(request, CSS, "text/css; charset=UTF-8");
      case "/api/headers":
        return json(request, requestInfo(request));
      case "/healthz":
        return json(request, { status: "ok" });
      case "/favicon.ico":
        return response(request, null, "image/x-icon", 204);
      default:
        return response(request, "Not Found", "text/plain; charset=UTF-8", 404, {
          "Cache-Control": "no-store",
        });
    }
  },
};

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="description" content="检测浏览器、设备、渲染引擎、Web API 和 Cloudflare 请求环境。">
  <title>浏览器检测器 · Browser Detector</title>
  <link rel="stylesheet" href="/style.css">
  <script defer src="/app.js"></script>
</head>
<body>
  <main class="container">
    <header class="page-header">
      <div>
        <p class="eyebrow">Browser Detector</p>
        <h1>浏览器检测器</h1>
        <p class="muted">浏览器身份、设备环境及 Web 功能检测</p>
      </div>
      <div class="actions">
        <button id="refresh" type="button">重新检测</button>
        <button id="copy-report" type="button">复制报告</button>
        <button id="download" class="primary" type="button">导出 JSON</button>
      </div>
    </header>
    <noscript>请启用 JavaScript 以运行浏览器检测。</noscript>
    <p id="status" role="status" aria-live="polite"></p>
    <section class="hero" aria-labelledby="browser-name">
      <div class="identity">
        <div class="browser-icon" id="browser-icon" aria-hidden="true">🌐</div>
        <div>
          <p class="eyebrow">当前浏览器</p>
          <h2 id="browser-name">检测中…</h2>
          <p id="browser-version" class="muted"></p>
          <div id="tags" class="tags"></div>
        </div>
      </div>
      <div class="metrics">
        <div><span>渲染引擎</span><strong id="hero-engine">—</strong></div>
        <div><span>操作系统</span><strong id="hero-os">—</strong></div>
        <div><span>Web API 可用</span><strong id="feature-count">—</strong></div>
      </div>
      <p id="identity-note" class="muted note">根据浏览器提供的信息推断，信息可能被隐藏或修改。</p>
    </section>
    <section class="card ua-card" aria-labelledby="ua-title">
      <div class="card-heading">
        <h2 id="ua-title">User-Agent</h2>
        <button id="copy-ua" type="button">复制 UA</button>
      </div>
      <pre id="ua-string" class="ua-box"></pre>
      <details>
        <summary>分析其他 User-Agent</summary>
        <label for="ua-input">粘贴需要识别的 User-Agent 字符串</label>
        <textarea id="ua-input" rows="3" spellcheck="false" placeholder="Mozilla/5.0 …"></textarea>
        <button id="analyze-ua" type="button">分析 UA</button>
        <p id="ua-result" aria-live="polite"></p>
      </details>
    </section>
    <div class="grid">
      <section class="card"><h2>系统与平台</h2><dl id="system"></dl></section>
      <section class="card"><h2>引擎与渲染</h2><dl id="engine"></dl></section>
      <section class="card"><h2>屏幕与视口</h2><dl id="screen"></dl></section>
      <section class="card"><h2>网络与区域</h2><dl id="network"></dl></section>
      <section class="card"><h2>硬件与电池</h2><dl id="hardware"></dl></section>
      <section class="card"><h2>WebGL / GPU</h2><dl id="webgl"></dl></section>
      <section class="card wide">
        <h2>Web API 与特性支持</h2>
        <p class="muted note">检测当前环境是否暴露相关能力，实际使用可能还需要授权或安全上下文。</p>
        <ul id="features" class="features"></ul>
      </section>
      <section class="card wide"><h2>User-Agent Client Hints</h2><dl id="hints"></dl></section>
      <section class="card"><h2>浏览器插件</h2><dl id="plugins"></dl></section>
      <section class="card"><h2>存储能力</h2><dl id="storage"></dl></section>
      <section class="card"><h2>页面与其他信息</h2><dl id="misc"></dl></section>
      <section class="card"><h2>Cloudflare 边缘连接</h2><dl id="edge"></dl></section>
      <section class="card wide">
        <h2>HTTP 请求头</h2>
        <p class="muted note">由当前 Worker 回显本次同源请求的常用诊断头。</p>
        <dl id="headers"></dl>
      </section>
    </div>
    <footer>设备信息在本地检测。请求头和网络连接信息由当前 Worker 返回，应用不保存检测报告，也不调用第三方检测服务。</footer>
  </main>
</body>
</html>`;

const CSS = `
:root {
  color-scheme: dark;
  --bg: #0d1117; --surface: #161b22; --subtle: #10161e; --line: #30363d;
  --text: #e6edf3; --muted: #9ca8b6; --blue: #79b8ff; --green: #56d68a;
  --red: #ff8b86; --accent: #1f6feb; --button-text: #fff;
}
@media (prefers-color-scheme: light) {
  :root {
    color-scheme: light;
    --bg: #f4f6f9; --surface: #fff; --subtle: #f6f8fa; --line: #d0d7de;
    --text: #1f2328; --muted: #59636e; --blue: #0969da; --green: #116329;
    --red: #cf222e; --accent: #0969da;
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
.container { max-width: 1180px; margin: auto; padding: 26px 22px 0; }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
h1, h2, p, dl { margin: 0; }
h1 { font-size: clamp(28px, 5vw, 38px); line-height: 1.3; letter-spacing: -.04em; }
h2 { font-size: 17px; line-height: 1.45; }
.eyebrow { color: var(--blue); text-transform: uppercase; font-size: 11px; font-weight: 700; letter-spacing: .12em; }
.muted, footer { color: var(--muted); }
.actions, .tags { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
button { border: 1px solid var(--line); background: var(--surface); color: var(--text); padding: 8px 13px; border-radius: 7px; cursor: pointer; font: inherit; font-size: 13px; }
button:hover { border-color: var(--blue); }
button:focus-visible, textarea:focus-visible, summary:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }
button.primary { background: var(--accent); border-color: var(--accent); color: var(--button-text); }
button:disabled { opacity: .6; cursor: wait; }
#status { min-height: 26px; margin-top: 5px; font-size: 13px; color: var(--blue); }
.hero, .card { border-radius: 12px; border: 1px solid var(--line); background: var(--surface); }
.hero { padding: 24px; margin-bottom: 16px; border-top: 3px solid var(--blue); }
.identity { display: flex; gap: 20px; align-items: center; padding-bottom: 18px; }
.browser-icon { width: 68px; height: 68px; flex-shrink: 0; display: grid; place-items: center; border: 1px solid var(--line); background: var(--subtle); border-radius: 16px; font-size: 36px; }
#browser-name { font-size: clamp(22px, 4vw, 30px); overflow-wrap: anywhere; }
.tags { margin-top: 7px; }
.tag { color: var(--blue); font-size: 12px; border: 1px solid var(--line); border-radius: 16px; padding: 2px 9px; }
.metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); gap: 12px; padding: 14px 0; }
.metrics span { display: block; font-size: 12px; color: var(--muted); }
.metrics strong { display: block; font-size: 17px; overflow-wrap: anywhere; }
.note { font-size: 12px; margin-top: 10px; }
.card { padding: 18px 20px; min-width: 0; }
.ua-card { margin-bottom: 16px; }
.card-heading { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.ua-box, textarea { border: 1px solid var(--line); border-radius: 7px; padding: 12px; background: var(--subtle); color: var(--text); font: 13px/1.6 ui-monospace, Consolas, monospace; }
.ua-box { margin: 12px 0 4px; white-space: pre-wrap; overflow-wrap: anywhere; }
details { margin-top: 13px; }
summary { color: var(--blue); font-size: 13px; cursor: pointer; }
details label { display: block; margin: 10px 0 4px; color: var(--muted); font-size: 13px; }
textarea { width: 100%; resize: vertical; }
#ua-result { margin-top: 8px; overflow-wrap: anywhere; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.wide { grid-column: 1 / -1; }
.card h2 { margin-bottom: 9px; }
.card-heading h2 { margin-bottom: 0; }
.info-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 12px; border-bottom: 1px solid var(--line); padding: 7px 0; font-size: 13px; }
.info-row:last-child { border-bottom: 0; }
dt { color: var(--muted); overflow-wrap: anywhere; }
dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
.features { padding: 0; margin: 12px 0 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(205px, 1fr)); gap: 7px; }
.feature { display: flex; align-items: center; justify-content: space-between; gap: 7px; font-size: 12px; padding: 8px 10px; background: var(--subtle); border-radius: 6px; }
.yes { color: var(--green); } .no { color: var(--red); }
footer { padding: 22px 4px; font-size: 12px; text-align: center; }
@media (max-width: 600px) {
  .container { padding: 16px 12px 0; }
  .grid { grid-template-columns: minmax(0, 1fr); }
  .hero, .card { padding: 16px; }
  .identity { gap: 12px; }
  .browser-icon { width: 54px; height: 54px; font-size: 28px; }
  .metrics { gap: 8px; }
  .metrics strong { font-size: 14px; }
  .features { grid-template-columns: minmax(0, 1fr); }
}
`;
const CLIENT_JS = String.raw`
"use strict";

const UNKNOWN = "未知 / 未提供";
const UNAVAILABLE = "不可用或未公开";

function version(ua, pattern) {
  return (ua.match(pattern) || [])[1] || "";
}

function detectDevice(ua, platform, maxTouchPoints) {
  const desktopIPad = /Macintosh/i.test(ua) && platform === "MacIntel" && maxTouchPoints > 1;
  if (desktopIPad || /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return "平板";
  }
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return "移动端";
  return "桌面端";
}

function detectOS(ua, hints = {}) {
  const platform = hints.platform || "";
  const platformVersion = hints.platformVersion || "";
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && hints.navigatorPlatform === "MacIntel" && hints.maxTouchPoints > 1);

  if (/Windows Phone/i.test(ua)) return "Windows Phone " + version(ua, /Windows Phone(?: OS)? ([\d.]+)/i);
  if (ios) {
    const v = version(ua, /(?:CPU (?:iPhone )?OS|iPhone OS) ([\d_]+)/i).replace(/_/g, ".");
    return (/iPad/i.test(ua) || /Macintosh/i.test(ua) ? "iPadOS" : "iOS") + (v ? " " + v : "");
  }
  if (/HarmonyOS|OpenHarmony/i.test(ua) || /HarmonyOS/i.test(platform)) {
    return "HarmonyOS " + (platformVersion || version(ua, /HarmonyOS[\/ ]([\d.]+)/i));
  }
  if (/Android/i.test(ua) || platform === "Android") return "Android " + (platformVersion || version(ua, /Android ([\d.]+)/i));
  if (/Windows/i.test(ua) || platform === "Windows") {
    const nt = version(ua, /Windows NT ([\d.]+)/i);
    if (platformVersion && Number(platformVersion.split(".")[0]) >= 13) return "Windows 11";
    const major = Number(platformVersion.split(".")[0]);
    if (platformVersion && major >= 1 && major <= 10 && nt === "10.0") return "Windows 10";
    const releases = {"10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7", "6.0": "Vista", "5.2": "XP/Server 2003", "5.1": "XP", "5.0": "2000"};
    return "Windows" + (releases[nt] ? " " + releases[nt] : "");
  }
  if (/CrOS/i.test(ua) || platform === "Chrome OS") return "Chrome OS";
  if (/Macintosh|Mac OS X/i.test(ua) || platform === "macOS") {
    const v = platformVersion || version(ua, /Mac OS X ([\d._]+)/i).replace(/_/g, ".");
    return "macOS" + (v ? " " + v : "");
  }
  if (/Linux/i.test(ua) || platform === "Linux") return version(ua, /(Ubuntu|Fedora|Debian|Arch Linux)/i) || "Linux";
  return platform || UNKNOWN;
}

// Specific App signatures must come before browsers with generic Chromium/Safari tokens.
// Each pattern's first captured group is the matching product's version, when present.
const APP_RULES = [
  [/wxwork(?:\/([\d.]+))?/i, "企业微信", "🏢"],
  [/MicroMessenger(?:\/([\d.]+))?/i, "微信", "💬"],
  [/(?:QQ|TIM)\/([\d.]+)/i, "QQ/TIM", "🐧"],
  [/AliApp\(TB(?:\/([\d.]+))?|Taobao/i, "淘宝", "🛒"],
  [/AlipayClient(?:\/([\d.]+))?|AliApp\(AP/i, "支付宝", "💳"],
  [/DingTalk(?:\/([\d.]+))?/i, "钉钉", "📌"],
  [/baiduboxapp(?:\/([\d.]+))?/i, "百度 APP", "🔍"],
  [/Weibo(?:\/([\d.]+))?|__weibo__/i, "微博", "📢"],
  [/NewsArticle(?:\/([\d.]+))?|Toutiao/i, "今日头条", "📰"],
  [/aweme(?:\/([\d.]+))?|Douyin/i, "抖音", "🎵"],
  [/rednote|xhsapi|XiaoHongShu/i, "小红书", "📕"],
  [/Meituan(?:\/([\d.]+))?/i, "美团", "🍽️"],
  [/(?:jdapp|JDMobile)(?:\/([\d.]+))?/i, "京东", "📦"],
  [/pinduoduo(?:\/([\d.]+))?/i, "拼多多", "🛍️"],
  [/NeteaseNews(?:\/([\d.]+))?|NewsApp.*netease|netease.*NewsApp/i, "网易新闻", "📰"],
  [/orpheus|NeteaseMusic/i, "网易云音乐", "🎶"],
  [/bili(?:bili|app)(?:\/([\d.]+))?/i, "哔哩哔哩", "📺"],
  [/Electron\/([\d.]+)/i, "Electron", "⚡", false],
];

const BROWSER_RULES = [
  [/(?:MQQBrowser|QQBrowser)(?:\/([\d.]+))?/i, "QQ浏览器", "🐧", true],
  [/(?:UCBrowser|UCWEB)(?:\/([\d.]+))?/i, "UC浏览器", "🐿️", true],
  [/HuaweiBrowser(?:\/([\d.]+))?/i, "华为浏览器", "🔴", true],
  [/MiuiBrowser(?:\/([\d.]+))?/i, "小米浏览器", "📱", true],
  [/Quark(?:\/([\d.]+))?/i, "夸克浏览器", "⚛️", true],
  [/360EE(?:\/([\d.]+))?/i, "360极速浏览器", "🛡️", true],
  [/360SE(?:\/([\d.]+))?/i, "360安全浏览器", "🛡️", true],
  [/360Browser(?:\/([\d.]+))?|QIHU.*360/i, "360浏览器", "🛡️", true],
  [/BaiduBrowser(?:\/([\d.]+))?/i, "百度浏览器", "🔍", true],
  [/SogouMobileBrowser(?:\/([\d.]+))?|MetaSr/i, "搜狗浏览器", "🐕", true],
  [/LieBaoFast(?:\/([\d.]+))?|LBBROWSER/i, "猎豹浏览器", "🐆", true],
  [/Maxthon(?:\/([\d.]+))?/i, "傲游浏览器", "🌊", true],
  [/(?:2345Explorer|Mb2345Browser)(?:\/([\d.]+))?/i, "2345浏览器", "🔢", true],
  [/VivoBrowser(?:\/([\d.]+))?/i, "Vivo浏览器", "📲", true],
  [/(?:OppoBrowser|HeyTapBrowser)(?:\/([\d.]+))?/i, "OPPO浏览器", "📲", true],
  [/SamsungBrowser\/([\d.]+)/i, "三星浏览器", "📱"],
  [/(?:EdgiOS|EdgA|Edg|Edge)\/([\d.]+)/i, "Microsoft Edge", "🌊"],
  [/OPT\/([\d.]+)|OPR\/([\d.]+)|Opera(?:\/([\d.]+))?/i, "Opera", "🔴"],
  [/Brave(?:\/([\d.]+))?/i, "Brave", "🦁"],
  [/Vivaldi\/([\d.]+)/i, "Vivaldi", "🎻"],
  [/Arc\/([\d.]+)/i, "Arc Browser", "🌀"],
  [/YaBrowser\/([\d.]+)/i, "Yandex Browser", "🌐"],
  [/DuckDuckGo(?:\/([\d.]+))?/i, "DuckDuckGo", "🦆"],
  [/SeaMonkey\/([\d.]+)/i, "SeaMonkey", "🌊"],
  [/Focus\/([\d.]+)/i, "Firefox Focus", "🦊"],
  [/(?:FxiOS|Firefox)\/([\d.]+)/i, "Mozilla Firefox", "🦊"],
  [/MSIE ([\d.]+)|Trident\/.*rv:([\d.]+)/i, "Internet Explorer", "🌐"],
];

function detectBrowser(ua, hints = {}) {
  const categories = [detectDevice(ua, hints.navigatorPlatform, hints.maxTouchPoints)];
  const ios = /iPhone|iPad|iPod|CriOS|FxiOS|EdgiOS|OPT\//i.test(ua) ||
    (/Macintosh/i.test(ua) && hints.navigatorPlatform === "MacIntel" && hints.maxTouchPoints > 1);
  const webkit = version(ua, /AppleWebKit\/([\d.]+)/i);
  let engine = UNKNOWN;
  let engineVersion = "";
  if (/Trident|MSIE/i.test(ua)) {
    engine = "Trident";
    engineVersion = version(ua, /Trident\/([\d.]+)/i);
  } else if (/Edge\//i.test(ua)) {
    engine = "EdgeHTML";
    engineVersion = version(ua, /Edge\/([\d.]+)/i);
  } else if (ios && webkit) {
    engine = "WebKit";
    engineVersion = webkit;
  } else if (/Gecko\//i.test(ua) && !webkit) {
    engine = "Gecko";
    engineVersion = version(ua, /rv:([\d.]+)/i);
  } else if (/Chrome\/|Chromium\/|EdgA?\/|OPR\/|Blink/i.test(ua) ||
      (hints.brands || []).some(b => /Chromium/i.test(b.brand))) {
    engine = "Blink";
  } else if (webkit) {
    engine = "WebKit";
    engineVersion = webkit;
  } else if (/Presto\//i.test(ua)) {
    engine = "Presto";
    engineVersion = version(ua, /Presto\/([\d.]+)/i);
  }

  const result = { name: "未知浏览器", version: "", engine, engineVersion, icon: "🌐", categories, source: "User-Agent" };
  const brands = hints.fullVersionList?.length ? hints.fullVersionList : (hints.brands || []);
  for (const [pattern, name, icon, domestic = true] of APP_RULES) {
    const match = ua.match(pattern);
    if (!match) continue;
    Object.assign(result, { name: name + " 内置浏览器", version: match[1] || "", icon });
    if (domestic) categories.push("国产");
    categories.push("应用内嵌", "WebView");
    return result;
  }

  for (const [pattern, name, icon, domestic] of BROWSER_RULES) {
    const match = ua.match(pattern);
    if (!match) continue;
    Object.assign(result, { name, version: match.slice(1).find(Boolean) || "", icon });
    const fullBrand = !ios && hints.fullVersionList?.find(brand => brand.brand === name);
    if (fullBrand) {
      result.version = fullBrand.version;
      result.source = "User-Agent / Client Hints";
    }
    if (name === "Opera" && /Presto/i.test(ua)) result.version = version(ua, /Version\/([\d.]+)/i) || result.version;
    if (domestic) categories.push("国产");
    return result;
  }

  // Android WebViews usually still include Chrome in their UA.
  if (/Android/i.test(ua) && (/(?:[;\s(])wv(?:[;)\s]|$)/i.test(ua) || (/Version\/4\.0/i.test(ua) && /Chrome\//i.test(ua)))) {
    Object.assign(result, { name: "Android WebView", version: version(ua, /Chrome\/([\d.]+)/i) });
    categories.push("WebView");
    return result;
  }
  if (/WebView|ByteDanceWebView/i.test(ua) || (ios && webkit && !/Safari\/|CriOS\/|FxiOS\/|EdgiOS\//i.test(ua))) {
    result.name = "通用 WebView";
    categories.push("WebView");
    return result;
  }

  // On iOS, explicit product tokens take precedence over conflicting hints.
  // This also makes UA overrides and desktop-mode iPad detection consistent.
  if (ios && /CriOS\//i.test(ua)) return { ...result, name: "Google Chrome (iOS)", version: version(ua, /CriOS\/([\d.]+)/i) };
  if (ios && /Safari\//i.test(ua)) return { ...result, name: "Apple Safari", version: version(ua, /Version\/([\d.]+)/i), icon: "🧭" };
  const recognized = [
    ["Microsoft Edge", "Microsoft Edge", "🌊"], ["Opera", "Opera", "🔴"],
    ["Brave", "Brave", "🦁"], ["Vivaldi", "Vivaldi", "🎻"], ["Google Chrome", "Google Chrome", "🌐"],
  ];
  if (hints.brave) {
    const brand = brands.find(b => b.brand === "Brave");
    return { ...result, name: "Brave", version: brand ? brand.version : "", icon: "🦁", source: "Brave API" };
  }
  for (const [brandName, name, icon] of recognized) {
    const brand = brands.find(b => b.brand === brandName);
    if (brand) return { ...result, name, version: brand.version, icon, source: "User-Agent Client Hints" };
  }
  if (/CriOS\//i.test(ua)) return { ...result, name: "Google Chrome (iOS)", version: version(ua, /CriOS\/([\d.]+)/i) };
  if (/Chrome\//i.test(ua)) return { ...result, name: "Google Chrome", version: version(ua, /Chrome\/([\d.]+)/i) };
  if (/Chromium\//i.test(ua) || brands.some(b => b.brand === "Chromium")) {
    return { ...result, name: "Chromium", version: version(ua, /Chromium\/([\d.]+)/i) || brands.find(b => b.brand === "Chromium")?.version || "" };
  }
  if (/Safari\//i.test(ua)) return { ...result, name: "Apple Safari", version: version(ua, /Version\/([\d.]+)/i), icon: "🧭" };
  return result;
}

// All values are inserted as text. A user-agent, extension description or
// echoed header cannot introduce markup into the page.
const report = {};
const byId = id => document.getElementById(id);
const text = (id, value) => { byId(id).textContent = value; };
const display = value => value === undefined || value === null || value === "" ? UNKNOWN : String(value);
const yesNo = value => value === undefined || value === null ? UNAVAILABLE : value ? "是" : "否";

function safe(callback, fallback = undefined) {
  try { return callback(); } catch { return fallback; }
}

function renderRows(id, rows) {
  report[id] = Object.fromEntries(rows.map(([label, value]) => [label, display(value)]));
  const fragment = document.createDocumentFragment();
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "info-row";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = display(value);
    row.append(dt, dd);
    fragment.append(row);
  }
  byId(id).replaceChildren(fragment);
}

function renderIdentity(hints) {
  const browser = detectBrowser(navigator.userAgent, hints);
  const os = detectOS(navigator.userAgent, hints).trim();
  const engine = browser.engine + (browser.engineVersion ? " " + browser.engineVersion : "");
  report.browser = browser;
  report.os = os;
  report.userAgent = navigator.userAgent;
  text("browser-name", browser.name);
  text("browser-icon", browser.icon);
  text("browser-version", browser.version ? "版本 " + browser.version : "版本未公开");
  text("hero-engine", engine);
  text("hero-os", os);
  text("ua-string", navigator.userAgent);
  const tags = browser.categories.map(label => {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = label;
    return tag;
  });
  byId("tags").replaceChildren(...tags);
  renderRows("engine", [
    ["浏览器识别依据", browser.source], ["推断引擎", engine], ["UA 字符数", navigator.userAgent.length],
    ["包含 Chromium/Chrome", yesNo(/Chrome|Chromium|CriOS/i.test(navigator.userAgent))],
    ["包含 Safari", yesNo(/Safari/i.test(navigator.userAgent))],
    ["包含 Firefox", yesNo(/Firefox|FxiOS/i.test(navigator.userAgent))],
    ["包含 Mobile", yesNo(/Mobi/i.test(navigator.userAgent))],
    ["包含 like Gecko", yesNo(/like Gecko/i.test(navigator.userAgent))],
    ["设备像素比", window.devicePixelRatio], ["色深", screen.colorDepth + " bit"],
    ["像素深度", screen.pixelDepth + " bit"],
  ]);
  renderRows("system", [
    ["操作系统（推断）", os], ["navigator.platform", navigator.platform],
    ["navigator.vendor", navigator.vendor], ["navigator.product", navigator.product],
    ["AppVersion", navigator.appVersion], ["语言", navigator.language],
    ["所有语言", navigator.languages?.join(", ")], ["Cookie 启用", yesNo(navigator.cookieEnabled)],
    ["Do Not Track", navigator.doNotTrack], ["PDF 查看器", yesNo(navigator.pdfViewerEnabled)],
    ["WebDriver（自动化）", yesNo(navigator.webdriver)], ["安全上下文", yesNo(window.isSecureContext)],
  ]);
}

function renderScreen() {
  const media = query => safe(() => matchMedia(query).matches, false);
  renderRows("screen", [
    ["屏幕分辨率 (CSS px)", screen.width + " × " + screen.height],
    ["可用屏幕", screen.availWidth + " × " + screen.availHeight],
    ["窗口外尺寸", window.outerWidth + " × " + window.outerHeight],
    ["窗口内尺寸", window.innerWidth + " × " + window.innerHeight],
    ["布局视口", document.documentElement.clientWidth + " × " + document.documentElement.clientHeight],
    ["可视视口", window.visualViewport ? Math.round(visualViewport.width) + " × " + Math.round(visualViewport.height) : UNAVAILABLE],
    ["方向 / 角度", screen.orientation ? screen.orientation.type + " / " + screen.orientation.angle + "°" : UNAVAILABLE],
    ["设备像素比", window.devicePixelRatio], ["色彩模式", media("(prefers-color-scheme: dark)") ? "深色" : "浅色"],
    ["减少动效", yesNo(media("(prefers-reduced-motion: reduce)"))],
  ]);
}

function renderNetwork() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const offset = -new Date().getTimezoneOffset();
  const sign = offset < 0 ? "-" : "+";
  const timezoneOffset = sign + String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0") + ":" + String(Math.abs(offset) % 60).padStart(2, "0");
  renderRows("network", [
    ["在线状态", yesNo(navigator.onLine)], ["语言", navigator.language],
    ["时区", safe(() => Intl.DateTimeFormat().resolvedOptions().timeZone)],
    ["UTC 偏移", timezoneOffset], ["连接类型", connection?.type], ["有效网络类型", connection?.effectiveType],
    ["估计下行速度", connection?.downlink == null ? UNAVAILABLE : connection.downlink + " Mbps"],
    ["估计 RTT", connection?.rtt == null ? UNAVAILABLE : connection.rtt + " ms"],
    ["节省流量", yesNo(connection?.saveData)],
  ]);
}

function renderHardware(battery) {
  const media = query => safe(() => matchMedia(query).matches, false);
  renderRows("hardware", [
    ["CPU 逻辑核心", navigator.hardwareConcurrency], ["设备内存（估计）", navigator.deviceMemory ? navigator.deviceMemory + " GB" : UNAVAILABLE],
    ["最大触控点", navigator.maxTouchPoints], ["触控支持", yesNo("ontouchstart" in window || navigator.maxTouchPoints > 0)],
    ["指针类型", media("(pointer: coarse)") ? "粗精度（如触摸）" : media("(pointer: fine)") ? "精细（如鼠标）" : UNKNOWN],
    ["悬停支持", yesNo(media("(hover: hover)"))], ["Web Bluetooth", yesNo("bluetooth" in navigator)],
    ["Web USB", yesNo("usb" in navigator)], ["Web NFC", yesNo("NDEFReader" in window)],
    ["电池电量", battery ? Math.round(battery.level * 100) + "%" : UNAVAILABLE],
    ["充电状态", battery ? (battery.charging ? "充电中" : "未充电") : UNAVAILABLE],
  ]);
}

function canvasContext(type) {
  return safe(() => document.createElement("canvas").getContext(type), null);
}

function releaseContext(context) {
  if (context) safe(() => context.getExtension("WEBGL_lose_context")?.loseContext());
}

function renderWebGL() {
  const gl = canvasContext("webgl") || canvasContext("experimental-webgl");
  const gl2 = canvasContext("webgl2");
  let rows = [["WebGL", yesNo(Boolean(gl))], ["WebGL 2", yesNo(Boolean(gl2))]];
  if (gl || gl2) {
    const ctx = gl || gl2;
    const debug = safe(() => ctx.getExtension("WEBGL_debug_renderer_info"));
    const param = key => safe(() => ctx.getParameter(key));
    const viewport = param(ctx.MAX_VIEWPORT_DIMS);
    rows = rows.concat([
      ["GPU 厂商", debug ? param(debug.UNMASKED_VENDOR_WEBGL) : param(ctx.VENDOR)],
      ["GPU 渲染器", debug ? param(debug.UNMASKED_RENDERER_WEBGL) : param(ctx.RENDERER)],
      ["渲染器是否未经屏蔽", yesNo(Boolean(debug))],
      ["WebGL 版本", param(ctx.VERSION)], ["着色器版本", param(ctx.SHADING_LANGUAGE_VERSION)],
      ["最大纹理尺寸", param(ctx.MAX_TEXTURE_SIZE)], ["最大视口", viewport?.join(" × ")],
      ["支持的扩展数", safe(() => ctx.getSupportedExtensions()?.length)],
    ]);
  }
  renderRows("webgl", rows);
  releaseContext(gl);
  releaseContext(gl2);
  return { webgl: Boolean(gl), webgl2: Boolean(gl2) };
}

function storageWritable(property) {
  return safe(() => {
    const store = window[property];
    const key = "__browser_detector_" + Math.random().toString(36).slice(2);
    store.setItem(key, key);
    store.removeItem(key);
    return true;
  }, false);
}

function renderFeatures(gl, storage) {
  const has = (object, key) => safe(() => key in object && object[key] != null, false);
  const features = [
    ["Service Worker", has(navigator, "serviceWorker")], ["Web Worker", has(window, "Worker")],
    ["Shared Worker", has(window, "SharedWorker")], ["WebAssembly", has(window, "WebAssembly")],
    ["WebGL", gl.webgl], ["WebGL 2", gl.webgl2], ["WebGPU", has(navigator, "gpu")],
    ["WebRTC", has(window, "RTCPeerConnection")], ["WebSocket", has(window, "WebSocket")],
    ["WebTransport", has(window, "WebTransport")], ["Web Share", has(navigator, "share")],
    ["Web Bluetooth", has(navigator, "bluetooth")], ["Web USB", has(navigator, "usb")],
    ["Web NFC", has(window, "NDEFReader")], ["Web Serial", has(navigator, "serial")],
    ["Web MIDI", has(navigator, "requestMIDIAccess")],
    ["WebAuthn", has(navigator, "credentials") && has(window, "PublicKeyCredential")],
    ["Payment Request", has(window, "PaymentRequest")], ["Clipboard API", has(navigator, "clipboard")],
    ["Notifications", has(window, "Notification")], ["Push API", has(window, "PushManager")],
    ["Geolocation", has(navigator, "geolocation")], ["Battery API", has(navigator, "getBattery")],
    ["Vibration", has(navigator, "vibrate")], ["Permissions", has(navigator, "permissions")],
    ["File API", has(window, "FileReader")], ["File System Access", has(window, "showOpenFilePicker")],
    ["IndexedDB", storage.indexedDB], ["localStorage（可写）", storage.localStorage],
    ["sessionStorage（可写）", storage.sessionStorage], ["Cache API", storage.cache],
    ["Broadcast Channel", has(window, "BroadcastChannel")],
    ["Resize Observer", has(window, "ResizeObserver")], ["Intersection Observer", has(window, "IntersectionObserver")],
    ["Mutation Observer", has(window, "MutationObserver")], ["Canvas 2D", Boolean(canvasContext("2d"))],
    ["OffscreenCanvas", has(window, "OffscreenCanvas")], ["Speech Synthesis", has(window, "speechSynthesis")],
    ["Speech Recognition", has(window, "SpeechRecognition") || has(window, "webkitSpeechRecognition")],
    ["CSS Grid", safe(() => CSS.supports("display", "grid"), false)],
    ["CSS Flexbox", safe(() => CSS.supports("display", "flex"), false)],
    ["CSS Container Queries", safe(() => CSS.supports("container-type", "inline-size"), false)],
    ["CSS @supports", has(window.CSS, "supports")], ["Fullscreen API", Boolean(document.fullscreenEnabled)],
    ["Picture-in-Picture", Boolean(document.pictureInPictureEnabled)], ["Screen Wake Lock", has(navigator, "wakeLock")],
    ["Web Crypto", has(window.crypto, "subtle")], ["Web Locks", has(navigator, "locks")],
    ["Compression Streams", has(window, "CompressionStream")], ["Web Codecs", has(window, "VideoDecoder")],
    ["Media Devices", has(navigator, "mediaDevices")], ["URL Pattern", has(window, "URLPattern")],
    ["View Transition", has(document, "startViewTransition")], ["Origin Private File System", has(navigator.storage, "getDirectory")],
  ];
  report.features = Object.fromEntries(features);
  const items = features.map(([name, supported]) => {
    const li = document.createElement("li");
    li.className = "feature";
    const label = document.createElement("span");
    label.textContent = name;
    const badge = document.createElement("span");
    badge.className = supported ? "yes" : "no";
    badge.textContent = supported ? "可用" : "不可用";
    li.append(label, badge);
    return li;
  });
  byId("features").replaceChildren(...items);
  text("feature-count", features.filter(([, supported]) => supported).length + " / " + features.length);
}

function storageState() {
  return {
    localStorage: storageWritable("localStorage"),
    sessionStorage: storageWritable("sessionStorage"),
    indexedDB: safe(() => Boolean(window.indexedDB), false),
    cache: safe(() => Boolean(window.caches), false),
  };
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return UNKNOWN;
  return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
}

async function renderStorage(storage) {
  const rows = [
    ["localStorage（写入测试）", yesNo(storage.localStorage)],
    ["sessionStorage（写入测试）", yesNo(storage.sessionStorage)],
    ["IndexedDB API", yesNo(storage.indexedDB)], ["Cache API", yesNo(storage.cache)],
    ["Cookie 启用", yesNo(navigator.cookieEnabled)],
    ["存储已用估计", "查询中…"], ["存储配额估计", "查询中…"], ["持久化存储", "查询中…"],
  ];
  renderRows("storage", rows);
  let estimate;
  try { estimate = await navigator.storage?.estimate?.(); } catch { /* API restricted */ }
  rows[5][1] = estimate ? formatBytes(estimate.usage) : UNAVAILABLE;
  rows[6][1] = estimate ? formatBytes(estimate.quota) : UNAVAILABLE;
  try { rows[7][1] = yesNo(await navigator.storage?.persisted?.()); }
  catch { rows[7][1] = UNAVAILABLE; }
  renderRows("storage", rows);
}

function renderPlugins() {
  const plugins = safe(() => Array.from(navigator.plugins || []), []);
  renderRows("plugins", plugins.length ? plugins.map(plugin => [plugin.name, plugin.filename || plugin.description]) : [["插件", "无插件或浏览器未公开"]]);
}

function renderMisc() {
  const now = new Date();
  renderRows("misc", [
    ["检测时间", now.toLocaleString("zh-CN")], ["UTC 时间", now.toUTCString()],
    ["时间戳", now.getTime()], ["Referrer", document.referrer || "无"],
    ["页面协议", location.protocol], ["iframe 内运行", yesNo(window !== window.top)],
    ["页面可见", yesNo(!document.hidden)], ["历史记录长度", history.length], ["可编辑页面", yesNo(document.body.isContentEditable)],
    ["跨源隔离", yesNo(window.crossOriginIsolated)],
  ]);
}

function currentHints() {
  const uaData = safe(() => navigator.userAgentData);
  return {
    navigatorPlatform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    platform: uaData?.platform,
    mobile: uaData?.mobile,
    brands: uaData?.brands,
  };
}

async function renderHints(initialHints) {
  const hints = { ...initialHints };
  const uaData = safe(() => navigator.userAgentData);
  let highEntropyStatus = UNAVAILABLE;
  if (uaData && typeof uaData.getHighEntropyValues === "function") {
    try {
      Object.assign(hints, await uaData.getHighEntropyValues([
        "platformVersion", "architecture", "model", "fullVersionList", "uaFullVersion", "bitness", "wow64",
      ]));
      highEntropyStatus = "已读取";
    } catch { highEntropyStatus = "读取失败或受限"; }
  }
  try { hints.brave = Boolean(await navigator.brave?.isBrave?.()); } catch { /* not exposed */ }

  const brands = list => list?.map(brand => brand.brand + " " + brand.version).join(", ");
  renderRows("hints", [
    ["高熵值读取", highEntropyStatus], ["平台", hints.platform], ["平台版本", hints.platformVersion],
    ["架构", hints.architecture], ["型号", hints.model], ["位数", hints.bitness], ["WoW64", yesNo(hints.wow64)],
    ["移动端标志", yesNo(hints.mobile)], ["浏览器 Brands", brands(hints.brands)],
    ["完整版本列表", brands(hints.fullVersionList)], ["UA Full Version", hints.uaFullVersion],
  ]);
  renderIdentity(hints);
}

async function renderBattery() {
  try {
    if (typeof navigator.getBattery !== "function") return;
    const battery = await navigator.getBattery();
    const update = () => renderHardware(battery);
    update();
    battery.addEventListener("levelchange", update);
    battery.addEventListener("chargingchange", update);
  } catch { /* report already shows unavailable battery information */ }
}

async function renderRequest() {
  renderRows("headers", [["状态", "获取中…"]]);
  renderRows("edge", [["状态", "获取中…"]]);
  try {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timeout = setTimeout(() => controller?.abort(), 8000);
    let data;
    try {
      const res = await fetch("/api/headers", { cache: "no-store", credentials: "omit", signal: controller?.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      data = await res.json();
    } finally { clearTimeout(timeout); }
    if (!data.headers || !data.edge) throw new Error("Invalid response");
    renderRows("headers", Object.entries(data.headers).sort(([a], [b]) => a.localeCompare(b)));
    renderRows("edge", [
      ["Cloudflare 数据中心", data.edge.colo], ["国家/地区代码（网络推断）", data.edge.country],
      ["HTTP 协议", data.edge.httpProtocol], ["TLS 版本", data.edge.tlsVersion], ["TLS 加密套件", data.edge.tlsCipher],
    ]);
  } catch {
    renderRows("headers", [["状态", "同源诊断接口不可用，请稍后重新检测"]]);
    renderRows("edge", [["状态", UNAVAILABLE]]);
  }
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(value); return; } catch { /* fallback for restricted WebViews */ }
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  document.body.append(textarea);
  textarea.select();
  const copied = safe(() => document.execCommand("copy"), false);
  textarea.remove();
  if (!copied) throw new Error("copy unavailable");
}

function reportJSON() {
  return JSON.stringify({ generatedAt: new Date().toISOString(), ...report }, null, 2);
}

function registerActions() {
  const notify = message => text("status", message);
  byId("refresh").addEventListener("click", () => location.reload());
  byId("copy-ua").addEventListener("click", async () => {
    try { await copyText(navigator.userAgent); notify("已复制 UA"); }
    catch { notify("无法自动复制，请选中 UA 文本手动复制"); }
  });
  byId("copy-report").addEventListener("click", async () => {
    try { await copyText(reportJSON()); notify("已复制 JSON 报告"); }
    catch { notify("无法自动复制，可使用导出 JSON"); }
  });
  byId("download").addEventListener("click", () => {
    try {
      const url = URL.createObjectURL(new Blob([reportJSON()], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "browser-report-" + Date.now() + ".json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("已发起报告下载");
    } catch { notify("下载不可用，可尝试复制报告"); }
  });
  byId("analyze-ua").addEventListener("click", () => {
    const ua = byId("ua-input").value.trim();
    if (!ua) { text("ua-result", "请输入 User-Agent"); return; }
    const browser = detectBrowser(ua);
    text("ua-result", [browser.name, browser.version, browser.engine, detectOS(ua).trim(), browser.categories.join(" · ")].filter(Boolean).join(" | "));
  });
}

async function start() {
  const hints = currentHints();
  const storage = storageState();
  registerActions();
  renderIdentity(hints);
  renderScreen();
  renderNetwork();
  renderHardware();
  renderMisc();
  renderPlugins();
  renderFeatures(renderWebGL(), storage);
  window.addEventListener("resize", renderScreen);
  window.addEventListener("online", renderNetwork);
  window.addEventListener("offline", renderNetwork);
  document.addEventListener("visibilitychange", renderMisc);
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  connection?.addEventListener?.("change", renderNetwork);

  byId("download").disabled = true;
  byId("copy-report").disabled = true;
  text("status", "正在读取扩展诊断信息…");
  const pending = Promise.allSettled([
    renderStorage(storage), renderHints(hints), renderBattery(), renderRequest(),
  ]);
  // A restricted browser API should not indefinitely disable the report actions.
  let timer;
  await Promise.race([pending, new Promise(resolve => { timer = setTimeout(resolve, 10000); })]);
  clearTimeout(timer);
  byId("download").disabled = false;
  byId("copy-report").disabled = false;
  text("status", "检测完成，报告可复制或导出");
}

if (typeof document !== "undefined") {
  start().catch(() => text("status", "部分检测未能完成，可尝试重新检测"));
}
`;
