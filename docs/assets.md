# Tài nguyên EduNova

## Camera

Các tệp trong `public/vision/` được phân phối nguyên bản cùng ứng dụng. Sau khi người lớn chọn camera và trình duyệt cấp quyền video, EduNova nạp [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) qua đường dẫn của bản dựng. Chương trình chỉ chuyển tâm lòng bàn tay cho bộ điều khiển. Hai tay trong khung hình là tín hiệu để tạm dừng.

| Thành phần | Nguồn và phiên bản | Quyền sử dụng |
|---|---|---|
| `hand_landmarker.task` | [Google MediaPipe Hand Landmarker Full, float16, v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) | Apache-2.0 theo [thẻ mô hình](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full#license-and-citation). [Bản đối chiếu](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full/blob/main/hand_landmarker.task) có cùng SHA-256. |
| Mã JavaScript và các cặp tệp JS/WASM | [@mediapipe/tasks-vision 0.10.35](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.35), sao chép từ thư mục `wasm/` của gói | Apache-2.0 theo `package.json` của gói. |

Giữ [bản giấy phép Apache 2.0](../public/vision/wasm/LICENSE.txt) khi phân phối. Trình nạp chọn cặp `vision_wasm_internal` hoặc `vision_wasm_nosimd_internal` tùy trình duyệt. Không cần tải cả hai.

Khi nâng phiên bản, thay đồng thời thư viện và các tệp WASM, rồi kiểm tra nhật ký mạng từ lúc vào trang đến khi tắt camera. [Thông báo của MediaPipe](https://github.com/google-ai-edge/mediapipe#privacy-notice) đề cập đến việc gửi số liệu sử dụng. Chỉ phát hành sau khi xác nhận không có yêu cầu theo dõi hoặc kết nối đến bên thứ ba.

### Đối chiếu SHA-256

Từ thư mục gốc của dự án, chạy `grep '^[0-9a-f]\{64\}  public/vision/' docs/assets.md | sha256sum -c -` trên Linux.

```text
fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1  public/vision/hand_landmarker.task
cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30  public/vision/wasm/LICENSE.txt
e7fd9858e8e8f221d9b96eddc11f8e077f263e0b7bbd79d3cbe882b134274f8c  public/vision/wasm/vision_wasm_internal.js
6a5c64584c2ab61c763b6e204afbdbc7ce1caf7f5216187322bca8df94f646bc  public/vision/wasm/vision_wasm_internal.wasm
438d1fe8ff7f4d946025bc211c291543c037d8a3785ed4eee60f1f521b236296  public/vision/wasm/vision_wasm_nosimd_internal.js
8a3092d34c79d3f57e6ba8592105e8a90f6b07c27891ffecd14cca428bfd3e31  public/vision/wasm/vision_wasm_nosimd_internal.wasm
```
