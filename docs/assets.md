# Tài nguyên EduNova

## Camera

Các tệp trong `public/vision/` được phân phối nguyên bản cùng ứng dụng. Sau khi người lớn chọn camera và trình duyệt cấp quyền video, EduNova nạp [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) qua đường dẫn của bản dựng. Ứng dụng nhận biết tay xòe, tay nắm và ngón trỏ đang chỉ ngay trên thiết bị. Bộ điều khiển dùng tâm lòng bàn tay để cầm đồ vật và đầu ngón trỏ để chọc bong bóng. Ứng dụng không lưu các điểm nhận diện. Hai tay trong khung hình là tín hiệu để tạm dừng.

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

## Cảnh và nhân vật

![Bong bóng và Ngôi nhà ở hàng trên, Cây cầu và Dàn nhạc ở hàng dưới](concepts/edunova-play.jpg)

Ảnh chụp bốn trò ở chế độ chơi tự do trên Chrome với khung trình duyệt 1280 × 800 và chế độ giảm chuyển động.

Tranh ý tưởng [Nova Valley](concepts/edunova-valley-v01.png), ba tệp PNG và hai tranh WebP trong `public/art/` được tạo bằng ImageGen cho EduNova. Hai tranh mới lấy cảnh picnic và thung lũng làm mẫu, sau đó mã hóa WebP bằng cwebp ở chất lượng 92 để giảm dung lượng, giữ nguyên kích thước. Bản đồ dùng lại các hình trong hai tệp `sheet.png` và `playthings.webp` để bé nhận ra đồ chơi trước khi vào trò.

| Tệp trong `public/art/` | Phạm vi sử dụng |
| --- | --- |
| `common/valley.png` và `common/bong.png` | Nền thung lũng và Bông trên trang chính. Các trò ngoài Cây cầu sắc màu cũng dùng nền thung lũng trong khung chơi. |
| `picnic/sheet.png` | Ba thỏ, Nova, cà rốt, chuông, đĩa, giỏ và khăn ca rô. Cả năm trò dùng lại khăn trong tranh gốc. |
| `common/playthings.webp` | Sáu hình trên nền trong suốt 1536 × 1024. Hàng trên có trống Trâu, Ếch và Gà. Hàng dưới có nhà, vịt và lọ bong bóng. Bản đồ và bốn trò ngoài Bữa tiệc thỏ con dùng tệp này. |
| `bridge/stream.webp` | Nền 1619 × 971 cho trò cầu. Cảnh đặt tranh tại (0, −52), hiển thị 1200 × 784 để mặt cầu khớp với các ô lát ở y = 330. |

Khi thay tranh, đối chiếu các vùng cắt trong `src/games/art.ts`. Hãy kiểm tra hình, bóng đổ và vùng chạm ở cả chế độ thường và gia đình. Phaser vẽ bong bóng, các khối hình, ô và miếng gỗ trên cầu, cùng hiệu ứng tương tác. Bông và lọ dung dịch bên chuông chỉ là minh họa.

Hai hiệu ứng `bubbles/pop.wav` và `bubbles/bell.wav` được tổng hợp bằng sóng sin. Khi chơi bằng cử chỉ nắm tay, ứng dụng dùng Web Audio để tạo hai âm báo ngắn tại chỗ, cao dần khi cầm và thấp dần khi thả. Ba tiếng trống và âm thanh đom đóm cũng do Web Audio tạo tại chỗ. Các hình cử chỉ trong hướng dẫn camera dùng SVG nội tuyến và có bản tĩnh khi giảm chuyển động.

## Giọng hướng dẫn thử nghiệm

137 câu tiếng Việt (15 câu dùng chung và trong Bữa tiệc thỏ con, 30 câu cho bản đồ và bốn trò cũ, 11 câu của Biệt đội Tơ, 9 câu cho mỗi trò Cân bằng cà rốt, Ếch con tìm đường, 24 câu của Thám tử Nova, 10 câu của Kỹ sư nhí, 20 câu của Đảo chữ bí mật và 9 câu của Hạt mầm thức giấc) được tổng hợp ngoại tuyến bằng Piper 1.9.2, giọng [vi_VN-vais1000-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/vi/vi_VN/vais1000/medium), tham số `length_scale` 1.23 trừ mười lời đọc tên tranh của Đảo chữ bí mật. Tên Nova được đọc là “Nô Va”. Kịch bản nằm ở `src/content/vi.ts`. Ứng dụng chỉ tải WAV mono 22.050 Hz theo từng câu. Hai tệp picnic/success và picnic/retry có thêm tiếng chuông tổng hợp từ ba âm sin giảm dần.

[Thẻ model](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD) ghi bộ dữ liệu [VAIS-1000 Vietnamese Speech Synthesis Corpus](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus) theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Đây là giọng thử nghiệm. Trước phát hành cần rà soát quyền sử dụng, lời đọc, dấu tiếng Việt, nhịp, độ lớn và khả năng nghe trên thiết bị thật. Có thể thay từng tệp bằng bản thu đã duyệt mà không đổi luật chơi.

## Phông chữ

[Baloo 2](https://fontsource.org/fonts/baloo-2) 800 và [Nunito](https://fontsource.org/fonts/nunito) biến thiên được đóng gói từ Fontsource 5.3.1, có tập ký tự tiếng Việt và Latin. Giữ kèm giấy phép [Baloo 2](../public/fonts/baloo-2-LICENSE.txt) và [Nunito](../public/fonts/nunito-LICENSE.txt).

### Biệt đội Tơ

Ba tranh trong `public/art/silk/` tạo bằng công cụ tạo ảnh của OpenAI ngày 23/12/2026 theo ảnh chụp EduNova. Thỏ áo choàng sao vàng và đèn lồng dùng ảnh Bữa tiệc thỏ con làm mẫu. Nền sông dùng ảnh thử của Biệt đội Tơ làm mẫu. Màn chào nhóm 6–8 dùng tranh gốc `hero.png` 1254 × 1254. Màn chào, Hộp đồ chơi nhóm này và Biệt đội Tơ dùng nền gốc `river.png` 1619 × 971. Giữ hai hình trong suốt `hero.webp` và `lantern.webp` 512 × 512 cho các vị trí nhỏ. Gà con và giỏ lấy từ hai bộ tranh sẵn có. Rà soát quyền sử dụng trước khi phát hành công khai.

### Cân bằng cà rốt và Ếch con tìm đường

Cân bằng cà rốt dùng lại tranh thỏ, giỏ, cà rốt, chuông và thung lũng. Phaser vẽ cân, dây treo và nhãn số. Bốn tranh gốc trong `public/art/frog/` được tạo bằng công cụ tạo ảnh của OpenAI ngày 23/12/2026, theo phong cách tranh EduNova. Nền ao và ba hình ếch, lá, hoa sen được mã hóa WebP. Ba hình có nền trong suốt dùng chung trên bản đồ và trong trò chơi.

### Cứu ba bạn

Nhiệm vụ phụ dùng lại tranh của Biệt đội Tơ. Phaser vẽ cổng gỗ và huy hiệu chìa khóa. Hai câu `silk.trio` và `silk.locked` được tổng hợp ngoại tuyến bằng cùng giọng Piper và tốc độ như các câu cũ ngày 24/12/2026.

### Ghép ba cặp và Lá chìm

Hai nhiệm vụ dùng lại tranh cân và ao sen. `scale.pairs` và `frog.sink` được tổng hợp ngày 24/12/2026 bằng cùng giọng Piper và tốc độ như 72 câu trước. Đã kiểm tra giải mã cả 74 WAV trên trình duyệt, còn chờ nghe duyệt trên loa thật.

## Thám tử Nova

Dùng lại tranh thung lũng, hai bộ hình `toys` và `playthings` cùng hoa sen của trò Ếch. Phaser vẽ cầu, lá, mặt sau thẻ và các ký hiệu trả lời. Hai chú vịt dùng chung tranh với kích thước và đồ cầm khác nhau. Có 24 câu Piper trong `public/audio/vi/detective/`, cùng giọng và tốc độ như 74 câu trước.

## Kỹ sư nhí, Đảo chữ bí mật và Hạt mầm thức giấc

Phaser vẽ đường ray, viên bi, đám mây, giọt nước và các thẻ chữ. Ba trò dùng lại thung lũng và hai bộ hình có sẵn. Đảo chữ còn dùng `frog.webp`, `lotus.webp` và `leaf.webp` từ bộ tranh Ếch. Hạt mầm dùng chung hoa sen. Tất cả ký hiệu Lùi và dấu tích trong các trò mới dùng nét nối liền trong `src/games/marks.ts`.

Ba trò dùng 39 tệp Piper trong `public/audio/vi/{rail,words,garden}`. Mười tệp `words/name_*.wav` đọc tên tranh. Mỗi tệp gồm 70 ms đệm đầu, lời dẫn “Đây là từ” (`length_scale` 1.39), 185 ms nghỉ, tên tranh và 220 ms đệm cuối. Tên tranh dùng 2.03 cho gà, sen, trâu và chuông, 2.05 cho nhà, 2.22 cho lá, thỏ và giỏ, 2.28 cho vịt, 2.60 cho ếch. Hai từ nhà và ếch được tổng hợp với dấu phẩy mở đầu để giữ âm đầu, chỉ cắt bớt khoảng lặng trước tiếng. Dùng `noise_w_scale` 0.25, `noise_scale` 0.55, `volume` 0.89. Cần nghe trên loa thật, đặc biệt với các âm cuối ngắn.

## Nhóm 1–3 tuổi: Nông trại

Hai tranh gốc trong `public/art/tiny/` được tạo bằng công cụ tạo ảnh của OpenAI qua Codex ngày 24/12/2026. Mẫu phong cách là thỏ, ếch, vịt và nền thung lũng sẵn có. `farm.webp` là nền nông trại. `farm-sheet.webp` (1536 × 1024, nền trong suốt) chứa gà, vịt, bò, lợn, đống rơm, chuồng và bụi cây. Máy không có `cwebp`, nên hai tệp được mã hóa bằng Pillow, chất lượng 92, `method` 6. Bản PNG gốc nằm trong `.superpowers/art/farm/`, không đưa vào Git. Rà soát quyền sử dụng trước khi phát hành công khai.

Có 14 câu Piper trong `public/audio/vi/tiny/`, cùng giọng `vi_VN-vais1000-medium`. Mười câu ngắn (tên và tiếng kêu, “Con … đâu?”, “Ú òa!”, “Đây rồi!”) được đọc liền một lượt, dấu phẩy ngăn tên và tiếng kêu. Thông số: `length_scale` 1.5, `noise_scale` 0.5, `noise_w_scale` 0.333, `sentence_silence` 0. Mỗi tệp được vuốt biên 5 ms, đệm 40 ms đầu và 120 ms cuối. “Ú òa!” giảm 2 dB. Câu bắt đầu bằng nguyên âm có dấu phẩy mở đầu để giữ âm đầu. Cấu hình này theo phân tích của Codex ngày 24/12/2026: bản ghép từng câu cũ nghỉ 310–680 ms giữa tên và tiếng kêu, bản mới nghỉ 150–190 ms. Bốn câu giới thiệu và chào tạm biệt giữ bản cũ ở 1.23, đệm 70/220 ms. Cần nghe trên máy tính bảng và loa thật.

## Nhóm 1–3 tuổi: Đại dương và Nhà mình

Bốn tranh gốc mới trong `public/art/tiny/` được tạo bằng công cụ tạo ảnh của OpenAI qua Codex ngày 24/12/2026. Tranh theo đúng phong cách của bộ Nông trại.
- `sea.webp` và `home.webp` là nền.
- `sea-sheet.webp` chứa cá, cá mập, cua, rùa, rong biển, vỏ sò và tảng đá.
- `home-sheet.webp` chứa chó, mèo, thỏ, gối, chăn và hộp.

Cá mập được vẽ tròn, mắt tròn, miệng cười khép, không thấy răng. Con chó được vẽ lại một lần, vì bản đầu trông giống con bò của Nông trại. Mã hóa bằng Pillow như Nông trại. Bản PNG gốc nằm trong `.superpowers/art/{sea,home}/`, không đưa vào Git.

Có 14 câu Piper mới, cùng giọng và cùng thông số với mười câu ngắn của Nông trại. Mỗi câu đọc liền một lượt, dấu phẩy ngăn tên và tiếng kêu, ví dụ “Cá mập, bơi nhanh nhanh!”. Hiệu ứng rơm, bong bóng và bông mềm do Phaser vẽ, không cần thêm tranh.

## Nhóm 1–3 tuổi: Rừng xanh và các bạn mới

Tranh mới được tạo bằng công cụ tạo ảnh của OpenAI qua Codex ngày 24/12/2026, theo đúng phong cách ba nơi cũ.
- `forest.webp` là nền Rừng xanh. `forest-sheet.webp` chứa voi, khỉ, hổ, gấu, khúc gỗ, tán lá và gốc cây.
- `farm-sheet.webp` và `home-sheet.webp` có thêm một hàng dưới (1536 × 1536): trâu, ngựa, dê cho Nông trại và chim cho Nhà mình. Hàng trên lấy từ cùng tệp PNG gốc, nên vị trí và khung của các bạn cũ không đổi. Màu chỉ lệch rất nhẹ do mã hóa WebP có nén mất dữ liệu.

Hổ và gấu được vẽ tròn, cười khép miệng, không răng, không móng. Trâu có sừng cong và màu xám để khác bò. Mã hóa bằng Pillow như các nơi cũ. Bản PNG gốc nằm trong `.superpowers/art/{forest,farm,home}/`, không đưa vào Git.

Có 16 câu Piper mới, cùng giọng và cùng thông số với các câu ngắn trước: “Con trâu, nghé ọ!”, “Con ngựa, hí hí!”, “Con dê, be be!”, “Con chim, chíp chíp!”, “Con voi, vòi dài dài!”, “Con khỉ, khẹc khẹc!”, “Con hổ, gừ gừ!”, “Con gấu, lắc lư!” và “Con … đâu?” cho từng bạn. Câu của dê được tạo lại sáu lần để giữ khoảng nghỉ giữa câu ngắn nhất (210 ms). Hiệu ứng lá xanh rơi do Phaser vẽ. Chưa ai nghe duyệt các câu này trên máy tính bảng thật.

## Nhóm 1–3 tuổi: giọng VieNeu và tiếng con vật thật

Ngày 25/12/2026, chủ sản phẩm nghe ba lượt trên máy tính bảng và chọn giọng cùng tiếng cho từng bạn. Mỗi lần chạm phát đúng một tệp: giọng đọc tên, nghỉ khoảng 120 ms, rồi đến tiếng con vật. Câu Ú òa và câu tìm thấy đọc thêm “Ú òa!” hoặc “Đây rồi!” ở đầu, nghỉ khoảng 150 ms. Khoảng nghỉ chỉ ngắn lại khi cần để không có quãng lặng từ 250 ms.

- **Giọng:** [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) (SDK `vieneu` 3.7.1), giọng có sẵn “Đoan Trang”, chạy trên CPU, `temperature` 0.8. Model và giọng có sẵn dùng giấy phép Apache 2.0. Model card xác nhận người nói đã đồng ý cho tổng hợp giọng. Dự án gốc: [pnnbao97/VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS). Cả 80 câu nhóm 1–3 tuổi dùng giọng này. Không nhân bản giọng của ai.
- **Tiếng con vật:** bản xem trước HQ (MP3 128 kbps) của các tệp CC0 trên Freesound. Giấy phép được kiểm tra trên trang của từng tệp. CC0 không bắt buộc ghi công, nhưng bảng dưới vẫn ghi nguồn.
- **Âm lượng:** RMS trên phần có tiếng là −16 dBFS ±1 dB, đỉnh không quá −1 dBFS. Một bộ giới hạn đỉnh nhẹ chỉ làm mềm vài đỉnh ngắn. WAV 22 050 Hz, 16 bit, mono.
- Tiếng nhẹ thay cho tiếng kêu thật: hổ dùng tiếng mèo gừ, cá dùng tiếng rẽ nước, cá mập thêm tiếng đớp, cua dùng tiếng càng kẹp, rùa dùng tiếng bước chân “bịch bịch”, thỏ dùng tiếng nhai, gấu dùng tiếng gầm nhẹ tổng hợp.
- Tệp nguồn, tệp trung gian và script ghép nằm trong `.superpowers/audio/`, không đưa vào Git.

| Bạn | Nguồn (CC0) | Cách cắt |
|---|---|---|
| Con gà | [Rooster Crow 1](https://freesound.org/people/BenjaminNelan/sounds/435508/) của BenjaminNelan | đoạn to nhất, tối đa 1.6 s |
| Con vịt | [quack.wav](https://freesound.org/people/Reitanna/sounds/242664/) của Reitanna | 2 đoạn nối nhau, mỗi đoạn chỉ lấy một tiếng |
| Con bò | [Moo.wav](https://freesound.org/people/Bird_man/sounds/275154/) của Bird_man | đoạn to nhất, tối đa 1.6 s |
| Con lợn | [Pig - Multiple Snorts 3 (2 pigs) - 96kHz.wav](https://freesound.org/people/JarredGibb/sounds/233182/) của JarredGibb | 2 đoạn nối nhau, mỗi đoạn chỉ lấy một tiếng |
| Con trâu | [Cow - Moo 4 - 96kHz.wav](https://freesound.org/people/JarredGibb/sounds/233127/) của JarredGibb | đoạn to nhất, tối đa 1.6 s |
| Con ngựa | [horse neigh shortened.wav](https://freesound.org/people/shadoWisp/sounds/269571/) của shadoWisp | đoạn to nhất, tối đa 1.6 s |
| Con dê | [goat.mp3](https://freesound.org/people/saha213131/sounds/683259/) của saha213131 | đoạn to nhất, tối đa 1.6 s |
| Con cá | [water swish](https://freesound.org/people/miacx/sounds/611289/) của miacx | đoạn to nhất, tối đa 1.6 s |
| Cá mập | [water swish](https://freesound.org/people/miacx/sounds/611289/) của miacx; [Open Mouth Chomp.wav](https://freesound.org/people/princessemilu/sounds/457475/) của princessemilu | 2 đoạn nối nhau, mỗi đoạn chỉ lấy một tiếng |
| Con cua | [Pincer.wav](https://freesound.org/people/Bitbeast/sounds/15277/) của Bitbeast | đọc cả câu trước tiếng |
| Con rùa | [found matress hit.wav](https://freesound.org/people/apinasaundi/sounds/405705/) của apinasaundi | 2 đoạn nối nhau, mỗi đoạn chỉ lấy một tiếng, đọc cả câu trước tiếng |
| Con chó | [LBS_FX DOG Small Alert Bark001.wav](https://freesound.org/people/LittleBigSounds/sounds/163459/) của LittleBigSounds | đoạn to nhất, tối đa 1.6 s |
| Con mèo | [cat meow short](https://freesound.org/people/skymary/sounds/412017/) của skymary | đoạn to nhất, tối đa 1.6 s |
| Con thỏ | [Munching Sound](https://freesound.org/people/Roland%20Katarn/sounds/180158/) của Roland Katarn | tối đa 1.4 s |
| Con chim | [Happy Bird Singing](https://freesound.org/people/se2001/sounds/511094/) của se2001 | đoạn to nhất, tối đa 1.6 s |
| Con voi | [Voice elephant.mp3](https://freesound.org/people/vataaa/sounds/148873/) của vataaa | đoạn to nhất, tối đa 1.6 s |
| Con khỉ | [Macaco.wav](https://freesound.org/people/rafaelpicoli/sounds/392030/) của rafaelpicoli | đoạn to nhất, tối đa 1.6 s |
| Con hổ | [Cat purr](https://freesound.org/people/druulian/sounds/656500/) của druulian | đoạn to nhất, tối đa 1.6 s |
| Con gấu | [Synthetic Bear Growl 2](https://freesound.org/people/Piddipop/sounds/728102/) của Piddipop | tối đa 1.4 s |
