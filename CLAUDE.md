# EduNova

Trao đổi với người dùng bằng tiếng Việt. Khi tiếp quản, đọc phần **Đọc trước khi tiếp tục** trong `docs/superpowers/handoff.md` rồi đọc mốc mới nhất ở cuối tệp. Tệp này chỉ nằm trên máy, không theo dõi bằng Git. Đọc **Bản đồ mã nguồn** trong [docs/phat-trien.md](docs/phat-trien.md#bản-đồ-mã-nguồn). Các mục lịch sử ghi lại quyết định ở thời điểm đó. Ưu tiên yêu cầu mới nhất của người dùng và kiểm tra lại trạng thái thực tế.

- Kiểm tra Git, cả tệp chưa theo dõi, và bản đang chạy trước khi sửa. Giữ thay đổi của người dùng. Làm việc trên `main` cục bộ, chưa push.
- Giữ nguyên 5173, 4178, HTTPS, Tailscale Serve và `dist/` ở gốc. Dựng và kiểm thử trong bản sao tạm theo [quy trình kiểm tra](docs/release.md). Bản công khai ở GitHub Pages chỉ xuất bản qua workflow `pages.yml` khi chủ sản phẩm yêu cầu.
- Claude đang nhận việc có thể tự triển khai. Với quyết định lớn, phản biện thiết kế trước. Dùng một phiên Claude khác để review độc lập. Giao Pi Viettel việc nhỏ. Nếu sửa giao diện, dùng Hallmark và xem ảnh desktop, tablet, điện thoại.
- Camera do người chơi chủ động bật. Bảo vệ dữ liệu trẻ em. Giữ chuột và cảm ứng hoạt động khi tắt camera.
- Sau mỗi giai đoạn, cập nhật `docs/superpowers/handoff.md` với thay đổi, kiểm thử, điểm chưa xác minh và bản thực sự đang chạy. Chỉ ghi đã triển khai khi đã kiểm tra trên URL đích.
