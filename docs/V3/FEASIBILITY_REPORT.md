# FEASIBILITY_REPORT · Nhận từ khóa tiếng Việt (Effect House 5.17)

## Kết luận ngắn

**Có đường native KeywordDetector** (mic → `targetKeywords` → `KeywordHit`/`KeywordMiss`). **Không có STT/transcript đầy đủ**, không có timestamp phát âm, không có confidence/speaker ID. Game phải thiết kế quanh **danh sách từ cố định**, không phải “hiểu câu”.

## Phân tầng khả năng

| Tầng | Trạng thái | Ghi chú |
|---|---|---|
| Keyword list (T/S/M/P/A) | API hỗ trợ | Baseline T/S/M như SPEC V3 |
| Chấm điểm theo chữ đầu câu tự do | **Không khả thi** bằng API hiện tại | Không được giả transcript |
| Chỉ đo volume | Được nhưng **không** dùng để ghi điểm | Dễ thưởng nhiễu |
| Độ trễ &lt;500 ms | Chưa đo trên device | N/A timestamp audio |
| ≥90% nhận đúng trên câu có keyword | Chưa chứng minh trên TikTok | Cần QA phone |

## Quan sát clip (giả thuyết)

Hai ván trong V3: nhiều câu “đúng nghĩa” không ghi điểm; S nghe `may` rồi `sung`; M nhận `may` → 2/3. Có thể do ngưỡng engine, cách đọc, hoặc hit lệch lượt — **chưa quy lỗi**. Unit test chỉ chứng minh đường xử lý `['may']@5200` không cộng điểm S và không bịa từ.

## Rủi ro brand

- “Chúc bạn tài lộc đầy nhà” có thể match **T** nếu engine trả `tài`, dù câu bắt đầu bằng C.
- “Thành công rực rỡ” bắt đầu bằng T nhưng **không** match vì ngoài list.
- Locale TikTok `en` từng dịch title thành “DIET…” — đã ép Translations về tiếng Việt; vẫn cần xác nhận trên máy thật.

## Khuyến nghị

1. Giữ `ALL_RUN` đến khi có số đo phone; thử `ACTIVE_ROUND` nếu nhiều nhầm chữ nhóm khác.
2. Không hứa “hiểu cả câu chúc”.
3. Preview mới sau mỗi đổi Inspector; test 3 bước trong `VOICE_TEST_GUIDE.md` trước khi bàn giao brand.
