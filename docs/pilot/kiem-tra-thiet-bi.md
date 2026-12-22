# Trước buổi chơi thử

Người lớn chạy thử **Bữa tiệc thỏ con** trên thiết bị dự kiến sử dụng. Đánh dấu trên bản giấy. Không ghi hình, thu tiếng hay lưu tọa độ bàn tay. Để trống mục chưa thử.

| Thiết bị | Trình duyệt | Cách điều khiển cần thử |
|---|---|---|
| Laptop, sau đó nối màn hình lớn nếu có | Chrome và Edge | Chuột, một bàn tay |
| iPad | Safari | Chạm, cả hai hướng màn hình |
| Tablet Android | Chrome | Chạm, cả hai hướng màn hình |

## Chuột và cảm ứng

- [ ] Chọn **Chơi ngay**. Không có yêu cầu quyền camera. Thử kéo một củ vào đĩa, đưa về giỏ, rồi chạm củ và chạm đĩa để đặt lại.
- [ ] Chọn Nova, xem mẫu khi tắt tiếng. Rung chuông khi còn thiếu, chỉnh lại rồi rung lần nữa. Trò chơi chờ người chơi chọn lượt kế tiếp.
- [ ] Thử cả hai bố cục trong **Phụ huynh**. Xoay màn hình khi đang kéo. Kiểm tra củ đã đặt vẫn ở đúng đĩa và các nút đều bấm được.

## Webcam trên laptop

Dùng localhost hoặc HTTPS. Đặt máy ở vị trí dự kiến chơi, kiểm tra cả khi ngồi gần và ngồi xa.

- [ ] Từ chối quyền camera một lần. Kiểm tra vẫn chơi được bằng chuột. Cho phép lại từ cài đặt trình duyệt khi thử tiếp.
- [ ] Chọn **Chơi bằng camera**, rồi **Bật camera**. Giữ một tay giữa màn hình đến khi vòng tròn đầy. Chọn Bông, lấy cà rốt, đặt xuống đĩa, rung chuông rồi chọn **Chơi tiếp**.
- [ ] Đưa tay ra ngoài khi đang cầm củ rồi thử lại với hai tay cùng xuất hiện. Cả hai lần phải tạm dừng, không tự đặt củ. Thử **Tạm dừng** để đổi người chơi.
- [ ] Tắt camera giữa lượt. Đặt tiếp bằng chuột. Thử thoát sau khi mất tay và kiểm tra kết quả trước đó trong **Phụ huynh** vẫn giữ nguyên.
- [ ] Kiểm tra riêng khi tắt camera, thoát và chuyển tab. Đèn camera phải tắt nếu chỉ EduNova đang dùng webcam. Quay lại tab không tự bật lại.
- [ ] Kiểm tra yêu cầu mạng từ lúc mở trang. Chỉ tải model sau khi đồng ý. Dừng buổi thử nếu có kết nối ngoài dự kiến.
- [ ] Mở trang với đuôi `?kiem-tra-camera` (ví dụ `http://localhost:5173/?kiem-tra-camera`), rồi bật camera như bình thường. Bảng Đo kỹ thuật camera hiện ở góc trên bên trái. Bảng không nhận thao tác và chỉ giữ số liệu trong bộ nhớ của trang.
- [ ] Chơi một lượt đủ dài. Ghi trên giấy trung vị và p95 của Khoảng cách khung, Nhận diện tay và Trễ xử lý. Thời gian Giữ tay chủ động (650 ms) được tính riêng, không cộng vào trễ xử lý.
- [ ] Thiết kế chưa đặt ngưỡng độ trễ. Nếu vòng tròn giữ tay bị giật hoặc phản hồi chậm rõ rệt, điều tra trước khi thử với trẻ. Nếu bảng báo không có lúc ghi khung hình, trễ thật cao hơn số hiển thị.

## Lời hướng dẫn

Nghe từng tệp trên loa dự kiến dùng. Kiểm tra phát âm, tốc độ, độ rõ và âm lượng. Mời giáo viên góp ý về câu chữ trước khi thu chính thức. Trong trò chơi, bấm **Nghe lại** giữa câu và thử tắt tiếng.

| Đã nghe | Tệp | Lời dự kiến |
|---|---|---|
| ☐ | [common.intro](../../public/audio/vi/common/intro.wav) | Mình là Nova. Con chọn bạn Bông để cùng chơi nhé! |
| ☐ | [common.hand](../../public/audio/vi/common/hand.wav) | Con đưa một tay lên, rồi giữ yên một chút nhé! |
| ☐ | [common.pause](../../public/audio/vi/common/pause.wav) | Con đưa một tay vào giữa màn hình nhé! |
| ☐ | [picnic.demo](../../public/audio/vi/picnic/demo.wav) | Con mang cà rốt đến đĩa của Bông nhé. |
| ☐ | [picnic.bell](../../public/audio/vi/picnic/bell.wav) | Con rung chuông để mời các bạn ăn nhé! |
| ☐ | [picnic.pair](../../public/audio/vi/picnic/pair.wav) | Mỗi bạn một củ nhé! |
| ☐ | [picnic.spare](../../public/audio/vi/picnic/spare.wav) | Mỗi bạn một củ. Con rung chuông khi chia xong nhé! |
| ☐ | [picnic.share](../../public/audio/vi/picnic/share.wav) | Chia hết bốn củ để hai bạn có phần bằng nhau nhé. |
| ☐ | [picnic.retry](../../public/audio/vi/picnic/retry.wav) | Con thử nhìn lại các đĩa nhé! |
| ☐ | [picnic.success](../../public/audio/vi/picnic/success.wav) | Cảm ơn con! Mời các bạn cùng ăn nào! |
| ☐ | [picnic.hint](../../public/audio/vi/picnic/hint.wav) | Con cùng xem Nova làm nhé! |

Sau khi kiểm tra, xóa kết quả chơi thử của người lớn trên trình duyệt dành cho buổi thử. Dùng [phiếu quan sát tại nhà](quan-sat-bua-tiec-tho-con.md) cho từng buổi.
