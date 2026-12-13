# VOICE_TEST_GUIDE · Test trên TikTok bằng điện thoại

## Tạo Preview mới

1. Mở Effect House → project `PS_Game1_EH`.
2. Inspector `GameManagerHost` → `GameManager`:
   - `useTestConfig` = **true** (cố định T/S/M).
   - `voiceTestMode` = **false** cho ván 15s; **true** để nghe liên tục không timer.
   - `keywordArmMode` = `ALL_RUN` (baseline) hoặc `ACTIVE_ROUND`.
   - `showDebugOverlay` = true chỉ khi cần xem 5 hit QA trên máy.
3. **Preview** → **Refresh** → quét QR bằng TikTok (cùng tài khoản EH).
4. Cấp quyền micro khi TikTok hỏi. Không publish/submit.

## Bật QA trên máy

- Desktop: log `[Game] ui_commit …` / `arm_keywords` / `PREPARE` / `PLAY`.
- Phone + `showDebugOverlay` hoặc `voiceTestMode`: overlay liệt kê hit gần nhất + `miss=` tổng.
- So sánh cùng bộ câu với `ALL_RUN` rồi `ACTIVE_ROUND` (đổi Inspector → Preview mới).

## 3 bước ưu tiên trên điện thoại

1. **Ván chuẩn ALL_RUN** — Nói lần lượt: *Tết ơi Tết à* → *Sung sướng đủ đầy* → *Mạnh mẽ may mắn*. Kỳ vọng popup đúng chữ, điểm ≤3, không cộng trùng, lì xì chỉ khi khớp.
2. **Biên & nhầm chữ** — Sang lượt S, cố nói *may* trước: phải thấy “Nghe được ‘may’ · Thử lại với S”, chưa +1; nói *sung* sau đó mới cộng.
3. **Replay + quay** — Hết ván → chạm chơi lại một lần; bắt đầu Record giữa ván: điểm/lượt không bị xóa giữa chừng.

## Bộ câu & tiêu chí

Xem `QA_TEST_MATRIX.csv`. Phân biệt:

| Khái niệm | Ý nghĩa |
|---|---|
| Nhận keyword | Engine trả token nằm trong list đã arm |
| Luật chữ đầu tự do | **Không** có trong build — không suy từ transcript giả |
| Chỉ volume | **Không** dùng để ghi điểm |

Mục tiêu thử (≥, không cam kết): ≥90% câu có keyword hợp lệ được nhận; 0 cộng trùng; 0 điểm khi im lặng; ≥30 FPS; phản hồi cảm nhận &lt;500 ms sau từ khóa.

## Chạy regression local

```bash
node docs/V3/runtime_logic.test.mjs
```
