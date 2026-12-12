# P/S Game 1 | Sửa bản chạy trên điện thoại

## Yêu cầu cho Cursor CLI

Sửa trực tiếp bản Game 1 hiện có trong Effect House. Tạo bản sao hoặc nhánh trước khi sửa. Giữ asset và gameplay 15 giây, 3 lượt 5 giây. Tài liệu này thay các yêu cầu hiển thị debug, tên mode và kết quả trong SPEC.md cũ. Đọc feedback.mjs và test.mjs để tham khảo hành vi. Không nhập file .mjs vào Effect House. Chuyển logic tương thích sang APJS TypeScript theo API thực tế của phiên bản đang cài. Nếu thiếu project, nêu rõ file cần mở. Không dựng lại bằng web, không tự submit.

## Bằng chứng và thứ tự ưu tiên

- Đầu video hiện DIET DIET DIET và TIMED. Ở 8,8 giây thấy mode=TIMED state=PLAY, INITIAL=unsupported, KEYWORD=api, letters=TSM match=000, vol=0 base=0, hit=- t=5.0. Cuối video TIMED và dòng hoàn thành lặp lại. Đây là một ảnh trạng thái. Không suy ra mic hỏng, FPS thấp hay API nhận được tiếng Việt từ đó.
- Người chơi nói “Tết ơi Tết à”, “Sung túc an khang”, “May mắn”. Bản cấu hình mẫu trước thiếu “tết”. Kiểm tra cấu hình thật và dữ liệu được nạp trên máy. Thêm “tết” vào nhóm T, giữ “sung”, “may” và các từ hiện có. keywords.example.json là bản mẫu, không ghi đè danh sách khác của dự án.
- Thực hiện theo thứ tự dưới đây, báo các file, object và binding đã thay đổi. Không cần chờ duyệt giữa các bước.

## 1. Xác định engine đang thực sự chạy

Tìm chuỗi mode=, KEYWORD=api, TIMED, DIET, hit=, match=, vol= cùng nơi gán mode, adapter âm thanh, đối tượng Text, scene và prefab. Lần theo từ READY đến PLAY và nhánh chọn dự phòng. Phân biệt enum tồn tại, tạo được detector, kết nối stream, quyền mic, listener đã đăng ký, sự kiện có dữ liệu và nhận đúng tiếng Việt. Ghi lý do chuyển chế độ trong log phát triển. Không hiển thị log lên camera.

Tạo cấu hình thử riêng trong Inspector hoặc config build. Đặt thứ tự T/S/M cố định ở bản thử. Chế độ kiểm thử yêu cầu KEYWORD. Khi chưa sẵn sàng, hiển thị “Đang chuẩn bị mic…” trước khi đếm giờ. Nếu không hỗ trợ hoặc thiếu quyền, cho chọn “Thử lại” hoặc “Chơi theo giờ”. Không tự chuyển TIMED mà vẫn báo đang nghe. Với bản chỉ chơi theo giờ, thông báo một lần trước ván “Chơi theo giờ, không chấm giọng nói”. Giữ random cho bản thông thường.

Xác minh API qua type definitions bản cài. Nếu APJS chỉ có hằng Keyword mà không có đường lấy từ thực, tạo thí nghiệm độc lập trong Visual Scripting với Audio From Microphone → Keyword Detection → Detected Keyword(s). Nếu agent không tạo được graph, viết SETUP.md chỉ rõ thao tác tay, cổng và kiểu dữ liệu cần nối. Xác minh có nhập được từ tiếng Việt tùy chỉnh và nhận chuỗi trên điện thoại. Không giả định có cầu nối graph sang script. Nếu chỉ thử được graph độc lập, báo chưa tích hợp.

## 2. Phản hồi ngay khi nhận từ

- Nếu được hỗ trợ, theo dõi nhóm từ của cả bộ chữ đã chọn trong một detector duy nhất, với ánh xạ từ → nhóm chữ. Nhờ đó đọc “may” ở lượt S vẫn hiện được “may”. Nếu chỉ theo dõi được nhóm hiện tại, không suy diễn người chơi đã nói từ gì khi không có kết quả.
- Dùng một cụm UI tái sử dụng, ngay dưới chữ lớn, căn theo khung đề bài. Tránh vùng mặt, thanh tương tác TikTok và phần caption. Gợi ý khung 1080 × 1920, tâm x=500 y=1470, rộng tối đa 740, cao 112. Dời cả khối đề bài lên nếu thiếu chỗ. Viền vàng, nền xanh navy, chữ trắng rõ dấu. Dùng Text động. Không tạo ảnh mới cho từng từ.
- Khi detector thật sẵn sàng, hiện “Đang nghe…”. Khi có từ, cập nhật ngay frame UI kế tiếp. Ví dụ lượt T hiện “Nghe được ‘tết’” kèm “Khớp T”. Lượt S nếu nghe “may” hiện “Nghe được ‘may’” kèm “Thử lại với S”. Không đánh sai chỉ vì thiếu dữ liệu. Thiếu kết quả sau một lần nói thì dùng “Chưa bắt được từ, thử lại” nếu có tín hiệu kết thúc lời nói đáng tin cậy. Nếu chỉ có mức âm lượng, chỉ cho phép báo “Có âm thanh”.
- Hiện phản hồi khoảng 1,1 giây, thu phóng nhẹ 96–100% trong 90 ms. Ngắt ngay khi đổi lượt. Không đợi hết 5 giây mới báo. Nhận đúng thì cộng tối đa một lần và đánh dấu mốc bên trái ngay, vẫn giữ thời lượng lượt. Khi phản hồi hết hạn, giữ dấu khớp ở mốc thay vì quay lại “Đang nghe…” nếu đã chốt.
- Không dựng từ dựa trên chữ đề bài, âm lượng hay từ đầu danh sách. Nếu detector chỉ trả boolean, chỉ ghi “Đã khớp” khi xác minh được nhóm đích. Không đoán token. Keyword không xác nhận chữ đầu hoặc chép lại toàn bộ câu.
- Dùng mã phiên/lượt tại lúc bắt đầu thu để bỏ callback cũ. Không gắn ID mới cho dữ liệu cũ. Với stream liên tục, kiểm tra timestamp gốc hoặc ranh giới phiên do API cung cấp. Nếu không phân biệt được sự kiện trễ, đo và ghi hạn chế. Không tự khẳng định đã chặn hết. Chặn cùng từ lặp trong 650 ms, cho phép từ đúng khác đến ngay. Chơi lại xóa listener cũ, điểm, thời gian và popup.

## 3. Dọn giao diện

- Tắt hẳn object debug góc phải trên ở READY, PLAY, RESULT và REPLAY. Không tạo hoặc cập nhật chuỗi debug mỗi frame khi tắt. Debug mặc định false. Không cho bảng kỹ thuật lọt vào clip xuất. Giữ đồng hồ và ba mốc bên trái.
- Đổi tiêu đề tạm thành “DẺO MIỆNG ĂN TẾT”. Ẩn tên chế độ kỹ thuật. Xóa dòng hoàn thành màu trắng đè lên trán, vì bảng cuối có sẵn nội dung. Nếu có điểm thật, hiển thị riêng “Khớp từ khóa 2/3” theo dữ liệu. TIMED không cho điểm. Giữ nút chơi lại.
- Kiểm tra chấm xanh vàng theo mũi bằng cách bật/tắt từng layer mũ, logo và marker. Nếu do mũ, sửa phép đổi đơn vị, anchor và scale của parent. Neo vành mũ vào trán, rộng khoảng 1,75 lần mặt khi đủ chỗ. Không vẽ thêm mũ nếu đã tồn tại. Nếu chưa sửa được thì ẩn layer lỗi trong bản thử và ghi rõ. Kiểm tra cả quay đầu và mất mặt.

## 4. Đo trễ trước khi tối ưu

1. Thử cùng thiết bị ở ba cấu hình gồm TIMED chỉ UI, KEYWORD tắt hạt và KEYWORD đầy đủ. Giữ điều kiện quay và mic tương đương. Đo riêng thời gian frame và độ trễ nhận từ.
2. Ở bản dev ghi vào bộ nhớ giới hạn tPrompt, tSpeechEnd nếu đo được, tDetector và tUiCommit theo cùng đồng hồ. Tổng hợp khi hết ván. Không ghi âm hoặc gửi dữ liệu ra ngoài. Không log từng frame. Khi không có mốc kết thúc tiếng, ghi N/A hoặc đo bằng video đồng bộ. Không dùng thời điểm bắt đầu lượt để tính độ trễ giọng nói. tUiCommit là lúc cập nhật thuộc tính, cần kiểm tra frame thực sự hiển thị qua video.
3. Đo khoảng kết thúc từ → callback và callback → cập nhật UI riêng. Đề xuất UI cập nhật trong một frame, mục tiêu p95 dưới 100 ms từ callback đến popup hiển thị. Chỉ kết luận khi có dữ liệu. Với 30 fps mỗi frame khoảng 33 ms. Báo số mẫu, p50, p95 và thời gian frame lớn nhất.
4. Kiểm tra khởi tạo mic lặp, polling chậm, timeout, debounce trước khi nhận, build chuỗi debug và tìm object trong update. Dùng callback nếu có, giữ tham chiếu, cập nhật timer khi đổi giây, giới hạn pool 6 bao, chỉ chạy animation khi hiện. Đừng khởi động lại detector mỗi frame. So sánh trước và sau trên cùng máy.

## 5. Nghiệm thu

Chạy node test.mjs từ thư mục patch. Sau đó kiểm thử lại logic đã port trong project. Test Node chỉ kiểm tra sự kiện giả lập. Bản native cần video từ điện thoại.

| Ca | Kỳ vọng |
|---|---|
| T → “Tết ơi Tết à” | Nếu detector trả tết, hiện tết và chỉ cộng một lần |
| S → “Sung túc an khang” | Nếu trả nhiều từ có sung, ưu tiên sung cho S |
| M → “May mắn may mắn” | Một lần cộng, không nháy lặp |
| S → “may” rồi “sung” | Nếu nhận cả hai, báo thử lại rồi chấp nhận ngay |
| T → “Chúc cả nhà ăn Tết” | Có thể khớp keyword. Không ghi đúng chữ đầu |
| Im lặng, vỗ tay, từ ngoài danh sách | Không bịa chữ, không chấm theo âm lượng |
| Từ đến sát giây 5 hoặc 10 | Không cộng nhầm lượt sau. Ghi rõ nếu API không phân loại được |
| Mic bị từ chối | Báo rõ, cho thử lại hoặc chơi theo giờ |
| Chơi lại 10 lần | Không nhân listener, không sót popup, không còn bảng debug |

Bàn giao project đã sửa, REPORT.md và hướng dẫn chạy trên máy. Báo riêng tình trạng UI, nhận từ tiếng Việt, hiệu năng. Không có máy thì ghi chưa đo. Không dùng log KEYWORD=api làm bằng chứng nhận diện thành công.

Tài liệu tham khảo
- https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/keyword-detection
- https://effecthouse.tiktok.com/learn/guides/api-reference/audio/audiodetectiontype
