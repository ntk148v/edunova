# Kiểm tra bản web EduNova

Trang đầu mặc định chọn 3–5 tuổi. **Chơi ngay** mở **Hộp đồ chơi** với năm trò. Chọn 6–8 tuổi để mở bản đồ bảy trò trên cùng một màn hình. Mở `?ban-to` để vào thẳng Biệt đội Tơ hoặc `?tham-tu` để vào Thám tử Nova. Nút **Thoát** trong mỗi trò quay về bản đồ. Đường dẫn cũ `?toybox` vẫn dùng được. Thêm `?pilot` cho buổi quan sát một trò hoặc `?kiem-tra-camera` để người lớn đo thời gian xử lý. Hai bản dùng chung tiến trình trên cùng trình duyệt và cùng origin. Dùng hồ sơ trình duyệt riêng cho buổi quan sát nếu đã chơi thử trước đó.

## Kiểm tra trước khi triển khai

Máy kiểm tra dùng Node 24. Từ gốc repo, tạo bản sao tạm để giữ nguyên máy chủ và `dist/` đang phục vụ. Lệnh dưới lấy cả sửa đổi chưa commit và tệp mới trong các thư mục nguồn. Kiểm tra `git status -sb` để bổ sung đầu vào mới nếu cần. `git archive HEAD` chỉ phù hợp khi muốn thử riêng nội dung đã commit.

```sh
scratch=$(mktemp -d) &&
  cp -R src public tests e2e scripts index.html package.json package-lock.json tsconfig.json vite.config.ts playwright.config.ts "$scratch/" &&
  cd "$scratch"
```

Chạy các lệnh dưới đây trong bản sao vừa tạo. Các kiểm thử chỉ dùng video mô phỏng. Không bật thu hình, chụp tự động hoặc trace trong buổi thử với người thật.

```sh
set -e
export CI=1
npm ci
npx playwright install chromium
npm test
npx tsc --noEmit --target ES2022 --module ESNext --lib ES2022,DOM,DOM.Iterable --moduleResolution bundler --types node --skipLibCheck --strict --noUncheckedIndexedAccess e2e/*.ts
npm run test:e2e
for base in /edunova/ /; do
  npm run build -- --base="$base"
  PREVIEW_BASE="$base" npx playwright test e2e/preview.spec.ts e2e/release.spec.ts e2e/toybox.spec.ts e2e/loading.spec.ts e2e/bridge.spec.ts e2e/music.spec.ts e2e/journey.spec.ts e2e/levels.spec.ts e2e/bubble-levels.spec.ts e2e/house-levels.spec.ts e2e/picnic.spec.ts e2e/silk.spec.ts e2e/adventures.spec.ts e2e/trio.spec.ts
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
- **Khôi phục** bằng cách chọn lại ref đã kiểm tra gần nhất trong workflow Pages hoặc bản triển khai đã kiểm tra trước đó trên Vercel. Kiểm tra lại năm trò ở trang chính và đường dẫn `?pilot` sau khi đổi bản.

## Bằng chứng và việc còn lại

| Môi trường | Phạm vi | Trạng thái |
|---|---|---|
| Máy cục bộ, cả hai base | Chromium, chuột và chạm mô phỏng, MediaPipe thật với video từ canvas | Đã chạy tự động |
| GitHub Pages | HTTPS, đường dẫn tài nguyên, kiểm tra mạng | Đã triển khai `d319035` ngày 24/12/2026 |
| Vercel | HTTPS, đường dẫn tài nguyên, tải lại, kiểm tra mạng | Chưa triển khai |
| Chrome và Edge trên laptop, màn hình ngoài | Webcam thật, độ trễ, nhận tay, dừng khi đổi tab | Chưa đo |
| Safari iPad và Chrome Android | Xoay màn hình, kéo thả, âm thanh, nút lớn | Chưa thử |
| Nội dung | Duyệt giọng Việt, kiểm tra [quyền tài nguyên](assets.md), quan sát gia đình | Chưa hoàn tất |

### Lượt kiểm tra sạch ngày 23/12/2026

- **Mã kiểm tra.** Commit `06aa326` được giải nén bằng `git archive` vào thư mục tạm ngoài repo, rồi cài bằng `npm ci`. Lượt này không ghi vào `dist/` của repo và không dừng máy chủ đang phục vụ ở cổng 5173.
- **Môi trường.** Linux 7.0 x86_64, Node 24.24.0, npm 11.21.3, Vite 8.4.5, Playwright 1.66.1 với Chromium headless. Cảm ứng được mô phỏng. Video lấy từ canvas.
- **Checksum.** Cả 6 tệp `public/vision/` khớp với [danh sách tài nguyên](assets.md).
- **Unit test.** 94/94 đạt trong 11 tệp.
- **Playwright dev, cổng 5174.** 53 ca đạt, 7 ca bỏ qua. Lượt này đặt `CI=1` để không dùng lại máy chủ dev đang chạy. Bốn ca chỉ chạy trên bản tĩnh bị bỏ qua: `preview` và `release` trên hai project. Ba ca dùng bộ nhận diện giả trên laptop bị bỏ qua ở project touch.
- **Bản tĩnh, cổng 4173.** Mỗi base `/edunova/` và `/` có 18 ca đạt và 6 ca bỏ qua. Các ca bỏ qua là ba ca tay trong Toybox trên mỗi project, vì các ca đó cần bộ nhận diện giả của máy chủ dev.
- **Phép thử âm.** `BLOCK_WASM=1` trên base `/` thất bại ở bước chờ nút **Tắt camera**, đúng như dự kiến. Chạy lại không có `BLOCK_WASM` thì đạt.
- **Ca tải mới trong `e2e/loading.spec.ts`.** Đồng hồ giả chứng minh rằng trò chơi còn chờ ở giây thứ 44 và báo lỗi tải ở giây thứ 45. Hai ca kiểm tra rằng nếu thoát hoặc hết giờ trước khi tải xong, cảnh tải xong muộn không tạo canvas game, kể cả trong phần tử đã rời khỏi trang, và không ghi kết quả. Một ca kiểm tra rằng lỗi tải tắt camera đang bật và không ghi kết quả. Trên bản tĩnh, ca camera dùng MediaPipe thật. Để xác nhận các ca này phát hiện lỗi, lượt kiểm tra tạm gỡ chốt `disposed` trong `host.ts`, đổi hẹn giờ thành 60 giây, và bỏ `camera.stop` khi lỗi. Mỗi thay đổi đều làm ít nhất một ca thất bại. Mã đã trở lại nguyên trạng trước khi commit.
- **Chưa kiểm tra.** Mạng chậm thật qua Tailscale, thiết bị của người dùng, webcam thật, tablet, Safari, HTTPS trên Pages và Vercel, giọng đọc. Đồng hồ giả và mạng bị chặn không thay cho thiết bị thật.

Trước khi phát hành, hoàn thành [phiếu thiết bị](pilot/kiem-tra-thiet-bi.md) và [quyết định sản phẩm](pilot/tong-hop.md). Với mỗi lượt xác minh kỹ thuật, ghi phiên bản commit, URL, trình duyệt, phương thức nhập, trạng thái camera sau thoát, lỗi, bản sửa và kết quả thử lại. Không ghi dữ liệu nhận diện trẻ.

### Bản năm trò ngày 23/12/2026

Đã kiểm tra mã ứng dụng `61c29dd` từ `git archive` với Node 24, `npm ci` và `CI=1`. Các tệp nhận diện khớp 6/6 checksum, 182/182 kiểm thử đơn vị đạt và TypeScript qua cả hai lần dựng. Vite cảnh báo kích thước gói Phaser khoảng 1,19 MB trước nén, 318 KB gzip. Kiểm tra kiểu riêng cho Playwright đạt sau khi `3713e86` khai báo kiểu bộ đôi tọa độ ở sáu chỗ. Không thay đổi giá trị khi chạy.

| Môi trường Chromium | Đạt | Bỏ qua |
| --- | ---: | ---: |
| Dev, toàn bộ Playwright | 84 | 14 |
| Bản tĩnh ở `/`, chạy lại | 35 | 15 |
| Bản tĩnh ở `/edunova/` | 35 | 15 |

Lần đầu ở `/` có 34 ca đạt, 15 bỏ qua và một ca hết thời gian sau 5 giây khi đợi nút **Tắt camera** trong `e2e/loading.spec.ts`. Khi đó giao diện đang chờ khung hình đầu tiên. Ca này đạt ngay khi chạy riêng với cùng giới hạn. Chạy lại cả bộ tĩnh trên bản dựng khớp từng tệp cũng đạt. Chưa xác định nguyên nhân. Nếu lặp lại, ghi trạng thái từng bước mở camera và tải máy lúc chạy. Các ca bỏ qua phụ thuộc bản dựng, thiết bị đầu vào hoặc bộ nhận diện giả chỉ có trên máy chủ phát triển.

Đã kiểm tra bản đồ ngày và đêm trong Chrome ở 320×568, 360×800, 568×320, 844×390, 768×1024, 1024×768 và 1280×800. Đã kiểm tra hình mẫu cử chỉ, chế độ giảm chuyển động, thử thách cầu và trống. Hallmark không báo lỗi khi đọc bản dựng. Bước dựng ảnh của công cụ thiếu puppeteer-core, đã xem ảnh và kiểm tra vùng bấm bằng Playwright.

Trên HTTPS riêng trong Tailscale, Chrome Linux với nguồn video giả đã mở hai thử thách mới, nghe lại lời mẫu trống, nạp MediaPipe khi được phép, xử lý hơn 15 khung hình và dừng luồng khi thoát. Không có yêu cầu ra ngoài nguồn trang. `?pilot` vẫn ẩn Hộp đồ chơi. Chưa xác minh trên thiết bị thật hoặc dịch vụ công khai.

### Kiểm tra 24 màn

Ngày 23/12/2026, kiểm tra bản sao sạch `b0b0f8a` và `bb3ec2d`. Cả hai bản dựng ở mỗi đường dẫn giống nhau từng byte. Sáu tệp nhận diện khớp checksum. TypeScript ứng dụng và kiểm thử trình duyệt đạt. Vitest đạt 212/212.

Lượt đầu có bốn ca Ngôi nhà thất bại ở mỗi cấu hình vì kiểm thử đòi lưu nhiều kết quả cùng hoạt động. Sau khi sửa kỳ vọng ở `16ca789`, đã chạy lại toàn bộ bốn ca đó ở cả ba cấu hình. Kết quả gộp như sau.

| Cấu hình | Đạt ban đầu | Đạt khi chạy lại | Bỏ qua theo cấu hình |
|---|---:|---:|---:|
| Máy chủ phát triển | 103 | 4 | 15 |
| Tĩnh tại `/` | 51 | 4 | 17 |
| Tĩnh tại `/edunova/` | 51 | 4 | 17 |

Chrome chơi liên tục từ màn 1 đến 6 trong cả bốn trò, nhận đúng bốn sao. Một phép thử tay mô phỏng giữ trên quả sai trong 1,6 giây ở màn 4 rồi chọc đúng và rung chuông vẫn cho kết quả tự làm. Đã kiểm tra bảng chọn ở 320 × 568, 568 × 320 và 1280 × 800, đóng bằng Escape và chọn màn bằng tay mô phỏng. Hallmark ghi nhận nút **Chơi ngay** cao 96 px, giữ nguyên kích thước lớn cho trẻ. Chưa thử bằng tay thật hoặc nghe trên loa thiết bị.

### Kiểm tra 30 màn

Bản dựng `c8428bc` ngày 23/12/2026 đã qua 217 kiểm thử đơn vị, TypeScript và sáu checksum tệp nhận diện. Chrome chạy liên tục từ màn 1 tới 6 trong từng trò và nhận năm sao. Đã thử ngắt mẫu Nova bằng cách vào thử thách, chọn màn trong lúc cầm cà rốt, nhận gợi ý, thoát giữa lượt, chơi lại sau gián đoạn và vào `?pilot`.

- Playwright trên máy chủ phát triển có 111 ca đạt ngay, 16 ca bỏ qua theo cấu hình và 3 ca cần kiểm tra lại. Hai ca thoát khi đang cầm cà rốt còn đòi lưu kết quả dở dang. Đã sửa kỳ vọng trong `85f36a9`. Một ca vào Ngôi nhà chờ quá 12 giây khi chạy song song. Chạy lại hai tình huống trên cả cấu hình chuột và chạm với một worker, cả bốn ca đạt, không tăng giới hạn chờ.
- Bản tĩnh tại `/` và `/edunova/` chạy các bộ preview, release, loading, journey, levels và picnic. Mỗi bản đạt 38 ca, bỏ qua 6 ca theo cấu hình. Hallmark vẫn ghi nhận nút lớn ở trang chính, không báo lỗi.
- Các ca điều khiển bằng tay dùng dữ liệu mô phỏng. Kiểm tra thiết bị thật và đánh giá độ khó theo độ tuổi vẫn cần gia đình và giáo viên.

### Biệt đội Tơ trên bản thử riêng ngày 23/12/2026

- Xem [ảnh đối chiếu](concepts/edunova-silk.jpg) và phần cuối tệp bàn giao cục bộ `docs/superpowers/handoff.md` để biết URL, phạm vi bản chạy và cách khôi phục. Bản thử dựa trên 089b70e kèm tệp chưa commit. Khi kiểm tra lại, sao chép cả tệp chưa theo dõi. Dùng thư mục mới có node_modules riêng. Tránh chạy npm ci nếu node_modules là liên kết tới workspace, vì npm có thể xóa nội dung đích trước khi gỡ liên kết.
- Node 24.24.0. Đã đối chiếu 6/6 tệp vision, kiểm tra kiểu ứng dụng và Playwright, 243/243 unit. Một lần phép đo trong camera.test.ts nhận 33.000000000000114 thay cho 33 ms. Chỉ sửa phép so sánh số thực trong kiểm thử. Không đổi phần đo hay ngưỡng cử chỉ.
- Playwright dev lần đầu kiểm tra cả ứng dụng có 119 đạt, 18 bỏ qua và một lỗi do tay mô phỏng chưa rời tâm sau khi tạm dừng. Sau chỉnh sửa đã thử riêng lại luồng đó. Các ca mô phỏng bàn tay chỉ chạy trên dev, bộ bản tĩnh dùng video từ canvas cho các ca kiểm tra MediaPipe.
- Bản tĩnh ở /tap-to/ và /edunova/ đạt 67 ca, bỏ qua 23 ca mỗi lần. Sau lượt /tap-to/ đã chuyển vị trí gà được cứu về bờ và dọn phần vẽ của riêng Biệt đội Tơ. Bản /tap-to/ cập nhật đạt cả bốn ca tĩnh trong silk.spec.ts, bốn ca dùng tay mô phỏng chỉ chạy ở dev. Chrome Linux đã kiểm tra thêm trên HTTPS riêng. Lần dựng sạch kế tiếp chỉ khác chú thích Hallmark trong CSS và tên tệp có mã băm.
- Lượt đầu ở / bị gián đoạn do cài lại phụ thuộc qua thư mục có liên kết tới workspace. Đã khôi phục theo package-lock.json và chạy lại với node_modules riêng. Hai máy chủ đã có trước vẫn giữ PID. Không đổi cấu hình Serve.
- Kết quả chạy lại toàn bộ dev trên cổng 5194 đạt 120, bỏ qua 18. Cổng 5186 kiểm tra riêng bản cuối silk.spec.ts đạt 7, bỏ qua 3, bao gồm ca bổ sung điều khiển toàn bộ màn 6 bằng tay mô phỏng. Bản tĩnh ở / chạy lại bằng ba worker đạt 67, bỏ qua 25. Hai lượt bỏ qua thêm so với hai base trước là ca mới yêu cầu detector mô phỏng trên dev. Không còn ca thất bại sau chạy lại.

### Hai trò mới trên bản thử riêng ngày 23/12/2026

- Dev chạy toàn bộ trên bản sao với ba worker đạt 125 ca, bỏ qua 20. Một ca chuột của `?pilot` hết 30 giây lúc bấm Thoát. Chạy lại với hai worker trên mã cuối cùng cho ca này, Biệt đội Tơ và hai trò mới, gồm cả ca giữ tay trên giỏ vừa thêm, đạt 15, bỏ qua 5. Ca chuột hoàn tất trong 18,6 giây.
- Bản tĩnh `/tap-to/` chạy các bộ adventures, silk, journey, preview và release với chuột và cảm ứng mô phỏng đạt 28 ca, bỏ qua 10. Cả hai trò mới đã đi hết sáu màn. Hai base `/` và `/edunova/` chỉ kiểm tra build trong đợt này. Khi thư mục tạm hết hạn mức trong lúc sao chép WASM, đã chuyển đầu ra build sang bộ nhớ đệm trên đĩa và dựng lại thành công. Vite còn cảnh báo kích thước gói Phaser.
- Chrome trên HTTPS riêng mở màn 6 của năm trò gốc trước khi đổi nhóm tuổi và không tải tài nguyên riêng của ba trò mới. Đã mở màn 6 và phát lại lời của hai trò mới, thử đu, kéo và kiểm tra sao của Tơ. Video mô phỏng, mô hình thật. Dừng luồng khi thoát. Không gặp lỗi tải hay yêu cầu ngoài nguồn trang. Chưa thử camera hay cảm ứng trên thiết bị thật.

### Cứu ba bạn ngày 24/12/2026

- Kiểm tra `cf5d8ef` và `8830936`. TypeScript ứng dụng và e2e đạt. Vitest đạt 254/254, gồm duyệt hết các đường giải, giới hạn sáu sợi và hoàn tác qua cổng. Dựng `/tap-to/` thành công với cảnh báo kích thước gói Phaser.
- Playwright trên dev với hai worker đạt ngay 132 ca, bỏ qua 24 theo cấu hình. Hai ca Chromium quá thời gian khi đợi chuyển sang đêm ở `journey.spec.ts:220` và kiểm tra bố cục ở `layout.spec.ts:3`. Cả hai đạt khi chạy riêng trên cổng 5185 và khi chạy lại bằng `CI=1 npx playwright test --last-failed --workers=1` trên cổng 5174 (7,1 và 24,2 giây). Giữ nguyên giới hạn chờ.
- Bản tĩnh `/tap-to/` chạy các bộ trio, silk, adventures, preview và release với một worker đạt 18 ca, bỏ qua 14 theo cấu hình. Các ca cần mô phỏng điểm tay chỉ chạy trên dev. Đã thử cả hai đường thắng, cổng đóng lại khi lùi, nhắc hết đường, giảm chuyển động, chơi lại và giữ kết quả cũ.
- Hallmark kiểm tra CSS và hai trang với 10 ảnh. Không có lỗi hay cảnh báo. Giữ hai ngoại lệ 39b cho nút lớn. Đo bảng chọn và trạng thái hết đường trên 30 kích thước ở cả hai chế độ gia đình. Sau rà soát độc lập, thêm kiểm tra thanh nút tránh các vòng ngắm ở 480, 568 và 896 × 320. [Ảnh từ HTTPS riêng](concepts/edunova-trio.jpg) lấy từ lượt kiểm tra bảy kích thước trình duyệt trên Linux từ điện thoại đến desktop.
- Đối chiếu index và hai WAV mới trên HTTPS với bản dựng. Chrome phát lại được lời Piper, tải mô hình tay thật với video giả, tắt camera rồi hoàn thành và chơi lại mà không ghi thêm kết quả. Không thấy lỗi tải hay yêu cầu khác nguồn. Kiểm tra ưu tiên `?pilot`, giải mã 72 WAV và cập nhật trang nghe cùng phiếu 5 trang trong `docs/pilot/private/`. Chưa kiểm tra tay, loa hay cảm ứng trên thiết bị thật, chưa đánh giá độ khó với trẻ.

### Ghép ba cặp và Lá chìm ngày 24/12/2026

- Trước khi cập nhật, trang gốc HTTPS riêng còn năm trò, `/tap-to/` có tám trò. Dựng riêng `28e24a6` cho trang gốc và chạy các bộ adventures, preview, release, silk, trio trước. Có 18 ca đạt, 14 ca bỏ qua theo cấu hình. Chrome qua Tailscale kiểm tra Cứu ba bạn, lời Piper, mô hình nhận diện thật trên video giả, dừng camera và ưu tiên `?pilot`.
- Giai đoạn 2 đạt 6/6 checksum nhận diện, 258/258 kiểm thử đơn vị và kiểm tra kiểu TypeScript cho ứng dụng cùng e2e. Hai đề cân đều có đúng ba cặp, thử đủ các thứ tự và chọn trùng. Ao chỉ có một đường thắng trong tám lệnh. Thử rơi, sửa lệnh, giữ sao đã có, chơi lại, đổi bộ số, đổi về màn chính và tắt camera giữa lúc chạy.
- Trong lúc viết ca camera, bấm lên canvas bằng chuột làm tắt camera đúng theo thiết kế. Đã đổi kiểm thử sang giữ tay mô phỏng để xếp lệnh và chọn Đi. Không sửa quy tắc chuyển quyền điều khiển.
- Trên bản dựng tĩnh `/`, năm bộ trên đạt 22 ca, bỏ qua 16 theo cấu hình. Trên bản dựng `/tap-to/`, Chrome chơi hết cả hai bộ cân và sửa đường ếch sau khi lá chìm. Đã xem [ảnh đối chiếu](concepts/edunova-pairs-pond.jpg) ở các kích thước mô phỏng 320 × 568, 390 × 844, 568 × 320, 844 × 390, 820 × 1180, 1024 × 768 và 1200 × 900. Sửa nút Chơi lại từng che phép tính ở 568 × 320 và thêm kiểm tra vị trí. Kiểm tra Hallmark trên CSS, trang đầu và `?ban-to` không có lỗi hay cảnh báo, giữ hai ngoại lệ 39b cho nút lớn.
- Sau kiểm thử tĩnh đã cập nhật mô tả HTML cho đủ tám trò và dựng lại cả hai base. Đối chiếu tệp cho thấy chỉ khác dòng mô tả. Vite còn cảnh báo kích thước gói Phaser. Không chạy build trong thư mục đang phục vụ 5173. Chưa thử loa, cảm ứng hoặc tay thật và chưa quan sát gia đình.
- Playwright dev toàn bộ với ba worker đạt 136 ngay, 25 bỏ qua. Ba ca Chromium chờ quá thời gian ở `parents.spec.ts:66`, `picnic.spec.ts:5` và `music.spec.ts:148` khi kiểm tra tải Bữa tiệc, mẫu Nova và nút Tạm dừng. Cả ba đạt khi chạy `CI=1 npx playwright test --last-failed --workers=1` trên cùng mã, lần lượt 4,1 giây, 18,5 giây và 12,1 giây. Tổng cộng 139 ca đạt sau kiểm tra lại. Không thay ngưỡng chờ.
- Đã chuyển index của `/tap-to/` trước rồi đến `/` sau khi kiểm tra trên HTTPS. Chrome Linux hoàn thành hai nhiệm vụ ở cả hai đường dẫn, thử Nghe lại và Chơi lại, vào Cứu ba bạn, kiểm tra `?pilot`, không thêm dữ liệu trình duyệt trong lượt phụ, không có yêu cầu ngoài nguồn hay lỗi tải. Tại trang gốc đã mở màn 6 của từng trò cũ, thử camera với video giả và MediaPipe thật, dừng camera và chơi hết Cứu ba bạn. Đã đối chiếu index và hai WAV mới từng bản. Xem mục **Bản chạy và cách khôi phục** trong tệp bàn giao cục bộ `docs/superpowers/handoff.md`.

## Kiểm tra tầm bắn và hai trò cùng nhóm ngày 24/12/2026

- Mã `8a73d0d`. Đã kiểm tra SHA-256 của sáu tệp nhận diện, TypeScript cho ứng dụng và e2e, 267/267 kiểm thử đơn vị. Dựng riêng cho `/` và `/tap-to/`. Vite vẫn cảnh báo kích thước gói Phaser.
- Đã duyệt 75 trạng thái theo đường đi của sáu màn và Cứu ba bạn, kể cả ngõ cụt. Tính từ tay Tơ, cú bắn hợp lệ xa nhất khoảng 401, đích báo xa gần nhất khoảng 441, giới hạn 420. Mỗi màn 5, 6 và nhiệm vụ phụ có hai đường thắng. Kiểm tra tự động cả điểm đáp và biên 420, 421. Lấy thêm 101 mẫu trên mỗi đường đu, khoảng cách lớn nhất khi đang đu xấp xỉ 417 ở màn 3.
- Đã duyệt mọi tập giỏ của cả 14 đề cân, gồm hai đề Ghép ba cặp. Mỗi đề màn 6 có ba đáp án và chỉ cần tìm hai. Đường ngắn nhất qua sáu ao lần lượt là 2, 4, 5, 5, 7, 7 lệnh. Lá chìm chỉ có một đường trong tám ô.
- Lần đầu, hai ca cảm ứng quay về đầu lượt ngay sau khi thắng. Ở 480 × 320, sự kiện nhấp do trình duyệt tạo sau khi nhấc ngón tay đã kích hoạt nút Chơi lại vừa xuất hiện. Đã chặn nhấp phát sinh trên canvas riêng của Tơ. Chạy lại ba bộ `silk`, `trio`, `adventures` trên dev đạt 25, bỏ qua 9 theo cấu hình. Trên bản tĩnh `/`, thêm `preview` và `release` đạt 22, bỏ qua 16. Không thay thời gian chờ.
- [Ảnh ba trò](concepts/edunova-reach.jpg) ở 1200 × 900, 820 × 1180, 390 × 844 và 568 × 320. Kiểm tra thêm bảng chọn và ngõ cụt của màn 6 và Cứu ba bạn ở 30 kích thước, bật và tắt chế độ gia đình. Hallmark kiểm tra CSS và 10 ảnh trang đầu cùng `?ban-to`, không có lỗi hay cảnh báo, giữ hai ngoại lệ 39b cho nút lớn.
- [Phiếu kiểm tra](pilot/kiem-tra-thiet-bi.md) đã đổi hướng dẫn qua đèn phải, thêm thử chạm giỏ cuối, đom đóm và phép tính. PDF riêng năm trang, trang nghe giải mã đủ 74 bản ghi. Cần kiểm tra tay thật, chạm trên thiết bị thật và loa trước khi kết luận về trải nghiệm của trẻ.

## Thám tử Nova ngày 24/12/2026

- Mã `3c316a8` có chín trò và 54 màn chính. Đã kiểm tra 6/6 tệp mô hình và WASM, TypeScript cho ứng dụng và e2e, 317/317 kiểm thử đơn vị. Kiểm tra các câu mở đầu, 24 trường hợp bạn bí mật, ngân sách câu hỏi, lùi sau khi mới úp một phần, chọn lại, hoán đổi vị trí và đổi bạn khi chơi lại.
- Lần thử đầu, kịch bản Playwright hỏi Cầu trước ở màn 4. Với Bông hoặc Gà, sau khi hỏi tiếp Chuông vẫn còn hai hình và hết lượt đúng như thiết kế. Đã dùng Chuông rồi Lá cho đường thắng. Bài kiểm tra riêng ở màn 2 thử câu không loại được ai, lùi, úp sai, xem lại và xoay máy sau khi thoát. Bổ sung thử giữ tay, mất tay, chọn bằng camera mô phỏng và bản đồ điện thoại ngang.
- Bốn bộ dev `detective`, `silk`, `trio` và `adventures` đạt 33 ca, bỏ qua 11 theo cấu hình. Trước lần tinh chỉnh cuối, sáu bộ tĩnh gồm bốn bộ trên cùng `preview` và `release` đạt 26 ca, bỏ qua 18. Sau khi sửa cầu và điều kiện giữ tay, chạy lại `detective` trên dev đạt 8 ca, bỏ qua 2. Bản tĩnh cuối chạy `detective`, `preview`, `release` đạt 10 ca, bỏ qua 4. Các ca camera giả lập mốc tay chỉ chạy trên dev Chromium. Đây là kiểm thử theo phạm vi thay đổi.
- [Ảnh đối chiếu](concepts/edunova-detective.jpg) và kiểm tra thêm ở 320 × 568, 480 × 320. Bố cục bản đồ và nút Thử thách đã được kiểm tra ở 30 kích thước với cả hai chế độ gia đình. Hallmark kiểm tra CSS và 10 ảnh trang đầu cùng `?tham-tu`. Không có lỗi hay cảnh báo, giữ hai ngoại lệ 39b cho nút lớn. Trang nghe giải mã 98 WAV. Phiếu thiết bị riêng có sáu trang.
- Dựng trong thư mục riêng cho `/` và `/tap-to/`, Vite còn cảnh báo gói Phaser lớn. Không dựng đè `dist/` của máy chủ 5173. Cần kiểm tra lời trên loa, tay và cảm ứng thật, khả năng phân biệt cầu, thảm và hai chú vịt khi chơi với gia đình.

## Ba trò mới ngày 24/12/2026

- Bản `fc5d05a` gồm 12 trò, 72 màn chính và ba nhiệm vụ phụ. Đã kiểm tra TypeScript ứng dụng và e2e, 6 tệp mô hình và WASM, 365 kiểm thử đơn vị gồm bộ sinh ngoại tuyến `980d555`. Dựng trong thư mục riêng với hai base `/` và `/tap-to/`. Vite vẫn cảnh báo kích thước gói Phaser 1.193 kB trước gzip.
- Playwright trên dev chạy workshops, detective, adventures, silk và trio. 41 đạt, 13 bỏ qua theo cấu hình. Trên bản tĩnh chạy workshops, detective, release, preview. 17 đạt, 7 bỏ qua. Đã chơi hết 18 màn mới bằng chuột và cảm ứng mô phỏng, thử lại, nhận sao, lùi, đường thiếu sao, tưới thừa và hủy lượt thả bi. Kiểm tra giữ tay mô phỏng tưới hàng đầu.
- Hallmark chụp 20 ảnh trang đầu và ba trò. Không có lỗi hay cảnh báo, giữ ngoại lệ 39b cho nút lớn trang đầu. Kiểm tra hai trang bản đồ và nút Thử thách của Kỹ sư nhí ở 30 kích thước với hai chế độ gia đình. [Ảnh đối chiếu](concepts/edunova-workshops.jpg) và [ảnh ký hiệu Thám tử](concepts/edunova-marks.jpg).
- Triển khai lần lượt lên `/tap-to/` rồi `/` bằng cách thêm tài nguyên và thay nguyên tử index sau khi sao lưu. Chrome trên cả hai đường dẫn đã kiểm tra lời đọc, sao, màn 1 sang màn 2 và đổi trang cho cả ba trò. Trên trang chính đã kiểm tra lại năm trò cũ, nhiệm vụ phụ của Cân, Ếch và Tơ, lời đọc, Lùi, MediaPipe với nguồn hình mô phỏng và `?pilot`. Không ghi nhận lỗi hay yêu cầu ra ngoài trong các lượt này. Giữ nguyên 5173, 4178 và Tailscale Serve.
- Trang nghe riêng giải mã 137 WAV, gồm 39 câu Piper mới. Phiếu thiết bị có bảy trang. Chưa nghe duyệt trên loa thật, thử tay thật hoặc quan sát trẻ.

## Bảy trò chung một màn

Ngày 24/12/2026, bản `fe603b6` đã qua TypeScript, kiểm tra 6 tệp mô hình và WASM, 365 kiểm thử đơn vị và dựng riêng hai bản. Playwright đạt 16 ca trên dev, 15 ca trên bản tĩnh, bỏ qua lần lượt 4 và 3 ca theo cấu hình. Hallmark không có lỗi hoặc cảnh báo, giữ ngoại lệ 39b trên trang đầu. Kiểm tra [ảnh màn ngang, dọc và ban đêm](concepts/edunova-seven.jpg) cùng 126 tổ hợp kích thước và trạng thái bản đồ. Đã sửa trường hợp đom đóm xuống dòng làm nút Đảo chữ chạm tâm camera trên màn hình nhỏ.

Chrome mở và thoát cả bảy trò từ cùng một bản đồ, chuyển về năm trò nhóm 3–5. Đã thử cảm ứng mô phỏng trên `/tap-to/` ở 320 × 568 và chuột trên `/` ở 1200 × 900. Không có lỗi, yêu cầu ra ngoài hay dữ liệu được lưu khi chơi tự do trong các lượt này. Chưa thử bằng tay thật.

## Hiển thị mật độ cao

Ngày 24/12/2026, bản `5952e30` qua TypeScript cho ứng dụng và kiểm thử trình duyệt, kiểm tra 6 tệp mô hình và WASM, 365 kiểm thử đơn vị và dựng riêng hai bản. Playwright đạt 13 ca trên dev và 22 ca trên bản tĩnh, bỏ qua lần lượt 7 và 8 ca theo cấu hình. Hallmark không có lỗi hay cảnh báo, giữ ngoại lệ 39b cho nút lớn trên trang đầu.

- Đối chiếu [chi tiết ở tỉ lệ 100%](concepts/edunova-density.jpg) của màn chào và cả bảy trò. Đã xem ảnh trình duyệt ở 1440 × 960 (2×), 820 × 1180 (2×), 390 × 844 (3×) và 1200 × 900 (1×). Ở 1440 × 960 (2×), canvas ngang tăng từ 1200 × 720 lên 2400 × 1440.
- `e2e/density.spec.ts` kiểm tra bảy trò và đối chiếu Bữa tiệc thỏ con. Đã thử đổi kích thước và xoay khi đang chơi màn 1 đường ray, giữ được tiến trình và hoàn thành bằng chuột hoặc cảm ứng mô phỏng.
- Trên Tailscale, Chrome mở và thoát cả bảy trò ở `/tap-to/` (820 × 1180, cảm ứng mô phỏng) và `/` (1440 × 960, chuột), xác nhận chiều rộng canvas 1580 và 2400 px tương ứng. Quay lại nhóm 3–5 thấy đủ năm trò. Các lượt chơi tự do này không phát sinh lỗi, yêu cầu ra ngoài hoặc dữ liệu trong localStorage và sessionStorage. Cần thử tốc độ tải lần đầu, độ mượt và cử chỉ camera trên thiết bị thật.

## Lời đọc tên tranh

Ngày 24/12/2026, bản `f8a59b5` qua TypeScript, 375 kiểm thử đơn vị và hai bản dựng. Mười ca mới trong `tests/content.test.ts` đo các đoạn có tiếng trong WAV, khoảng ngắt và đệm cuối. Playwright qua sáu màn Đảo chữ bí mật bằng chuột và cảm ứng mô phỏng. Cập nhật trang nghe ngoại tuyến và phiếu bảy trang, giải mã đủ 137 tệp WAV.

Trên Tailscale, Chrome đã nhận sự kiện kết thúc cho cả mười lời đọc ở Chơi tự do, Nghe lại từ “nhà” và nghe từ “lá” khi chọn chữ trong màn 1. Thử ở `/tap-to/` với cảm ứng mô phỏng 390 × 844 và `/` với chuột 1200 × 900. Kiểm tra tự động xác nhận tệp được phát đến cuối. Phát âm và âm lượng vẫn cần người nghe trên loa thật.

## Nhóm 1–3 tuổi ngày 24/12/2026

Mã `0dd95a2` qua `npx tsc --noEmit` và 396 kiểm thử đơn vị. Trên máy chủ phát triển, Playwright đạt 176 ca, bỏ qua 32, không có ca thất bại. Lượt này chạy trước bản sửa góc thoát. `e2e/tiny.spec.ts` có 10 ca trên hai dự án chuột và cảm ứng:

- không camera, không lưu dữ liệu, chạy khi tắt tiếng;
- chạm cả bàn tay lên một bạn hoặc một chỗ trốn;
- xoay máy và tiêu đề không che góc thoát;
- cổng thoát;
- hết giờ khi một câu bị treo, khi đang ở thẻ gợi ý hoặc đang tải;
- câu treo không chặn câu sau.

Bộ tiny, bố cục và Hộp đồ chơi chạy lại sau bản sửa cuối: 33 ca đạt, 5 ca bỏ qua.

Bản dựng `--base=/tap-to/` nằm trong bản sao tạm ở `~/.cache`, vì `/tmp` đã hết hạn mức. Bản này đạt `tiny`, `preview`, `release` và `toybox`: 28 ca đạt, 8 ca bỏ qua. Chỉ thay index của `/tap-to/`. Index mới có SHA-256 `f71a9f01f36c8d76cca5a4572374a687eac92ad1a8dd9e2dd9e5d1146037c91b`. `curl | cmp` qua HTTPS khớp. Trang gốc giữ `bdc34868`.

Chrome qua Tailscale đi hết Ú òa và Chạm bạn kêu ở 1180 × 820 và 820 × 1180 với chạm mô phỏng. Ba chạm cho ba phản hồi, bốn chạm cho bốn phản hồi. Thoát qua cổng giữ góc hoạt động. `localStorage` không đổi. Trò không tải tệp `vision`. Không có lỗi trang hay yêu cầu hỏng. Chưa thử trên máy tính bảng và loa thật.

## Nhóm 1–3 tuổi trên trang gốc ngày 24/12/2026

Mã `c3759c9` qua 397 kiểm thử đơn vị, `tsc` của ứng dụng và kiểu của e2e. Trên dev, chạy lại bộ e2e của nhóm 1–3 tuổi, bố cục và Hộp đồ chơi sau khi đổi thanh trên cùng. Bản sao tạm nằm trong `~/.cache`.

- **Bản `--base=/`:** chạy cả danh sách trong mục kiểm tra trước khi triển khai, thêm `tiny.spec.ts`. Kết quả: 96 ca đạt, 37 ca bỏ qua, 1 ca thất bại.
- **Ca thất bại:** lối tắt `?ban-to` hết 5 giây chờ nút Thử thách khi nhiều bài chạy song song. Chạy lại riêng `silk.spec.ts` ba lần: 12/12 đạt. Đây là lỗi ngẫu nhiên do thời gian tải.
- **Bản `--base=/tap-to/`:** `tiny`, `preview`, `release`, `toybox` đạt 26 ca, bỏ qua 8.

Đã đổi index nguyên tử cho cả hai đường dẫn. `curl | cmp` khớp cả index lẫn WAV mới. Chrome qua Tailscale đã chơi hết hai trò 1–3 tuổi ở 1180 × 820 và 820 × 1180 trên `/`. `localStorage` không đổi. Trò không tải tệp `vision` và không có lỗi mạng. Nhóm 3–5 tuổi và 6–8 tuổi vẫn mở bình thường.

## Đại dương và Nhà mình ngày 24/12/2026

Mã `01cdbd3` qua `tsc` và 404 kiểm thử đơn vị. Các kiểm thử mới gồm:
- hạt theo môi trường;
- con vật đang lặn xuống không hiện ở chỗ trốn khác;
- khung tranh bản đồ khớp với danh mục môi trường. Đã thử cố ý làm sai một khung, và kiểm thử thất bại đúng.

E2E đầy đủ trên `7168f03` đạt 180 ca, bỏ qua 32. Sau bản sửa review, `tiny.spec.ts` đạt 20 ca, bỏ qua 2. Hai ca mới kiểm tra:
- Đại dương mở đúng rong biển, vỏ sò và tảng đá;
- ba bạn ở Nhà mình đứng cân giữa ở khổ ngang và khổ dọc.

Bản dựng `--base=/tap-to/` trong `~/.cache` đạt 30 ca, bỏ qua 8. Index `/tap-to/` mới khớp qua HTTPS. Chrome qua Tailscale đã chơi bốn tổ hợp trò và môi trường mới ở 1180 × 820 và 820 × 1180 bằng chạm mô phỏng. Mỗi chạm cho một phản hồi. `localStorage` không đổi và không có lỗi. Chưa thử trên máy tính bảng và loa thật.

### Đại dương và Nhà mình trên trang gốc

Bản `--base=/` của `01cdbd3` chạy cả danh sách kiểm thử phát hành, thêm `tiny.spec.ts`: 101 ca đạt, 37 ca bỏ qua, không có ca thất bại. `curl | cmp` khớp index của cả hai đường dẫn. Chrome qua Tailscale đã chơi bốn tổ hợp trò và môi trường mới trên `/` ở 1180 × 820 và 820 × 1180. Mỗi chạm cho một phản hồi, `localStorage` không đổi và không có lỗi. Nhóm 3–5 tuổi, `?ban-to` và bảy trò 6–8 tuổi vẫn mở bình thường.

## GitHub Pages ngày 24/12/2026

Theo yêu cầu của chủ sản phẩm, repo chuyển sang công khai và bật Pages với nguồn GitHub Actions. Workflow `pages.yml` chạy với `publish=true` trên `d319035`.

- Lần chạy đầu: 179 ca e2e đạt, 32 bỏ qua, 1 thất bại. Ca `e2e/music.spec.ts:148` (đầu ngón tay gõ trống) chờ nút **Tạm dừng** quá 5 giây. Trên máy cục bộ, ca này đạt 12/12 lần với 4 worker. Cấu hình Playwright không có retry, nên một ca chập chờn chặn bước xuất bản.
- Lần chạy thứ hai: `verify` và `deploy` đều đạt.
- Chrome trên <https://ntk148v.github.io/edunova/>, khổ 1280 × 800 với chuột và 820 × 1180 với cảm ứng: chơi Chạm bạn kêu ở Đại dương, mở Bong bóng sắc màu, mở `?ban-to`, rồi thấy 7 trò trong hộp 6–8 tuổi. Không có lỗi trang và không có phản hồi 4xx. Mọi yêu cầu đều tới `ntk148v.github.io`, cả các URL `blob:` của Phaser.
- Chưa kiểm tra camera thật, Safari và máy tính bảng thật trên Pages.
- Commit cũ trước khi viết lại lịch sử vẫn mở công khai theo SHA. Chủ sản phẩm đã đổi tên repo cũ thành `edunova-archive` và để riêng tư. Repo `ntk148v/edunova` mới chỉ chứa lịch sử sạch, có giấy phép MIT và CC BY 4.0, và Playwright được chạy lại một lần trên CI.
- Repo mới chỉ ghi nhận `pages.yml` sau một lần push có sửa tệp workflow (`2165b11`). Lần chạy trên `2165b11`: 404 unit, 180 ca e2e và 63 ca cho mỗi base đều đạt, không có ca chập chờn. `deploy` đạt. Chrome chơi lại đủ luồng ở hai khổ màn hình, không lỗi, mọi yêu cầu cùng nguồn. SHA cũ `15b1c68` trả về 404 trên GitHub.

## Rừng xanh và các bạn mới ngày 25/12/2026

Mã `4a70120`, gồm cả tiêu đề nhóm 1–3 cùng cỡ (`7621be6`).

- Bản sao tạm trong `~/.cache`: bản `--base=/` chạy danh sách kiểm thử phát hành và `tiny.spec.ts`, 91 ca đạt, 21 ca bỏ qua. Bản `--base=/tap-to/` chạy `preview`, `release` và `tiny.spec.ts`, 32 ca đạt, 2 ca bỏ qua.
- Mỗi base có 41 tệp mới. Ba tệp cùng tên đổi nội dung: `index.html`, `art/tiny/farm-sheet.webp`, `art/tiny/home-sheet.webp`. Đã sao lưu rồi thay nguyên tử, `/tap-to/` trước, `/` sau. Bạn cũ giữ nguyên vị trí trong sheet mới, nên tab đang mở vẫn chạy.
- Workflow Pages trên `4a70120`: 412 unit, 188 ca e2e và 63 ca cho mỗi base đều đạt. `deploy` đạt.
- Chrome trên `/tap-to/`, `/` (Tailscale) và <https://ntk148v.github.io/edunova/>, khổ 1280 × 800 với chuột và 820 × 1180 với cảm ứng: bản đồ có 4 nơi; Ú òa ở Rừng xanh trả lời 3/3 chỗ trốn; Chạm bạn kêu ở Rừng xanh trả lời 4/4 bạn; bộ nhớ trình duyệt không đổi; trò 3–5 tuổi và `?ban-to` mở được; hộp 6–8 tuổi có 7 trò; tiêu đề nhóm 1–3 bằng nhóm 3–5 (151 px và 139 px). Không có lỗi trang, không có yêu cầu tới nguồn khác.
- Chưa ai nghe 16 câu mới trên máy tính bảng thật.

## Âm thanh tự nhiên và cử động cho nhóm 1–3 ngày 25/12/2026

Mã `9b70974`. Mỗi lần chạm phát một câu: giọng VieNeu đọc tên, rồi tiếng con vật thật. Ở Đại dương, cua, rùa và cá cử động đúng lúc tiếng kêu.

- Bản sao tạm trong `~/.cache`: 420 unit; e2e 200 ca đạt, 32 ca bỏ qua. Bản `--base=/tap-to/` và bản `--base=/` chạy `preview`, `release`, `toybox`, `loading` và `tiny.spec.ts`, mỗi bản 58 ca đạt, 8 ca bỏ qua.
- Mỗi base có 42 tệp WAV cùng tên đổi nội dung, cùng với `index.html`. Đã sao lưu rồi thay nguyên tử, `/tap-to/` trước, `/` sau. Trang nghe thử `/tap-to/nghe-thu/` đã gỡ khỏi thư mục phục vụ.
- Chrome qua Tailscale trên `/tap-to/` và `/`, khổ 820 × 1180 với cảm ứng: Chạm bạn kêu ở Đại dương; cua và rùa cử động; **Thoát** đóng trò. `curl | cmp` khớp index, gói JS và các tệp WAV đã thử.
- Chủ sản phẩm đã nghe và duyệt trên `/tap-to/`. GitHub Pages vẫn chạy `4a70120` cho đến khi chủ sản phẩm yêu cầu chạy workflow.
