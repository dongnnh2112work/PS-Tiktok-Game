# CHANGELOG_V3

## Runtime (`PS_Game1_EH/Assets/Scripts/GameManager.ts`)

- Thêm `voiceTestMode`, `keywordArmMode` (`ALL_RUN` \| `ACTIVE_ROUND`), `voiceTestHideDecor`.
- Lifecycle: `READY` → `PREPARE` (bật detector + timeout) → `PLAY` (đồng hồ 15s / 3×5s) → `RESULT`.
- Một `KeywordDetector`: Hit + Miss (Miss chỉ đếm tổng); không volume-reward.
- `armedSet` lọc hit; ưu tiên từ đúng chữ trong mảng; 1 điểm/lượt; debounce 650ms cùng từ.
- `callbackGen` chống callback trễ qua biên lượt.
- QA ring 5 hit gần nhất (thời điểm, session, round, armed, raw, chosen, reason).
- Feedback: `✓ Word` + `Chuẩn rồi!` / `Nghe được “…” · Thử lại với X`; result copy 0–3.
- Envelope + mascot pulse khi match; RecordStart không reset khi đang chơi.
- TIMED: thông báo trước khi fallback; không ghi điểm keyword.

## Probe

- `SpeechFeasibilityProbe.ts` không còn tạo detector song song.

## Scene / i18n

- Tách vùng Prompt / ExpectHint / HeardPopup; ResultPanel hạ xuống.
- Hat −10%; Translations brand giữ tiếng Việt mọi locale.
- ModeLabel ẩn trên READY (CTA nằm trên texture Start).

## Tests / docs

- `docs/V3/runtime_logic.mjs` + `runtime_logic.test.mjs` (18 PASS).
- `QA_TEST_MATRIX.csv`, `AUDIT_REPORT.md`, `VOICE_TEST_GUIDE.md`, `FEASIBILITY_REPORT.md`.
