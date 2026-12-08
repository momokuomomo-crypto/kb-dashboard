#!/usr/bin/env bash
# 定時実行の「開催日の前後だけ動かす」判定。.github/race_calendar.txt を使う（日付は日本時間）。
#   raceday.sh MODE [YYYY-MM-DD [HH]]
#   MODE:
#     today    今日が開催日
#     tomorrow 明日が開催日（前日の処理）
#     auto     15時以降なら明日、それより前なら今日が開催日（前日夜と当日朝の両方を持つワークフロー用）
#     recent   今日か昨日が開催日（結果の取り込み。夜の実行が翌日にずれても取りこぼさない）
#     after    昨日が開催日で今日は開催日でない（連続開催の明けの日に1回だけ）
#     window   昨日・今日・明日のどれかが開催日
#     pages    window の日は毎回、それ以外の日は12時台の1回だけ
#     check    判定はせず、昨日・今日・明日が開催日かを表示する
# 定時実行（schedule）以外（手動・ほかのワークフローからの起動）はいつでも動かす。
# GITHUB_OUTPUT があれば run=true/false を書く。終了コードは動かすなら0、動かさないなら1（GITHUB_OUTPUT があるときは常に0）。
set -u
mode="${1:-window}"
d="${2:-$(TZ=Asia/Tokyo date +%F)}"
h="${3:-$(TZ=Asia/Tokyo date +%-H)}"
cal="$(dirname "$0")/race_calendar.txt"

is_race() { # $1 = YYYY-MM-DD
  if grep -qx "+$1" "$cal" 2>/dev/null; then return 0; fi
  if grep -qx -- "-$1" "$cal" 2>/dev/null; then return 1; fi
  case "$(date -d "$1" +%u)" in 6|7) return 0 ;; *) return 1 ;; esac
}
yd=$(date -d "$d -1 day" +%F); td=$(date -d "$d +1 day" +%F)
r() { is_race "$1" && echo 1 || echo 0; }
Y=$(r "$yd"); T=$(r "$d"); N=$(r "$td")

run=0
case "$mode" in
  today)    [ "$T" = 1 ] && run=1 ;;
  tomorrow) [ "$N" = 1 ] && run=1 ;;
  auto)     if [ "$h" -ge 15 ]; then [ "$N" = 1 ] && run=1; else [ "$T" = 1 ] && run=1; fi ;;
  recent)   { [ "$T" = 1 ] || [ "$Y" = 1 ]; } && run=1 ;;
  after)    [ "$Y" = 1 ] && [ "$T" = 0 ] && run=1 ;;
  window)   { [ "$Y" = 1 ] || [ "$T" = 1 ] || [ "$N" = 1 ]; } && run=1 ;;
  pages)    { [ "$Y" = 1 ] || [ "$T" = 1 ] || [ "$N" = 1 ] || [ "$h" = 12 ]; } && run=1 ;;
  check)    echo "昨日 $yd:$Y 今日 $d:$T 明日 $td:$N（1=開催日）"; exit 0 ;;
  *) echo "unknown mode $mode" >&2; exit 2 ;;
esac
ev="${GITHUB_EVENT_NAME:-schedule}"
if [ "$ev" != "schedule" ]; then run=1; fi
echo "mode=$mode date=$d hour=$h event=$ev 昨日=$Y 今日=$T 明日=$N → $([ $run = 1 ] && echo 実行 || echo '開催日の前後でないので何もしない')"
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "run=$([ $run = 1 ] && echo true || echo false)" >> "$GITHUB_OUTPUT"; exit 0
fi
[ "$run" = 1 ]
