# EduNova

EduNova là bộ trò chơi học tập bằng tiếng Việt cho trẻ 1–8 tuổi. Bé chơi bằng cách chạm, dùng chuột hoặc giơ một bàn tay trước camera. Ba mẹ chơi cùng con và nhận gợi ý để tiếp tục chơi với đồ vật thật trong nhà.

**Chơi thử:** <https://ntk148v.github.io/edunova/>

![Trang đầu EduNova: bé chọn nhóm tuổi rồi bấm Chơi ngay](docs/concepts/edunova-home.jpg)

## Ba nhóm tuổi

![Bản đồ trò chơi của ba nhóm 1–3, 3–5 và 6–8 tuổi](docs/concepts/edunova-overview.jpg)

| Nhóm | Bé chơi gì | Cách chơi | Hướng dẫn |
|---|---|---|---|
| **1–3 tuổi** | **Ú òa** và **Chạm bạn kêu** ở Nông trại, Đại dương, Nhà mình. Bé gặp bạn thú, nghe tiếng kêu và tên gọi. | Chạm trên máy tính bảng, luôn có ba mẹ ngồi cùng. Không có điểm. Phiên chơi 5 phút. | [Cách chơi](docs/huong-dan-choi.md#nhóm-13-tuổi-chơi-cùng-ba-mẹ) |
| **3–5 tuổi** | Năm trò: Bữa tiệc thỏ con, Bong bóng sắc màu, Ngôi nhà hình khối, Cây cầu sắc màu, Dàn nhạc tí hon. Bé chia, đếm, ghép hình, tìm quy luật và nhớ nhịp. | Chạm, chuột hoặc tay trước camera. Mỗi trò có 6 màn. | [Cách chơi](docs/huong-dan-choi.md#nhóm-35-tuổi-hộp-đồ-chơi) |
| **6–8 tuổi** | Bảy trò: Biệt đội Tơ, Cân bằng cà rốt, Ếch con tìm đường, Thám tử Nova, Kỹ sư nhí, Đảo chữ bí mật, Hạt mầm thức giấc. | Chạm, chuột hoặc tay trước camera. Mỗi trò có 6 màn. | [Cách chơi](docs/huong-dan-choi.md#nhóm-68-tuổi-bảy-trò) |

## EduNova bảo vệ bé như thế nào

- **Camera do người lớn bật.** Ứng dụng chỉ xin quyền video khi người lớn chọn **Bật camera**. Hình ảnh được xử lý ngay trên thiết bị, không gửi đi đâu.
- **Không thu dữ liệu cá nhân.** Ứng dụng không hỏi tên hay ngày sinh và không lưu nhóm tuổi. Kết quả chỉ nằm trong trình duyệt. Người lớn chọn **Phụ huynh → Xóa tiến trình** để xóa kết quả.
- **Luôn chơi được không cần camera.** Chuột và chạm luôn hoạt động.
- **Bé nhỏ có giới hạn riêng.** Nhóm 1–3 tuổi không dùng camera và không chấm điểm. Sau 5 phút, trò mời bé chơi xa màn hình.
- **Không quảng cáo, không theo dõi.** Ứng dụng không tải mã bên ngoài. Mô hình nhận diện, tranh và giọng đọc đều tải từ cùng trang.

## Bạn nên đọc tài liệu nào

| Bạn là | Bạn cần | Đọc |
|---|---|---|
| **Ba mẹ, gia đình** | Cách chơi từng trò, chơi bằng camera, mục Phụ huynh | [Hướng dẫn chơi](docs/huong-dan-choi.md) |
| **Giáo viên, người quan sát thử nghiệm** | Kiểm tra thiết bị, nghe giọng đọc, quan sát tại nhà, tổng hợp ẩn danh | [Kiểm tra thiết bị](docs/pilot/kiem-tra-thiet-bi.md) · [Phiếu quan sát](docs/pilot/quan-sat-bua-tiec-tho-con.md) · [Mẫu tổng hợp](docs/pilot/tong-hop.md) |
| **Người phát triển** | Chạy cục bộ, kiểm thử, cấu trúc mã | [Phát triển](docs/phat-trien.md) · [Bản đồ mã nguồn](docs/phat-trien.md#bản-đồ-mã-nguồn) |
| **Người phát hành, vận hành** | Kiểm tra trước khi triển khai và lịch sử các lần kiểm tra | [Kiểm tra và phát hành](docs/release.md) |
| **Người làm tranh, giọng đọc** | Nguồn tranh, thông số giọng Piper, quyền sử dụng | [Tài nguyên](docs/assets.md) |
| **Claude hoặc agent tiếp quản** | Quy tắc làm việc | [`CLAUDE.md`](CLAUDE.md) |

## Chạy thử nhanh

Cần Node 24 và npm.

```sh
npm ci
npm run dev
```

Mở địa chỉ localhost mà Vite in ra. Webcam cần localhost hoặc HTTPS. Phần kiểm thử, chơi qua mạng LAN và bản dựng tĩnh nằm trong [Phát triển](docs/phat-trien.md).

## Trạng thái

EduNova chạy công khai tại <https://ntk148v.github.io/edunova/>. Đây vẫn là bản thử nghiệm. Chưa ai thử trên webcam và máy tính bảng thật, nghe duyệt giọng tổng hợp hay quan sát trẻ tại nhà. Không lưu phiếu có dữ liệu của từng gia đình trong kho mã.

## Giấy phép

- Mã nguồn: [MIT](LICENSE).
- Tranh, giọng đọc, âm thanh và ảnh minh họa: [CC BY 4.0](LICENSE-ASSETS.md). Ghi nguồn khi dùng lại.
- Phông chữ và MediaPipe giữ giấy phép riêng, xem [LICENSE-ASSETS.md](LICENSE-ASSETS.md).
