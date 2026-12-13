# SETUP — P/S Tết | Game 01 | Dẻo miệng ăn Tết

Hướng dẫn gắn / mở lại prototype Effect House. **Không đăng, không nộp duyệt.**

> **V3 (hiện hành):** audit/sửa/voice/UI — xem `docs/V3/` (`AUDIT_REPORT.md`, `VOICE_TEST_GUIDE.md`, `CHANGELOG_V3.md`, `FEASIBILITY_REPORT.md`, `QA_TEST_MATRIX.csv`). Regression: `node docs/V3/runtime_logic.test.mjs`.

## Môi trường đã dùng khi bàn giao

| Hạng mục | Giá trị |
|---|---|
| Effect House | **5.17.0** (`/Applications/Effect House.app`) |
| OS | macOS 27.2.1 (Darwin 27.2.0, arm64) |
| Kết nối agent | Effect House MCP / eh kernel connected (port 9100) |
| Project Effect House | `/Users/elyx/Downloads/Redder/PS_Game1_EH` (`effect.ehproj`) |
| Kit nguồn | `/Users/elyx/Downloads/Redder/PS_Game1` |

## Mở project

1. Mở Effect House 5.17.0.
2. File → Open → chọn thư mục `PS_Game1_EH` (hoặc `effect.ehproj`).
3. Kiểm tra Hierarchy có: `HatHeadTracker` / `Hat` / `BrandBadge`, `GameUI` (Ready/Play/Result), `GameManagerHost`.
4. Preview desktop: chạm **CHẠM ĐỂ BẮT ĐẦU**. Nhãn mode mặc định `TIMED`.
5. Chạm vùng dưới nút Start (gần cạnh dưới an toàn) để **xoay mode** `TIMED → KEYWORD → QA → …`.

## Scripts APJS (đã gắn)

| Script | Host | Vai trò |
|---|---|---|
| `Assets/Scripts/GameManager.ts` | `GameManagerHost` | READY / PLAY / RESULT, TIMED + KEYWORD + QA, volume envelopes |
| `Assets/Scripts/SpeechFeasibilityProbe.ts` | `SpeechProbeUI` (nên **disabled**) | Probe mic/keyword 5 giây — giữ để tái kiểm, tắt khi chơi bản đầy đủ |

Logic thuần (test Node, không chạy trong EH runtime): `PS_Game1/logic/*` và `PS_Game1/qa/logic.test.mjs`.

## Chế độ tương tác

| Mode | Hành vi trong bản build | Native |
|---|---|---|
| **TIMED** (mặc định) | 15s / 3 lượt; không chấm lời nói; kết quả “ĐÃ HOÀN THÀNH 3 LƯỢT” | Có |
| **KEYWORD** | `APJS.KeywordDetector` + `targetKeywords` theo chữ lượt; nhãn “Có từ khóa n/3” | API có; **chưa đo đúng tiếng Việt trên máy thật** |
| **QA** | Cố định P,S,T; bật keyword detector như KEYWORD để ghi CSV từng chữ | Như KEYWORD |
| **INITIAL** | **Không triển khai native** — không có STT/transcript API trong APJS 5.17.0 | Không hỗ trợ |

Không mô phỏng STT. Không Web Speech API. Không gửi âm thanh ra ngoài.

## Cấu hình tay bắt buộc trong Effect House

### 1) Quyền micro / preview

- Trên **máy thật (TikTok preview)**: cho phép microphone khi được hỏi.
- Desktop preview: `VolumeDetector` đo được `vol=0` trong clip mẫu — **không** coi là đã chứng minh mic người thật.
- Nếu từ chối mic: chơi TIMED, hiện “Chơi theo giờ” (không chấm điểm từ âm lượng).

### 2) Visual Scripting Keyword Detection (thí nghiệm riêng — chưa tích hợp APJS)

Effect House AI/APJS **không** tự tạo graph Visual Scripting. Cầu nối node ↔ APJS **không** có sẵn.

Làm tay nếu muốn so sánh với `KeywordDetector` APJS:

1. Mở Visual Scripting.
2. Thêm **Audio From Microphone** → **Keyword Detection** → **Detection Output** (tiêu thụ stream; **không** nối Speaker để tránh feedback).
3. Keyword Type / Keyword: thử nhóm `phát,phúc,phú` (cú pháp comma-separated theo bản cài).
4. Nối **Detected** → cập nhật Text “Detected Keyword(s)” và counter.
5. Ghi kết quả vào `REPORT.md` / `qa/results.csv` với ghi chú `vs_graph` — trạng thái bàn giao: **chưa tích hợp** với `GameManager`.

Tài liệu:

- [Keyword Detection](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/keyword-detection)
- [Audio From Microphone](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/audio-from-microphone)

### 3) Mũ (Head Tracker)

- `Hat` là `Image` con của `Head` trong `HatHeadTracker`; `BrandBadge` là con của `Hat`.
- Cần **tinh chỉnh tay** vị trí/scale trên mặt thật (trán, rộng ~1.75× bề ngang mặt) — preview desktop có thể không hiện rõ mũ trên clip mẫu.
- Thay `brand_temp.png` bằng logo chính thức trước phát hành.

### 4) Font / vùng an toàn TikTok

- Font: `Bold.ttf` (chữ lớn), `Classic.ttf` (HUD) — kiểm tra dấu tiếng Việt trên thiết bị.
- Đẩy nút Start/Replay, đồng hồ, chữ đề bài khỏi vùng record TikTok trên máy dài/hẹp nếu bị che.

### 5) Tắt probe khi chơi bản đầy đủ

- Hierarchy → `SpeechProbeUI` → disable (đã tắt trong bản bàn giao; bật lại chỉ khi đo feasibility).

## Kiểm thử kit (không cần mic)

Từ thư mục `PS_Game1`:

```bash
node qa/check.mjs
node qa/logic.test.mjs
```

## QA trên thiết bị (bắt buộc trước khi kết luận KEYWORD)

1. Preview trên iOS và Android.
2. Mode KEYWORD / QA: chạy ca 01–04 (và ideally 24 ca) với giọng thật.
3. Ghi `qa/results.csv` — **không** điền kết quả giả từ desktop.
4. Ngưỡng nội bộ đề xuất (SPEC §5): đúng ≥90%, nhầm ≤5%, không đếm trùng / trễ lượt.

## Không làm

- Không Publish / Submit effect.
- Không dùng dịch vụ STT ngoài.
- Không lưu âm thanh / ảnh người chơi.
