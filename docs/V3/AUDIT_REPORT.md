# AUDIT_REPORT · P/S Game1 V3

Baseline: `400db4d2d504c48a522dd15ccc4cbaf62014cb1d` (HEAD khớp lúc bắt đầu). Project: `PS_Game1_EH/effect.ehproj`. Editor: Effect House **5.17.0**.

## Bằng chứng đã đọc

| Hạng mục | File / API |
|---|---|
| Runtime | `Assets/Scripts/GameManager.ts`, `SpeechFeasibilityProbe.ts` |
| Scene | `Assets/main.scene` (PromptLetter/ExpectHint/HeardPopup/Result*) |
| API keyword | `Library/CompiledScripts/Types/AudioComponent.d.ts` — `KeywordHit` → `string[]`, `KeywordMiss` không args, `enabled` hiệu lực update sau, `targetKeywords` thay ngay |
| i18n | `Translations/*` (title DIET…, Touch to get started, Match keywords) |
| Clip tái hiện | Bảng 2 ván trong `PS_Game1_V3_Cursor.md` §2 |

## Vấn đề phát hiện → xử lý

| # | Vấn đề | Sửa |
|---|---|---|
| 1 | `keywordReady` chỉ = built; UI “Đang nghe…” trước khi enabled | Tách `keywordBuilt` / `keywordEnabled` / `keywordObserved` / `keywordError`; PREPARE chờ event hoặc timeout 1.2s |
| 2 | Lọc hit qua `wordToLetter` gồm cả P/A dù arm T/S/M | Lọc theo `armedSet`; ALL_RUN mặc định; ACTIVE_ROUND đổi `targetKeywords` theo lượt |
| 3 | `['may']@5200` trên S vẫn có thể lọt token cũ | `callbackGen` + `listenToken`; reject `stale_*` / `outside_round_window` |
| 4 | `commitFeedback` đo `dtMs≈0` gây hiểu nhầm | Log `recvMs` + `frame`; bỏ dt giả |
| 5 | Envelope theo volume | Thưởng lúc match đầu + nhún mascot; volume tắt |
| 6 | RecordStart → `resetToReady` mất ván | Bỏ qua khi PLAY/PREPARE |
| 7 | Probe hardcode P + detector riêng | Probe không còn build detector; QA qua `voiceTestMode` |
| 8 | Marker: mọi lượt cũ = done | Phân `matches` / `missed` / active |
| 9 | UI chồng: letter y=-360, popup y=-340 | Letter -250 / hint -330 / popup -420; popup size lấy từ scene |
| 10 | Result trên mặt + copy “Khớp từ khóa” | Panel xuống; copy 0–3 tiếng Việt brand |
| 11 | Translations en = DIET / Match keywords | Ép mọi locale = chuỗi Việt brand |
| 12 | Fallback TIMED âm thầm | Báo trước 1 lần chạm; không hiện điểm giọng trên TIMED |
| 13 | Mũ to | Image size 24×13.9 → 21.6×12.51 (~−10%) |

## Giả thuyết chưa kiểm chứng trên máy

- Nguồn “may” lúc ~s28 (nhầm engine vs nói thật vs callback trễ).
- Độ trễ engine keyword → frame popup (không có timestamp âm thanh trong API).
- Mic permission / FPS / locale TikTok thực tế.
- So sánh A/B ALL_RUN vs ACTIVE_ROUND trên cùng câu nói thật.
- Hat cánh trên khuôn mặt thật (preview desktop dùng face sample).

## Thao tác Editor đã làm

- `EHScript.edit` GameManager + SpeechFeasibilityProbe (compile OK).
- `ScreenTransform` PromptLetter / ExpectHint / HeardPopup / ResultPanel / ResultLabel.
- `Image.size` Hat; ẩn ModeLabel READY; Text Title/Result mặc định.
- `eh.project.save`; preview reload capture READY.

## Backup

`PS_Game1_EH/_v3_backup/` — `main.scene.bak`, `GameManager.ts.bak`, `SpeechFeasibilityProbe.ts.bak`.
