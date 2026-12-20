import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import worker from "../worker.js";

const BASE_URL = "https://detector.example";
const request = (path, init) => new Request(BASE_URL + path, init);

test("serves the page and single-file assets with appropriate content types", async () => {
  for (const [path, type] of [
    ["/", "text/html"], ["/app.js", "text/javascript"], ["/style.css", "text/css"],
  ]) {
    const response = await worker.fetch(request(path));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), new RegExp("^" + type));
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.ok((await response.text()).length > 100);
    const head = await worker.fetch(request(path, { method: "HEAD" }));
    assert.equal(await head.text(), "");
  }
  assert.equal((await worker.fetch(request("/favicon.ico"))).status, 204);
  assert.equal((await worker.fetch(request("/missing"))).status, 404);
  const post = await worker.fetch(request("/", { method: "POST" }));
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
  const health = await worker.fetch(request("/healthz"));
  assert.deepEqual(await health.json(), { status: "ok" });
});

test("diagnostics are uncached and only echo allowed request headers", async () => {
  const req = request("/api/headers", {
    headers: {
      "User-Agent": "Test Agent",
      "Accept-Language": "zh-CN",
      "Sec-CH-UA": '"Chromium";v="145"',
      "Sec-CH-UA-Unknown": "not-whitelisted",
      "Cookie": "session=secret",
      "Authorization": "Bearer secret",
      "CF-Connecting-IP": "192.0.2.1",
      "X-API-Key": "secret",
    },
  });
  Object.defineProperty(req, "cf", { value: { colo: "HKG", country: "HK", httpProtocol: "HTTP/2", tlsVersion: "TLSv1.3", tlsCipher: "test" } });
  const response = await worker.fetch(req);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(response.headers.has("access-control-allow-origin"), false);
  const info = await response.json();
  assert.equal(info.headers["user-agent"], "Test Agent");
  assert.equal(info.headers["accept-language"], "zh-CN");
  assert.equal(info.headers["sec-ch-ua"], '"Chromium";v="145"');
  for (const name of ["cookie", "authorization", "cf-connecting-ip", "x-api-key", "sec-ch-ua-unknown"]) {
    assert.equal(Object.hasOwn(info.headers, name), false);
  }
  assert.equal(info.edge.colo, "HKG");
  assert.equal(info.edge.tlsVersion, "TLSv1.3");
  const local = await worker.fetch(request("/api/headers"));
  assert.equal((await local.json()).edge.colo, null);
});

const script = await (await worker.fetch(request("/app.js"))).text();
function browserContext(globals = {}) {
  const context = vm.createContext(globals);
  new vm.Script(script, { filename: "app.js" }).runInContext(context);
  return context;
}

test("browser rules prioritize app and WebView UA tokens and handle engines correctly", () => {
  const context = browserContext();
  const android = "Mozilla/5.0 (Linux; Android 13; HUAWEI ABC; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
  const cases = [
    [android + " MicroMessenger/8.0.1 wxwork/4.1.0", "企业微信 内置浏览器", "Blink"],
    [android + " MQQBrowser/12.0 QQ/9.0.1", "QQ/TIM 内置浏览器", "Blink"],
    [android, "Google Chrome", "Blink"],
    [android + " HuaweiBrowser/13.0", "华为浏览器", "Blink"],
    [android.replace("Mobile)", "Mobile; wv)"), "Android WebView", "Blink"],
    [iphone + " CriOS/120.0 Mobile/15E148 Safari/604.1", "Google Chrome (iOS)", "WebKit"],
    [iphone + " FxiOS/121.1 Mobile/15E148 Safari/605.1", "Mozilla Firefox", "WebKit"],
    [iphone + " EdgiOS/120.0 Mobile/15E148 Safari/605.1", "Microsoft Edge", "WebKit"],
    [chrome + " Edge/18.19041", "Microsoft Edge", "EdgeHTML"],
    [chrome + " Edg/120.0.0.0", "Microsoft Edge", "Blink"],
    ["Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko", "Internet Explorer", "Trident"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0", "Mozilla Firefox", "Gecko"],
  ];
  for (const [ua, name, engine] of cases) {
    const result = context.detectBrowser(ua);
    assert.equal(result.name, name, ua);
    assert.equal(result.engine, engine, ua);
  }
  assert.equal(context.detectOS(chrome, { platform: "Windows", platformVersion: "13.0.0" }), "Windows 11");
  assert.equal(context.detectOS(chrome, { platform: "Windows", platformVersion: "10.0.0" }), "Windows 10");
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
  const ipadHints = { navigatorPlatform: "MacIntel", maxTouchPoints: 5 };
  assert.equal(context.detectOS(mac, ipadHints), "iPadOS");
  assert.equal(context.detectBrowser(mac, ipadHints).categories[0], "平板");
  assert.equal(context.detectBrowser(chrome, { brave: true }).name, "Brave");
  assert.equal(context.detectBrowser(iphone + " Version/17.5 Mobile/15E148 Safari/604.1", {
    brands: [{ brand: "Chromium", version: "120" }],
  }).name, "Apple Safari");
  assert.equal(context.detectBrowser(chrome, { fullVersionList: [{ brand: "Google Chrome", version: "120.0.6099.1" }] }).version, "120.0.6099.1");
});

test("storage quota is queried once, updates zero usage and handles restrictions", async () => {
  let estimateCalls = 0;
  const context = browserContext({
    navigator: {
      cookieEnabled: true,
      storage: {
        estimate: async () => { estimateCalls++; return { usage: 0, quota: 1048576 }; },
        persisted: async () => false,
      },
    },
  });
  // Isolate the asynchronous storage logic from the DOM.
  vm.runInContext("renderRows = (id, rows) => { report[id] = Object.fromEntries(rows); };", context);
  const storage = { localStorage: true, sessionStorage: true, indexedDB: true, cache: false };
  await context.renderStorage(storage);
  assert.equal(estimateCalls, 1);
  assert.equal(vm.runInContext('report.storage["存储已用估计"]', context), "0.0 MiB");
  assert.equal(vm.runInContext('report.storage["存储配额估计"]', context), "1.0 MiB");
  context.navigator.storage.estimate = async () => { throw new Error("restricted"); };
  await context.renderStorage(storage);
  assert.equal(vm.runInContext('report.storage["存储配额估计"]', context), "不可用或未公开");
});
