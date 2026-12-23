# EduNova

**Bữa tiệc thỏ con** là trò chơi thử nghiệm tiếng Việt cho trẻ 3–5 tuổi và gia đình. Bé chia cà rốt cho từng bạn, đổi ý nếu cần và rung chuông mời ăn. Nova có thể làm mẫu. Phụ huynh có thể xem kết quả gần nhất và thử lại với đồ vật thật.

![Màn hình mở đầu với Bông, Nova và hai cách vào chơi](docs/concepts/edunova-welcome.png)

## Bản thử ba trò

![Lọ bong bóng và ngôi nhà gỗ trong hộp đồ chơi](docs/concepts/edunova-toybox.png)

Chạy `npm run dev -- --open "/?toybox"` để mở thẳng bản thử. Hoặc thêm `?toybox` vào địa chỉ trang, ví dụ [mở bản thử khi chạy Vite](http://localhost:5173/?toybox). Chọn **Hộp đồ chơi**, sau đó chọn một trong hai món. Cả hai trò mở ở chế độ chơi tự do. Chọn **Thử thách** để nhận nhiệm vụ.

| Trò | Cách chơi | Hoạt động ngoài màn hình |
|---|---|---|
| Bong bóng sắc màu | Làm vỡ hai quả rồi rung chuông. Nếu làm vỡ quá hai, rung chuông để thử lại. | Vỗ tay hai lần rồi đổi lượt |
| Ngôi nhà hình khối | Xếp các khối tùy ý. Trong thử thách, chọn khối tròn cho ô cửa, kể cả khi khối vuông có cùng màu. | Tìm một vật tròn trong phòng |

Trò mới chỉ lưu thử thách hoàn thành mà không bị gián đoạn. Không chấm chơi tự do. Dùng **Thoát** để quay về với Bông và xem gợi ý cho gia đình. Đường dẫn mặc định giữ riêng giao diện một trò cho buổi quan sát T9. Hai đường dẫn dùng chung cài đặt và tiến trình trên cùng trình duyệt.

## Chơi tại nhà

1. Chọn **Chơi ngay** để dùng chuột hoặc cảm ứng. Bé có thể kéo một củ cà rốt vào đĩa, hoặc chọn củ rồi chọn đĩa. Đưa củ về giỏ nếu muốn làm lại.
2. Trên laptop, người lớn chọn **Chơi bằng camera**, đọc giải thích rồi chọn **Bật camera**. Xòe một tay, đưa con trỏ vào giữa màn hình và giữ đến khi vòng tròn đầy. Làm tương tự trên bạn Bông.
3. Ở chế độ **Nắm tay để cầm**, xòe tay và đưa con trỏ lên củ cà rốt. Khi củ sáng lên, nắm tay để cầm, giữ nắm khi di chuyển tới đĩa rồi xòe tay để thả. Khối gỗ cũng cầm như vậy. Nếu chọn **Giữ yên để cầm** khi bật camera, giữ 650 ms ở mỗi vị trí để cầm và thả.
4. Giữ con trỏ trên Nova để xem gợi ý. Chọn chuông khi đã sẵn sàng. Sau mỗi lượt, bé tự chọn chơi tiếp, chơi lại hoặc thoát.
5. Trong **Phụ huynh**, bật bố cục gia đình khi ngồi xa, chỉnh âm lượng hoặc xóa tiến trình. Trẻ dùng chung trình duyệt sẽ thấy chung kết quả. Kết quả là quan sát trong trò chơi, chưa đủ để đánh giá năng lực của trẻ.

Nếu con trỏ mờ đi thoáng chốc, giữ tay gần vị trí vừa chơi. Nếu chưa cầm được, xòe tay trên củ cho đến khi củ sáng lên rồi nắm lại. Khi đang mang đồ vật, tiếp tục nắm tay. Nếu vòng tròn giữa màn hình xuất hiện lại, đưa một tay vào đó và giữ yên để tiếp tục.

Ứng dụng chỉ xin quyền video khi người lớn bật camera. Model và âm thanh nằm cùng trang. Khung hình và tọa độ tay được xử lý trong bộ nhớ trên thiết bị. Khi ra khỏi phiên, đổi sang chuột hoặc chạm, hay chuyển tab, ứng dụng dừng camera. Có thể chơi khi trình duyệt chặn quyền video hoặc lưu trữ.

## Chạy cục bộ

Dùng Node 24 và npm. Từ thư mục dự án chạy các lệnh sau rồi mở địa chỉ localhost mà Vite in ra. Trình duyệt cần localhost hoặc HTTPS để dùng webcam.

```sh
npm ci
npm run dev
```

### Chơi từ thiết bị khác

Chạy `npm run play:lan` để dựng bản nén và phục vụ trên mọi địa chỉ IPv4 ở cổng 5173. Nếu đang dùng `npm run dev` trên cổng này, dừng máy chủ đó trước. Mở địa chỉ Network mà Vite in ra và thêm `?toybox`. Dùng mạng tin cậy. Trên máy khác, có thể chơi bằng chuột và chạm qua HTTP. Webcam cần HTTPS hoặc localhost.

Khi tải lần đầu, tên trò và vòng chờ xuất hiện trong khung. Nếu không tải được trong 45 giây, chọn **Tải lại trang** rồi mở lại trò. Máy chủ kiểm thử phát triển dùng cổng riêng 5174.

## Kiểm tra

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright dùng Chromium với chuột và cảm ứng mô phỏng. Các ca điều khiển bằng tay chủ động cấp vị trí bàn tay giả cho bộ nhận diện. Các ca kiểm tra bản dựng tĩnh bên dưới bao gồm tải chậm, khôi phục khi lỗi, cả ba trò chơi và quyền riêng tư. Các ca dùng MediaPipe thật lấy video từ canvas.

```sh
npm run build -- --base=/
PREVIEW_BASE=/ npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts

npm run build -- --base=/edunova/
PREVIEW_BASE=/edunova/ npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts
```

Thư mục đầu ra là `dist/`. Dùng bản gốc cho Vercel và bản `/edunova/` khi GitHub Pages phục vụ dưới tên repo đó. Không mở trực tiếp index.html bằng file://. Kiểm tra hai đường dẫn cục bộ chưa xác nhận một lần phát hành công khai.

## Trước khi mở rộng

Hai trò Toybox được triển khai thử trước khi có kết quả T9. Cần thử với webcam và tablet thật, nghe duyệt giọng tổng hợp, rồi quan sát tại nhà trước khi quyết định đưa chúng vào bản mặc định. Không lưu phiếu có dữ liệu của từng gia đình trong kho mã.

- [Kiểm tra thiết bị và nghe các câu hướng dẫn](docs/pilot/kiem-tra-thiet-bi.md)
- [Phiếu quan sát tại nhà](docs/pilot/quan-sat-bua-tiec-tho-con.md)
- [Mẫu tổng hợp ẩn danh](docs/pilot/tong-hop.md)
- [Kiểm tra và phát hành web tĩnh](docs/release.md)
- [Nguồn tranh, âm thanh, model và phông chữ](docs/assets.md)
- [Thiết kế sản phẩm](docs/superpowers/specs/2026-12-22-edunova-mvp-design.md)
- [Kế hoạch phát triển](docs/superpowers/plans/2026-12-22-edunova-mvp.md)
