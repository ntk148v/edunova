# Kiểm tra bản web EduNova

Bản ba trò là bản thử kỹ thuật. Đường dẫn mặc định giữ nguyên buổi chơi thử một trò. Thêm `?toybox` để mở lối vào hai trò mới. Thêm `?toybox&kiem-tra-camera` để người lớn đo thời gian xử lý. Hai bản dùng chung tiến trình trên cùng trình duyệt và cùng origin. Dùng hồ sơ trình duyệt riêng cho buổi quan sát nếu đã chơi thử trước đó.

## Kiểm tra trước khi triển khai

Máy kiểm tra dùng Node 24. Các kiểm thử chỉ dùng video mô phỏng. Không bật thu hình, chụp tự động hoặc trace trong buổi thử với người thật.

```sh
set -e
npm ci
npx playwright install chromium
npm test
npm run test:e2e
for base in /edunova/ /; do
  npm run build -- --base="$base"
  PREVIEW_BASE="$base" npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts
done
```

Kiểm thử mặc định bỏ qua các ca chỉ chạy trên bản dựng tĩnh. Bản tĩnh bỏ qua các ca cần thay bộ nhận diện của máy chủ phát triển. Cảm ứng được mô phỏng trong Chromium. Trên bản dựng gốc, có thể chạy phép thử sau để xác nhận bộ kiểm tra phát hiện lỗi tải WASM.

```sh
BLOCK_WASM=1 PREVIEW_BASE=/ npx playwright test e2e/release.spec.ts --project=chromium
```

Lệnh này phải thất bại ở bước chờ nút **Tắt camera**. Chạy lại không có `BLOCK_WASM` để xác nhận tải model bình thường. Bộ kiểm tra quan sát các yêu cầu mạng của trang, kho lưu trữ trên trình duyệt và việc dừng video sau khi thoát hoặc chuyển tab.

## Đưa bản đã duyệt lên web

- **GitHub Pages** dùng [workflow thủ công](../.github/workflows/pages.yml) cho trang dự án dưới tên repo. Chọn GitHub Actions trong phần Pages, xem [hướng dẫn của GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Chạy EduNova Pages với `publish` tắt để chỉ kiểm tra. Khi đã có phê duyệt phát hành, chọn đúng ref đã kiểm tra và bật `publish`. Gói tải lên là bản cuối trong vòng lặp với base theo tên repo.
- **Vercel** dùng Node 24, lệnh `npm run build -- --base=/` và thư mục đầu ra `dist`. Kiểm tra URL preview trước khi đưa lên production. Không bật phân tích hành vi hay tải thêm script bên thứ ba.
- **Khôi phục** bằng cách chọn lại ref đã kiểm tra gần nhất trong workflow Pages hoặc bản triển khai đã kiểm tra trước đó trên Vercel. Kiểm tra lại đường dẫn mặc định và `?toybox` sau khi đổi bản.

## Bằng chứng và việc còn lại

| Môi trường | Phạm vi | Trạng thái |
|---|---|---|
| Máy cục bộ, cả hai base | Chromium, chuột và chạm mô phỏng, MediaPipe thật với video từ canvas | Đã chạy tự động |
| GitHub Pages và Vercel | HTTPS, đường dẫn tài nguyên, tải lại, kiểm tra mạng | Chưa triển khai |
| Chrome và Edge trên laptop, màn hình ngoài | Webcam thật, độ trễ, nhận tay, dừng khi đổi tab | Chưa đo |
| Safari iPad và Chrome Android | Xoay màn hình, kéo thả, âm thanh, nút lớn | Chưa thử |
| Nội dung | Duyệt giọng Việt, kiểm tra [quyền tài nguyên](assets.md), quan sát gia đình | Chưa hoàn tất |

Trước khi phát hành, hoàn thành [phiếu thiết bị](pilot/kiem-tra-thiet-bi.md) và [quyết định sản phẩm](pilot/tong-hop.md). Với mỗi lượt xác minh kỹ thuật, ghi phiên bản commit, URL, trình duyệt, phương thức nhập, trạng thái camera sau thoát, lỗi, bản sửa và kết quả thử lại. Không ghi dữ liệu nhận diện trẻ.
