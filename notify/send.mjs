// 買い通知を「買い通知」アプリ（Web Push）に送る。GitHub Actions から呼ぶ。
//   node send.mjs <notify.md>      … weekend.py が書いた通知文（1行目がタイトル）
//   node send.mjs --test           … テスト通知
//   node send.mjs --message "タイトル" ["本文"] ["押したとき開くURL"]  … 任意のお知らせ（作業完了の連絡など）
// 環境変数 NOTIFY_PROJECT（例「競艇」。省略時「競馬」）をタイトルの頭に【】で付ける。ほかのプロジェクトも同じアプリで受け取るため。
// 設定は環境変数 NOTIFY_CONFIG（JSON。非公開の kb-project の config/notify.json から読む）:
//   {"vapid_public": "...", "vapid_private": "...", "subscriptions": [{endpoint, keys:{p256dh, auth}}, ...]}
// 公開リポジトリのログに出るので、宛先や鍵は表示しない。
import { readFileSync } from "node:fs";
import webpush from "web-push";

const IPAT = "https://www.ipat.jra.go.jp/";
const APP = "https://momokuomomo-crypto.github.io/kb-dashboard/notify/";
const PICKS = "https://momokuomomo-crypto.github.io/kb-dashboard/picks.html";

export function buildPayload(text) {
  const lines = text.split("\n");
  const title = (lines[0] || "").trim().slice(0, 200) || "買い通知";
  const body = lines.slice(1)
    .filter((l) => l.trim() && !/^最新は |^即PATを開く:/.test(l.trim()))
    .map((l) => l.replace(/\*\*/g, "").replace(/@\S+\s*/g, "").replace(/^\s*-\s*/, "・").trim())
    .filter((l) => l && !/^（?\d\d:\d\d のオッズ）$/.test(l))
    .join("\n")
    .slice(0, 1500);
  const tag = /^直前|^買う|^金額変更/.test(title) ? "kb-buy" : "kb-info";
  return { title, body, url: IPAT, tag };
}

async function main() {
  const arg = process.argv[2];
  const [, , , mTitle, mBody, mUrl] = process.argv;
  const payload = arg === "--message"
    ? { title: (mTitle || "お知らせ").slice(0, 200), body: (mBody || "").slice(0, 1500), url: mUrl || PICKS, tag: "kb-msg" }
    : arg === "--test"
    ? { title: "テスト 東京3R 8番 複勝 8,200円・目安1.2倍以上", body: "GitHub からのテスト通知です。本番もこの形で届きます。押すと即PATが開きます。", url: IPAT, tag: "kb-test" }
    : buildPayload(readFileSync(arg, "utf8"));
  const project = (process.env.NOTIFY_PROJECT || "競馬").trim();
  if (project) payload.title = `【${project}】${payload.title}`.slice(0, 200);
  if (arg === "--message" && !mUrl && project !== "競馬") payload.url = APP;
  const topic = payload.tag;  // Web Push の topic は英数字だけ
  payload.tag = `${payload.tag}-${project}`;  // 端末の通知はプロジェクトごとに分ける
  const cfg = JSON.parse(process.env.NOTIFY_CONFIG || "{}");
  const subs = cfg.subscriptions || [];
  if (!cfg.vapid_private || !subs.length) { console.log("アプリの登録がないので送らない"); return; }
  webpush.setVapidDetails("https://momokuomomo-crypto.github.io/kb-dashboard/notify/", cfg.vapid_public, cfg.vapid_private);
  let ok = 0, ng = 0;
  for (const [i, s] of subs.entries()) {
    try {
      await webpush.sendNotification(s, JSON.stringify(payload), { TTL: 1800, urgency: "high", topic });
      ok++;
    } catch (e) {
      ng++;
      console.log(`端末${i + 1}: 送れませんでした（${e.statusCode || e.message}）${[404, 410].includes(e.statusCode) ? " 登録が切れています。アプリで登録し直してください" : ""}`);
    }
  }
  console.log(`アプリ通知: ${ok}台に送信${ng ? `、${ng}台失敗` : ""}`);
  if (!ok && ng) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) main();
