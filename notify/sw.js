// 買い通知：GitHub Actions から届いたプッシュを通知に出す。
const PICKS = "https://momokuomomo-crypto.github.io/kb-dashboard/picks.html";
const IPAT = "https://www.ipat.jra.go.jp/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function remember(n) {
  // 最近の通知をアプリの画面に出すために10件まで残す
  try {
    const c = await caches.open("kb-notify-log");
    const r = await c.match("log");
    const log = r ? await r.json() : [];
    log.unshift({ title: n.title, body: n.body, url: n.url || "", at: new Date().toISOString() });
    await c.put("log", new Response(JSON.stringify(log.slice(0, 10))));
  } catch (_) {}
  const cs = await self.clients.matchAll({ type: "window" });
  cs.forEach((c) => c.postMessage("log"));
}

self.addEventListener("push", (e) => {
  let n = {};
  try { n = e.data ? e.data.json() : {}; } catch (_) { n = { title: e.data ? e.data.text() : "" }; }
  const title = n.title || "買い通知";
  const body = n.body || "";
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body,
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: n.tag || "kb-buy",
      renotify: true,
      requireInteraction: true,
      vibrate: [400, 150, 400, 150, 400],
      data: { url: n.url || IPAT },
      actions: [
        { action: "pat", title: "即PATを開く" },
        { action: "picks", title: "買い目を見る" },
      ],
    }),
    remember({ title, body, url: n.url }),
  ]));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  // ボタン（即PAT／買い目）を押したときだけリンク先へ。通知そのものを押したら買い通知アプリを開く。
  if (e.action === "pat" || e.action === "picks") {
    const url = e.action === "picks" ? PICKS : (e.notification.data && e.notification.data.url) || IPAT;
    e.waitUntil(self.clients.openWindow(url));
    return;
  }
  e.waitUntil(openApp());
});

async function openApp() {
  const app = self.registration.scope; // .../kb-dashboard/notify/
  const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const c = cs.find((w) => w.url.startsWith(app));
  if (c) {
    c.postMessage("open");
    return c.focus();
  }
  return self.clients.openWindow(app + "#latest");
}
