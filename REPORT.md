# REPORT — P/S Tết | Game 01 | Dẻo miệng ăn Tết

Bản thử Effect House. **Không publish / không submit.**  
Phân loại kết quả: **đã đo** · **giả lập / fixture** · **chưa kiểm tra**.

## 1. Môi trường

| Hạng mục | Giá trị | Loại |
|---|---|---|
| Effect House | 5.17.0 | đã đo |
| OS | macOS 27.2.1 (arm64) | đã đo |
| Kết nối editor | MCP eh kernel ↔ Instance1 port 9100, healthy | đã đo |
| Project | `/Users/elyx/Downloads/Redder/PS_Game1_EH` | đã đo |
| Kit | `/Users/elyx/Downloads/Redder/PS_Game1` | đã đo |
| Ngày | 2026-12-12 | đã đo |

## 2. Câu hỏi sản phẩm (SPEC §1)

> Khi thấy P, người chơi nói bất kỳ câu bắt đầu bằng P hay chỉ từ đặt trước?

| Nhánh | Trả lời kỹ thuật trên EH 5.17.0 |
|---|---|
| **INITIAL** (chữ cái đầu, câu tự do) | **Không khả thi native** — không có Speech-to-Text / transcript API trong APJS. Voice modality docs: “No speech beyond keywords.” |
| **KEYWORD** (từ trong danh sách) | Có `APJS.KeywordDetector` (`targetKeywords: string[]`, sự kiện `KeywordHit` / `KeywordMiss`). Không chứng minh được độ đúng tiếng Việt trên desktop. |
| **TIMED** | Luôn khả thi; không phụ thuộc nhận diện lời. |

Logic chữ cái đầu (NFC, giữ A/Ă/Â) có trong `logic/initialMatch.ts` và đã **fixture-test** — nhưng **không** được gắn native vì thiếu STT.

## 3. Khả năng native đã kiểm trong editor

### 3.1 INITIAL — full Vietnamese transcript

| Mục | Chi tiết |
|---|---|
| API / node tìm được | **Không** — không có STT class trong `APJS` / `AudioComponent.d.ts`; docs “speech-to-text” chỉ là mô tả use-case của mic, không có node STT riêng trong catalog đã search |
| Kiểu đầu ra | N/A |
| Giới hạn 5.17.0 | Không nhận văn bản tiếng Việt đủ câu / ổn định theo lượt |
| Kết luận | **KHÔNG ĐẠT** |
| Loại bằng chứng | đã đo (khảo sát API + runtime log `INITIAL: NO STT API in APJS 5.17.0`) |

### 3.2 KEYWORD — KeywordDetector

| Mục | Chi tiết |
|---|---|
| API | `APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(AudioDetectionType.Keyword)` → `KeywordDetector` |
| Nguồn | `AudioSourceType.Microphone` |
| Đầu ra | Event `KeywordHit` với `event.args[0]: string[]`; `KeywordMiss` không args |
| Cấu hình từ | `detector.targetKeywords = ['phát','phúc','phú', …]` (custom list; không thấy Keyword Type locale riêng trên builder APJS) |
| Desktop preview (đã đo) | `KeywordDetector OK`; trong 5s listen: **hits=0**, **miss≈151**, **vol=0** (không có tiếng nói thật trong clip preview) |
| VS graph | **chưa tích hợp** — xem SETUP.md § Visual Scripting |
| Kết luận | API **có**; độ đúng tiếng Việt trên thiết bị = **CHƯA KIỂM TRA** |
| Loại bằng chứng | đã đo (build + event loop); chưa đo (giọng Việt trên iOS/Android) |

### 3.3 TIMED + Volume

| Mục | Chi tiết |
|---|---|
| Timer | `floor(elapsed/5)`, `ceil(15-elapsed)` — fixture OK |
| Volume API | `VolumeDetector.getResult()` ∈ [0,1]; band giọng tham chiếu SOFT≈0.05 … |
| Desktop | Detector OK; `vol=0` trên preview clip → envelope không bắn trong test desktop |
| Kết luận gameplay TIMED | **ĐẠT** trên preview (vòng 15s / 3 lượt / result / replay) |
| Kết luận volume-envelope trên mic thật | **CHƯA KIỂM TRA** |
| Loại bằng chứng | đã đo (playtest); chưa đo (mic người) |

## 4. Kiểm thử đã chạy

### 4.1 Fixture / logic (không mic)

```text
node qa/check.mjs
→ PASS: asset sizes, timer boundaries and 24 text fixtures.

node qa/logic.test.mjs
→ PASS: logic tests for 24 CSV cases + timer + shuffle + diacritic edge.
```

Loại: **giả lập / fixture** (chuỗi văn bản), **không** phải native speech.

### 4.2 Preview desktop Effect House (đã đo)

| Thử | Quan sát |
|---|---|
| SpeechFeasibilityProbe boot | `keyword=KeywordDetector OK volume=VolumeDetector OK initial=NO STT API` |
| Listen 5s (không nói) | `TIMEOUT no hit hits=0 miss=151 vol=0` |
| Game TIMED full run | READY → PLAY letters shuffled (vd. MSA) → timer 15→0 → RESULT “ĐÃ HOÀN THÀNH 3 LƯỢT” → replay về READY |
| Game KEYWORD | Mode cycle hoạt động; PLAY `mode=KEYWORD`; matches=000 khi không có tiếng nói |

**Không** ghi đạt native từ chuỗi / mô phỏng / preview desktop cho INITIAL hoặc KEYWORD tiếng Việt.

### 4.3 Ca CSV 01–24 trên mic thật

**CHƯA KIỂM TRA** — `qa/results.csv` không chứa kết quả giả.

## 5. Kết luận theo chế độ

| Chế độ | Kết luận | Ghi chú |
|---|---|---|
| INITIAL | **KHÔNG ĐẠT** | Không có STT native |
| KEYWORD | **CHƯA KIỂM TRA** (API sẵn sàng) | Cần iOS/Android + giọng Bắc/Trung/Nam |
| TIMED | **ĐẠT** (luồng 15s trên preview) | Envelope theo volume: chưa đo mic thật |

Nếu chỉ TIMED đạt cho production: cần **P/S duyệt đổi luật** trước khi sản xuất (SPEC §5).

## 6. Tài sản & scene

- Đã nhập toàn bộ PNG trong `assets/` vào project.
- Scene: camera feed, mai ×2, mũ Head Tracker + brand_temp, Ready / Play / Result theo layout quy đổi 1080×1920 → EH center (~2/3).
- Scripts: `GameManager.ts`, `SpeechFeasibilityProbe.ts` (probe nên disabled).

## 7. Việc còn phải làm tay

1. Preview trên **điện thoại** — mic permission, Keyword ca 01–04 rồi đủ 24 ca; ghi `qa/results.csv`.
2. Tinh chỉnh mũ / brand trên mặt thật; mai góc phải nếu cần flip.
3. (Tuỳ chọn) Dựng graph Visual Scripting Keyword Detection — **thí nghiệm riêng, chưa tích hợp**.
4. Safe-zone UI trên máy dài/hẹp.
5. Thay logo tạm; không publish từ bản này.

## 8. Tài liệu tham chiếu đã dùng

- Effect House workspace `APJS/AudioComponent.d.ts`, `skills/audio/references/detection.md`
- [Keyword Detection](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/keyword-detection)
- [Audio From Microphone](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/audio-from-microphone)
- [Volume Detection](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/volume-detection)
