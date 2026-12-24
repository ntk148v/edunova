# Phát triển EduNova

Tài liệu này dành cho người phát triển. Đọc thêm [bản đồ mã nguồn](handoff.md#bản-đồ-mã-nguồn) và [quy trình kiểm tra trước khi triển khai](release.md#kiểm-tra-trước-khi-triển-khai). Phiên Claude hoặc agent tiếp quản đọc [`CLAUDE.md`](../CLAUDE.md) và [`handoff.md`](handoff.md) trước.

Công nghệ: React 19, TypeScript, Vite, Phaser 3, MediaPipe (nhận diện tay trên thiết bị), Vitest và Playwright. Giọng đọc tiếng Việt tổng hợp ngoại tuyến bằng Piper, xem [tài nguyên](assets.md).

## Chạy cục bộ

Dùng Node 24 và npm. Từ thư mục dự án chạy các lệnh sau rồi mở địa chỉ localhost mà Vite in ra. Trình duyệt cần localhost hoặc HTTPS để dùng webcam.

```sh
npm ci
npm run dev
```

### Chơi từ thiết bị khác

Chạy `npm run play:lan` để dựng bản nén và phục vụ trên mọi địa chỉ IPv4 ở cổng 5173. Nếu đang dùng `npm run dev` trên cổng này, dừng máy chủ đó trước. Mở địa chỉ Network mà Vite in ra. Dùng mạng tin cậy. Trên máy khác, có thể chơi bằng chuột và chạm qua HTTP. Webcam cần HTTPS hoặc localhost.

Khi tải lần đầu, tên trò và vòng chờ xuất hiện trong khung. Nếu không tải được trong 45 giây, chọn **Tải lại trang** rồi mở lại trò. Máy chủ kiểm thử phát triển dùng cổng riêng 5174.

## Kiểm tra

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright dùng Chromium với chuột và cảm ứng mô phỏng. Các ca điều khiển bằng tay chủ động cấp vị trí bàn tay giả cho bộ nhận diện. Các ca kiểm tra bản dựng tĩnh bên dưới bao gồm tải chậm, khôi phục khi lỗi, cả năm trò chơi và quyền riêng tư. Các ca dùng MediaPipe thật lấy video từ canvas.

```sh
npm run build -- --base=/
PREVIEW_BASE=/ npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts e2e/bridge.spec.ts e2e/music.spec.ts e2e/journey.spec.ts e2e/levels.spec.ts e2e/bubble-levels.spec.ts e2e/house-levels.spec.ts e2e/picnic.spec.ts e2e/silk.spec.ts e2e/adventures.spec.ts e2e/trio.spec.ts e2e/tiny.spec.ts

npm run build -- --base=/edunova/
PREVIEW_BASE=/edunova/ npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts e2e/bridge.spec.ts e2e/music.spec.ts e2e/journey.spec.ts e2e/levels.spec.ts e2e/bubble-levels.spec.ts e2e/house-levels.spec.ts e2e/picnic.spec.ts e2e/silk.spec.ts e2e/adventures.spec.ts e2e/trio.spec.ts e2e/tiny.spec.ts
```

Thư mục đầu ra là `dist/`. Dùng bản gốc cho Vercel và bản `/edunova/` khi GitHub Pages phục vụ dưới tên repo đó. Không mở trực tiếp index.html bằng file://. Kiểm tra hai đường dẫn cục bộ chưa xác nhận một lần phát hành công khai.
