# REPORT — PATCH_GAME1 (sửa bản điện thoại)

Không rebuild từ đầu. Sửa trực tiếp `PS_Game1_EH`. Không publish/submit.

## 1. Vì sao trước đó chạy TIMED

| Nguyên nhân | Chi tiết | Loại |
|---|---|---|
| A. Bản QR đầu | Build đầu mặc định `TIMED` — đúng với clip anh gửi (`mode=TIMED`, `KEYWORD=api` chỉ là nhãn debug, **không** phải bằng chứng đang chấm keyword) | đã đo (clip) |
| B. Crash `onInit` (sau patch v1) | `String.prototype.normalize` **không có** trên runtime APJS → `rebuildWordIndex()` ném lỗi → **không kịp** `KeywordDetector.build()` → `keywordReady=false` → fallback TIMED | đã đo (log desktop: `normalize is not a function`) |
| C. ModeLabel authored | Text scene còn ghi `TIMED` dù script đã đổi default | đã đo |

**Không** kết luận mic hỏng / FPS thấp / API không nhận tiếng Việt chỉ từ ảnh debug cũ.

## 2. Đã sửa (file / object)

| Thay đổi | Where |
|---|---|
| Port logic `feedback.mjs` (token phiên/lượt, map từ→chữ, debounce 650ms, popup 1,1s, không bịa token) | `Assets/Scripts/GameManager.ts` |
| `useTestConfig=true` → **KEYWORD** + chữ cố định **T/S/M** | Inspector + script |
| Thêm keyword **`tết`** nhóm T | `config/game.json` + GameManager |
| Một detector cho cả run; hiện `Đang nghe…` rồi `Nghe được "…"\\nKhớp T` / `Thử lại với S` | HeardPopup / ExpectHint |
| Tắt DebugText + SpeechProbeUI; bỏ chuỗi debug trên camera | scene + script |
| Ẩn tên mode kỹ thuật; READY: `Chạm để bắt đầu` | ModeLabel |
| RESULT KEYWORD: `Khớp từ khóa n/3`; TIMED: ẩn ResultLabel (art đã có copy) | ResultLabel |
| Mũ Head Tracker: scale ~24×13.9, trán `localPosition (0, 7.6, 3.2)` | Hat / BrandBadge |
| Safe `norm()` không phụ thuộc `String.normalize` | GameManager |
| Backup | `config/game.json.bak`, `session.gmBackup` |

## 3. Xác minh sau patch (desktop preview)

```
mode_reason=keyword_detector_built
boot mode=KEYWORD test=true keywordReady=true
arm_keywords count=10 enabled=true
PLAY session=1 mode=KEYWORD letters=T,S,M keywordOn=true
```

UI play: timer + rail T/?/?, chữ **T**, **Đang nghe…**, gợi ý `tài · tết · tiền · tấn`. **Không** còn bảng `mode=TIMED state=PLAY…` góc phải.

`node PS_Game1/patch_ref/test.mjs` → **PASS 14 feedback assertions** (synthetic only).

## 4. Keyword detection — tình trạng thật

| Hạng mục | Kết quả |
|---|---|
| API | `APJS.KeywordDetector` + `KeywordHit` — **có** trên 5.17.0 |
| Build + enable trên preview | **OK** (log trên) |
| Nhận đúng tiếng Việt trên điện thoại | **CHƯA ĐO lại** sau patch — cần Preview in TikTok mới |
| Không bịa kết quả | Có — chỉ hiện từ khi `event.args[0]` khớp index từ cấu hình |

## 5. Giới hạn kỹ thuật còn lại

1. **Không có STT / chữ cái đầu (INITIAL)** — chỉ keyword list.  
2. **VS Keyword Detection graph** — chưa tích hợp APJS (xem SETUP.md).  
3. **Độ trễ engine keyword** — phụ thuộc native; script đã bỏ rebuild mỗi lượt / debug mỗi frame; p50/p95 callback→UI **chưa đo trên máy thật**.  
4. **Hat** — đã scale theo head ~18u; cần tinh chỉnh thêm trên mặt thật (quay đầu / mất mặt).  
5. **ExpectHint** (danh sách từ) hiện khi test config — hữu ích QA; tắt bằng cách clear hint object nếu brand không muốn.

## 6. Việc tay / bước tiếp

1. Effect House → **Preview in TikTok** (QR mới).  
2. Ca nghiệm thu PATCH §5: “Tết ơi Tết à”, “Sung túc…”, “May mắn…”, im lặng, chơi lại 10 lần.  
3. Ghi `qa/results.csv` từ máy thật — không điền giả.  
4. (Tuỳ chọn) Visual Scripting Keyword Detection độc lập — SETUP.md.  
5. Inspector: `useTestConfig` = false khi ship bản random 3 chữ.

## 7. Project path

`/Users/elyx/Downloads/Redder/PS_Game1_EH`  
Kit + patch ref: `/Users/elyx/Downloads/Redder/PS_Game1/`
