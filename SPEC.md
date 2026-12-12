# P/S Tết | Game 01 | Dẻo miệng ăn Tết

## Lệnh cho Cursor CLI

Đọc hết SPEC.md và kiểm tra manifest.json, config/game.json, qa/cases.csv, reference/preview.png. Hãy triển khai bản thử TikTok Effect House chạy trên camera trước, ưu tiên kiểm chứng giọng nói trước khi trau chuốt hình ảnh. Tạo project trong môi trường Effect House được kết nối, kiểm thử phần có thể chạy, bàn giao hướng dẫn cho phần cần thao tác tay. Không đăng, không nộp duyệt và không dùng dịch vụ gửi âm thanh ra ngoài. Báo riêng từng kết quả đã đo, giả lập và chưa kiểm tra.

## 1. Câu hỏi cần trả lời

Khi thấy P, người chơi có thể nói bất kỳ câu nào bắt đầu bằng P hay chỉ nói được các từ đặt trước? “Phát tài phát lộc” là ca cơ bản. “Phồn vinh cả năm” thử một từ mới. “Chúc nhà mình phát tài” phát hiện lỗi nhận nhầm từ ở giữa câu. Với “Phở bò ngon quá”, chỉ kiểm tra chữ đầu vẫn cho qua. Phiên bản này không phân loại ý nghĩa lời chúc.

**Làm bước 2 trước.** Nếu không có nhận diện tiếng Việt, vẫn dựng đủ bản 15 giây và trả kết quả chưa đạt cho luật chấm tự động. Không thay đổi ngầm tiêu chí.

## 2. Khởi tạo và thử micro

1. Trong Effect House tạo dự án trống, lưu riêng. Mở Effect House AI, chọn Cursor và CLI nếu phiên bản cài đặt có lựa chọn này. Cho agent truy cập thư mục PS_Game1 đã giải nén. Nếu cần, chép bộ kit vào thư mục làm việc mà agent đọc được, ngoài thư mục tài nguyên tự nhập của editor. Ghi phiên bản editor, hệ điều hành và khả năng kết nối vào REPORT.md.
2. Kiểm tra công cụ điều khiển editor, tài liệu APJS và type definitions trên máy trước khi viết. Dùng APJS TypeScript và API đúng phiên bản. Không tự tạo định dạng project nội bộ, không cài gói SDK phỏng đoán. Nếu CLI chạy độc lập thiếu quyền truy cập editor, tạo module logic thuần, test và SETUP.md chỉ cách gắn các thành phần trong editor. Ghi rõ thiếu kết nối. Không thay bản native bằng website.
3. Chạy `node qa/check.mjs` từ thư mục chứa SPEC.md. Đây là kiểm tra dữ liệu mẫu, không phải kiểm thử tiếng nói. Chỉ nhập PNG trong assets/ vào dự án. Nếu không đọc được JSON khi chạy, tạo hằng TypeScript từ config/game.json ở bước build.
4. Tạo cảnh thử độc lập với 1 chữ P, nút bắt đầu nghe 5 giây và các dòng chẩn đoán cho quyền mic, chữ mục tiêu, tín hiệu nhận được, thời điểm, kết quả. Thử trên điện thoại trước khi mở rộng. Xác minh editor và điện thoại đều nhận được âm thanh.
5. Kiểm tra riêng ba khả năng sau. Ghi rõ tên API hoặc node, kiểu đầu ra và giới hạn trên phiên bản đang dùng.
   - **INITIAL** chỉ bật khi nhận được văn bản tiếng Việt đủ thứ tự phát ngôn, có cách kết thúc câu hoặc kết quả ổn định cho từng lượt. Không dùng kết quả tạm thời để chốt. Chuẩn hóa Unicode NFC, bỏ khoảng trắng và dấu câu đầu, lấy chữ cái đầu của từ đầu, chuyển hoa và so với mục tiêu. Giữ dấu và phân biệt A, Ă, Â. Không bỏ từ đệm hoặc “Chúc”. Không giới hạn từ theo danh sách.
   - **KEYWORD** nếu chỉ có phát hiện từ khóa. Kiểm tra Keyword Type, khả năng chọn tiếng Việt và nhập từ tùy chỉnh. Thử “phát”, “phúc”, “phú” trước. Chỉ so khớp đúng từ của lượt hiện tại. Trả nhãn “Có từ khóa”, không ghi “Đúng chữ đầu”. Nếu chỉ có bộ từ dựng sẵn không phù hợp, đánh dấu không hỗ trợ.
   - **TIMED** luôn có thể dùng cho bản thử. Đổi chữ theo giờ. Nếu có mức âm lượng, dùng nó để tung bao lì xì. Nếu từ chối quyền mic, chạy không hiệu ứng âm thanh và báo “Chơi theo giờ”. Không cấp điểm từ âm lượng.
6. Effect House AI tạo APJS và không tự tạo đồ thị Visual Scripting. Nếu tính năng chỉ có qua node, giữ bản APJS riêng và lập một cảnh thử thủ công độc lập. Trong Visual Scripting nối Audio From Microphone → Keyword Detection, nhập nhóm từ đúng cú pháp của bản cài, hiển thị Detected Keyword(s) và đếm sự kiện Detected. Kiểm tra đầu ra Audio được xử lý theo yêu cầu editor, tránh phát lại micro ra loa. Không mặc định có cầu nối giữa node và APJS. Nếu chưa ghép được, bàn giao thí nghiệm riêng và ghi “chưa tích hợp”. Không tự nhận đã chạy thử.
7. Tách adapter mô phỏng khỏi adapter thật. Luôn hiện chữ SIM khi mô phỏng. Không lưu âm thanh hoặc hình ảnh người chơi. Không dùng Web Speech API, DOM, browser timer, API ngoài hoặc Node.js trong runtime Effect House.

## 3. Luồng chơi

- READY. Camera trước, mũ theo đầu, mai hai góc, tên game, nút bắt đầu. Cho chọn chế độ khả dụng trong màn thử. Mặc định TIMED tới khi xác minh chế độ khác. Khởi tạo mic trước khi bắt đầu đếm. Khóa chạm lặp.
- PLAY. Tổng 15 giây, ba lượt cố định [0,5), [5,10), [10,15). Lấy thời gian đã trôi từ đồng hồ đơn điệu của runtime. Dùng floor(elapsed/5) cho chỉ số lượt và ceil(15-elapsed) cho đồng hồ. Xử lý elapsed >= 15 trước khi truy cập mảng. Chế độ QA chạy P,S,T hoặc A,M,P. Khi chơi tự do, trộn Fisher–Yates trên bản sao các khóa trong config và lấy ba chữ khác nhau.
- Mỗi lượt hiện một chữ. Răng nhảy tới mốc mới trong 220 ms, ô vàng phóng 100–112–100% trong 250 ms. Đã qua lượt dùng ô xanh, chưa tới dùng dấu hỏi. Màu ô thể hiện tiến độ, không đại diện đúng sai. Giữ đủ 5 giây kể cả khi đã nhận từ.
- Mỗi lượt chỉ nhận một kết quả hợp lệ. Gắn sessionId và roundId từ lúc bắt đầu nghe. Xóa bộ đệm và hủy listener cũ khi đổi lượt. Không gán phản hồi trễ cho chữ mới. Nếu API không cho xác định lượt gốc, thử tạm ngưng và khởi tạo lại giữa các lượt, ghi lỗi nếu còn lẫn. Im lặng là không khớp, lỗi quyền mic là chưa kiểm tra.
- Khi có âm lượng, đo nền lúc READY và hiệu chỉnh ngưỡng trên máy. Mỗi lần vượt ngưỡng cho một bao bay lên trong 0,9 giây rồi mờ dần. Tái dùng tối đa 6 sprite, cách nhau ít nhất 250 ms. Không dùng âm lượng để suy ra nội dung.
- RESULT. Dừng nghe và đồng hồ, bật bảng kết quả, răng, lì xì, nút chơi lại. INITIAL hiện “Đúng chữ đầu n/3”, KEYWORD hiện “Có từ khóa n/3”, TIMED chỉ hiện hoàn thành 3 lượt. Không hiển thị lời khen 10 điểm mặc định. Chơi lại phải xóa toàn bộ điểm, mốc giờ và callback. Khi mất mặt, ẩn mũ, đồng hồ vẫn chạy. Khi ứng dụng bị đưa vào nền, hủy lượt chơi và về READY.
- Thêm chế độ QA riêng cho phép chọn từng chữ, nghe một lượt 5 giây rồi dừng, hiển thị kết quả để ghi vào CSV. Không cần chờ chữ ngẫu nhiên để chạy ca kiểm thử.

## 4. Dựng cảnh và tài nguyên

Đối chiếu reference/preview.png theo thứ tự READY, PLAY, RESULT. Hình người và nền xanh nhạt chỉ mô phỏng camera. Không nhập preview làm nền. Canvas quy chiếu 1080 × 1920, tọa độ tâm tính từ góc trên trái, đơn vị pixel. Quy đổi sang hệ tọa độ thực của editor, giữ tỉ lệ và kiểm tra vùng an toàn khi có UI TikTok. Ưu tiên dịch nút, đồng hồ và chữ khỏi vùng bị che trên màn hình dài hoặc hẹp.

| Lớp | PNG hoặc chữ động | Tâm và kích thước tham khảo |
|---|---|---|
| Camera | camera trước | Toàn màn hình |
| Trang trí | mai.png × 2 | (177,1647) rộng 354 và (935,175) rộng 290 lật ngang |
| Đầu | hat.png | Neo giữa vành dưới vào trán, rộng khoảng 1,75 lần bề ngang mặt, theo góc đầu. Giữ mắt thoáng. |
| Mũ | brand_temp.png | Con của mũ tại khoảng 49% ngang và 54% dọc ảnh mũ, rộng 13% mũ. Chữ tạm, thay bằng logo chính thức trước khi phát hành. |
| READY | tên game và start.png | Tên ở (540,1270), nút (540,1446) rộng 548 |
| PLAY | rail.png | (134,970) kích thước 24 × 512 |
| Mốc | pending.png, active.png, done.png | x=134, y=714/970/1226, rộng 144. Đè chữ màu xanh trên vàng, chữ trắng trên xanh. |
| Linh vật | tooth.png | x=279, theo y của mốc, rộng 142 |
| Thời gian | clock.png và chữ động | (173,208) rộng 214, chữ trắng 51 px, dạng 08s |
| Đề bài | prompt.png và chữ động | (500,1381) rộng 840, chữ mục tiêu 108 px tại (500,1500). Thêm viền sáng để đọc trên nền tối. |
| Phản hồi | envelope.png, spark.png | Hai rìa ngoài, tránh che mắt, miệng và chữ |
| RESULT | result.png | (506,1119) rộng 782. Nhãn chế độ và số lượt khớp ở hàng riêng phía trên bảng. |
| Chơi lại | replay.png | (540,1446) rộng 548 |

Dùng một font có dấu tiếng Việt. Nút có vùng chạm tương ứng. Các PNG đã có nền trong suốt, không kéo méo. manifest.json ghi kích thước thật. Các SVG trong reference là nguồn UI tùy chỉnh, không cần chạy ui.js để build. Không sử dụng hình KOL hay công bố logo tạm.

## 5. Kiểm thử và quyết định

Chạy qa/cases.csv ở chế độ một chữ. Cột first_letter_expected và keyword_expected là hai chuẩn riêng. 1 là khớp, 0 là không khớp. Ca 21 giữ im lặng, ca 22 dùng tiếng ồn không lời, ca 23 kiểm tra không đếm trùng. Ca 24 chỉ ra giới hạn chấm chữ cái. Ghi từng lần vào qa/results.csv. Không ghi kết quả giả vào dữ liệu máy thật.

- Thử nhanh 01–04 trên một máy. Nếu không phân biệt được 02 với 03, chưa được kết luận hỗ trợ câu tự do. Xác nhận lại trên máy thứ hai. Nếu không có đầu ra văn bản đúng yêu cầu thì dừng nhánh INITIAL, chuyển sang thử KEYWORD.
- Đề xuất thử đủ 24 ca với 3 người nói giọng Bắc, Trung, Nam trên iOS và Android, mỗi người thử cả hai máy. Tách kết quả theo chế độ và hệ điều hành. Thử lại 01–04 trong phòng có tạp âm. Ghi số mẫu thật, không tính lỗi quyền mic như một lần nghe đúng.
- Báo tỷ lệ nhận đúng = số ca dự kiến 1 và thực tế 1 / số ca dự kiến 1. Tỷ lệ nhận nhầm = số ca dự kiến 0 nhưng thực tế 1 / số ca dự kiến 0. Mẫu số bằng 0 ghi chưa đủ dữ liệu. Đo độ trễ từ khi nói xong tới lúc nhận kết quả nếu đo được.
- Ngưỡng đề xuất để tiếp tục thử nghiệm mỗi chế độ trên từng hệ điều hành là nhận đúng ít nhất 90%, nhận nhầm tối đa 5%, không đếm trùng hay chuyển điểm sang lượt sau. INITIAL còn phải qua tất cả các ca từ nằm giữa và nhận được từ mới. Đây là ngưỡng thử nội bộ, không phải tiêu chuẩn TikTok. KEYWORD đạt chỉ chứng minh khả năng tìm từ trong danh sách.
- Chạy thêm 10 ván liên tiếp, thử im lặng, che mặt, bật lại camera, từ chối mic, chạm liên tục, nói sát mốc 5/10 giây, chơi lại. Kiểm tra 15 giây, không trùng chữ, không dư điểm, không có chữ bị UI TikTok che.
- Kết luận riêng từng chế độ bằng ĐẠT / KHÔNG ĐẠT / CHƯA KIỂM TRA. Nếu chỉ đạt TIMED, cần P/S duyệt đổi luật trước khi sản xuất. Không báo đạt native từ kiểm thử chuỗi, mô phỏng, hoặc preview desktop.

## 6. Bàn giao sau khi build

Lưu toàn bộ thư mục dự án Effect House có thể chỉnh sửa, tài nguyên và script. Mở lại bản sao để kiểm tra liên kết. Kèm SETUP.md, REPORT.md, bảng kết quả thực tế và danh sách phần còn phải làm tay. Ghi rõ tài liệu nào dùng, phiên bản, thiết bị, số lần thử, lỗi và hướng khắc phục. Bản bàn giao để P/S tự nộp, xét duyệt và phát hành. Không yêu cầu tài khoản của brand để test logic.

## Tài liệu chính thức

- [Effect House AI và kết nối Cursor](https://effecthouse.tiktok.com/learn/guides/effect-house-ai/effect-house-ai-overview)
- [Keyword Detection](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/keyword-detection)
- [Audio From Microphone](https://effecthouse.tiktok.com/learn/guides/editor-panels/visual-scripting/nodes/audio/audio-from-microphone)
