import type { CueSource } from './catalog'

// Mỗi câu có một tệp ghi trọn lời tiếng Việt và một gợi ý bằng hình.
export const cues: Record<string, CueSource> = {
  'common.intro': {
    text: 'Mình là Nova. Con chọn bạn Bông để cùng chơi nhé!',
    file: 'audio/vi/common/intro.wav',
    visualHint: 'Nova vẫy tay ở góc trên, bên cạnh bạn Bông.',
  },
  'common.hand': {
    text: 'Con đưa một tay lên, rồi giữ yên một chút nhé!',
    file: 'audio/vi/common/hand.wav',
    visualHint: 'Khung camera ở góc sáng lên, vòng tròn ôm lấy bàn tay con.',
  },
  'common.pause': {
    text: 'Con đưa một tay vào giữa màn hình nhé!',
    file: 'audio/vi/common/pause.wav',
    visualHint: 'Bàn tay mở dần ở giữa màn hình, chờ con giữ yên để nghỉ.',
  },
  'picnic.free': {
    text: 'Con mời Bông ăn cà rốt nhé!',
    file: 'audio/vi/picnic/free.wav',
    visualHint: 'Bông ngồi trước chiếc đĩa, bên cạnh là giỏ cà rốt và chuông.',
  },
  'picnic.demo': {
    text: 'Con mang cà rốt đến đĩa của Bông nhé.',
    file: 'audio/vi/picnic/demo.wav',
    visualHint: 'Mũi tay theo củ cà rốt rời giỏ, trôi đến đĩa của Bông rồi đặt xuống.',
  },
  'picnic.bell': {
    text: 'Con rung chuông để mời các bạn ăn nhé!',
    file: 'audio/vi/picnic/bell.wav',
    visualHint: 'Nova rung chiếc chuông trên bàn, ba vòng sáng lan ra quanh chuông.',
  },
  'picnic.pair': {
    text: 'Mỗi bạn một củ nhé!',
    file: 'audio/vi/picnic/pair.wav',
    visualHint: 'Hai đĩa sáng lần lượt, mỗi đĩa nhận đúng một củ cà rốt.',
  },
  'picnic.trio': {
    text: 'Ba bạn, mỗi bạn một củ nhé!',
    file: 'audio/vi/picnic/trio.wav',
    visualHint: 'Ba bạn thỏ ngồi quanh ba chiếc đĩa.',
  },
  'picnic.spare': {
    text: 'Mỗi bạn một củ. Con rung chuông khi chia xong nhé!',
    file: 'audio/vi/picnic/spare.wav',
    visualHint: 'Ba đĩa sáng từng cái, củ còn thừa trôi trở về giỏ ở góc bàn.',
  },
  'picnic.share': {
    text: 'Chia hết bốn củ để hai bạn có phần bằng nhau nhé.',
    file: 'audio/vi/picnic/share.wav',
    visualHint: 'Bốn củ chia đều vào hai đĩa, mỗi đĩa sáng lên với hai củ.',
  },
  'picnic.extra': {
    text: 'Mỗi bạn hai củ. Con rung chuông khi chia xong nhé!',
    file: 'audio/vi/picnic/extra.wav',
    visualHint: 'Hai bạn thỏ chờ bên hai đĩa, giỏ có năm củ.',
  },
  'picnic.six': {
    text: 'Con chia đều sáu củ cho ba bạn nhé!',
    file: 'audio/vi/picnic/six.wav',
    visualHint: 'Ba bạn thỏ chờ bên ba đĩa, giỏ có sáu củ.',
  },
  'picnic.retry': {
    text: 'Con thử nhìn lại các đĩa nhé!',
    file: 'audio/vi/picnic/retry.wav',
    visualHint: 'Các đĩa nhấp nháy nhẹ, Nova nghiêng đầu nhìn sang đĩa còn trống.',
  },
  'picnic.success': {
    text: 'Cảm ơn con! Mời các bạn cùng ăn nào!',
    file: 'audio/vi/picnic/success.wav',
    visualHint: 'Các bạn mỉm cười ăn cà rốt, hoa và sao nhỏ nở quanh bàn tiệc.',
  },
  'picnic.hint': {
    text: 'Con cùng xem Nova làm nhé!',
    file: 'audio/vi/picnic/hint.wav',
    visualHint: 'Nova làm mẫu chậm: bế cà rốt, đưa qua đĩa rồi buông tay.',
  },
  'common.toys': {
    text: 'Con chọn một trò trên bản đồ nhé!',
    file: 'audio/vi/common/toys.wav',
    visualHint: 'Năm trò chơi nằm dọc con đường trên bản đồ, bắt đầu từ bữa tiệc của Bông.',
  },
  'bubbles.free': {
    text: 'Con chạm vào bong bóng xem nào!',
    file: 'audio/vi/bubbles/free.wav',
    visualHint: 'Bong bóng tỏa sáng khi vỡ.',
  },
  'bubbles.count': {
    text: 'Con làm vỡ hai quả rồi gõ chuông nhé.',
    file: 'audio/vi/bubbles/count.wav',
    visualHint: 'Hai dấu tròn giúp bé đếm số quả đã vỡ.',
  },
  'bubbles.retry': {
    text: 'Mình thử lại nhé. Con làm vỡ hai quả thôi nhé!',
    file: 'audio/vi/bubbles/retry.wav',
    visualHint: 'Các quả xuất hiện lại để bé đếm.',
  },
  'bubbles.three': {
    text: 'Con làm vỡ ba quả rồi gõ chuông nhé!',
    file: 'audio/vi/bubbles/three.wav',
    visualHint: 'Ba dấu tròn sáng dần theo số bóng đã chọc.',
  },
  'bubbles.four': {
    text: 'Con làm vỡ bốn quả rồi gõ chuông nhé!',
    file: 'audio/vi/bubbles/four.wav',
    visualHint: 'Bốn dấu tròn giúp bé biết khi nào cần dừng.',
  },
  'bubbles.order': {
    text: 'Con chọc theo thứ tự các hình rồi gõ chuông nhé!',
    file: 'audio/vi/bubbles/order.wav',
    visualHint: 'Dãy hình mẫu chỉ thứ tự chọc bóng từ trái sang phải.',
  },
  'bubbles.again': {
    text: 'Mình nhìn lại rồi thử nhé!',
    file: 'audio/vi/bubbles/again.wav',
    visualHint: 'Các dấu đếm hoặc hình mẫu vẫn hiện để bé thử lại.',
  },
  'bubbles.win': {
    text: 'Giỏi quá, con làm đúng rồi!',
    file: 'audio/vi/bubbles/win.wav',
    visualHint: 'Các dấu trên mẫu đều đã sáng.',
  },
  'bubbles.success': {
    text: 'Đúng hai quả rồi!',
    file: 'audio/vi/bubbles/success.wav',
    visualHint: 'Hai dấu tròn sáng lên.',
  },
  'house.free': {
    text: 'Con thử xếp các khối gỗ nhé!',
    file: 'audio/vi/house/free.wav',
    visualHint: 'Các khối có thể được nhấc lên và đặt lại.',
  },
  'house.circle': {
    text: 'Con tìm miếng hình tròn cho ô cửa nhé.',
    file: 'audio/vi/house/circle.wav',
    visualHint: 'Ô tròn trên ngôi nhà gợi ý hình cần tìm.',
  },
  'house.retry': {
    text: 'Con nhìn lại hình của ô cửa nhé!',
    file: 'audio/vi/house/retry.wav',
    visualHint: 'Miếng chưa khớp trở lại vị trí cũ.',
  },
  'house.square': {
    text: 'Con tìm miếng hình vuông cho ô cửa nhé!',
    file: 'audio/vi/house/square.wav',
    visualHint: 'Ô vuông trên ngôi nhà chỉ khối cần tìm.',
  },
  'house.triangle': {
    text: 'Con ghép miếng hình tam giác lên mái nhà nhé!',
    file: 'audio/vi/house/triangle.wav',
    visualHint: 'Ô tam giác sáng trên mái ngôi nhà.',
  },
  'house.order': {
    text: 'Con ghép từng khối theo thứ tự hình mẫu nhé!',
    file: 'audio/vi/house/order.wav',
    visualHint: 'Dãy hình mẫu cho biết khối nào đến lượt vào cửa.',
  },
  'house.again': {
    text: 'Con nhìn lại hình đang sáng nhé!',
    file: 'audio/vi/house/again.wav',
    visualHint: 'Ô đang sáng giúp bé biết nơi đặt khối tiếp theo.',
  },
  'house.win': {
    text: 'Các khối vừa khít rồi!',
    file: 'audio/vi/house/win.wav',
    visualHint: 'Ô cửa sáng lên khi bé ghép xong.',
  },
  'house.success': {
    text: 'Hình tròn vừa khít rồi!',
    file: 'audio/vi/house/success.wav',
    visualHint: 'Miếng tròn khớp vào ô cửa.',
  },
  'bridge.free': {
    text: 'Con chọn miếng gỗ để bắc cầu nhé!',
    file: 'audio/vi/bridge/free.wav',
    visualHint: 'Bé đưa miếng gỗ vào chỗ trống trên cầu.',
  },
  'bridge.pattern': {
    text: 'Con nhìn các hình rồi lát tiếp cây cầu nhé!',
    file: 'audio/vi/bridge/pattern.wav',
    visualHint: 'Các miếng gỗ đầu cầu cho thấy thứ tự cần lặp lại.',
  },
  'bridge.retry': {
    text: 'Con nhìn lại thứ tự các hình nhé!',
    file: 'audio/vi/bridge/retry.wav',
    visualHint: 'Chỗ trống trên cầu nhắc bé thử lại.',
  },
  'bridge.repair': {
    text: 'Con tìm miếng gỗ còn thiếu giữa cầu nhé!',
    file: 'audio/vi/bridge/repair.wav',
    visualHint: 'Ô trống xen giữa những miếng gỗ đã lát.',
  },
  'bridge.mirror': {
    text: 'Con lát hai bên cầu giống nhau như soi gương nhé!',
    file: 'audio/vi/bridge/mirror.wav',
    visualHint: 'Hai nửa cầu có thứ tự hình ngược nhau.',
  },
  'bridge.success': {
    text: 'Cầu xong rồi, mình qua suối thôi!',
    file: 'audio/vi/bridge/success.wav',
    visualHint: 'Bạn nhỏ đi qua cầu.',
  },
  'music.free': {
    text: 'Con chạm vào từng chiếc trống để nghe nhé!',
    file: 'audio/vi/music/free.wav',
    visualHint: 'Mặt trống sáng lên khi bé gõ.',
  },
  'music.echo': {
    text: 'Con nghe rồi gõ lại theo thứ tự nhé!',
    file: 'audio/vi/music/echo.wav',
    visualHint: 'Từng mặt trống sáng lên theo thứ tự.',
  },
  'music.retry': {
    text: 'Mình thử lại nhé!',
    file: 'audio/vi/music/retry.wav',
    visualHint: 'Bé xem lại thứ tự gõ trống.',
  },
  'music.reverse': {
    text: 'Con gõ ngược lại, từ tiếng cuối về tiếng đầu nhé!',
    file: 'audio/vi/music/reverse.wav',
    visualHint: 'Mũi tên chỉ hướng gõ từ phải sang trái.',
  },
  'music.success': {
    text: 'Con gõ đúng rồi!',
    file: 'audio/vi/music/success.wav',
    visualHint: 'Các bạn trống cùng mừng bé hoàn thành.',
  },
  'silk.intro': {
    text: 'Con chọn Tơ để cùng đi cứu bạn nhé!',
    file: 'audio/vi/silk/intro.wav',
    visualHint: 'Thỏ Tơ khoác áo choàng bên cạnh nút Chơi ngay.',
  },
  'silk.free': {
    text: 'Bắn tơ vào đèn lồng nhé!',
    file: 'audio/vi/silk/free.wav',
    visualHint: 'Ba đèn lồng treo trên suối.',
  },
  'silk.1': {
    text: 'Bắn tơ thắp một đèn nhé!',
    file: 'audio/vi/silk/1.wav',
    visualHint: 'Chọn một trong hai đèn lồng.',
  },
  'silk.2': {
    text: 'Bắn vào đèn để đu sang bên kia!',
    file: 'audio/vi/silk/2.wav',
    visualHint: 'Đường đu nối hai bờ.',
  },
  'silk.3': {
    text: 'Đu tới gần rồi kéo giỏ gà con!',
    file: 'audio/vi/silk/3.wav',
    visualHint: 'Ngắm đèn trước, rồi ngắm giỏ.',
  },
  'silk.4': {
    text: 'Đu qua sông bằng ba chiếc đèn!',
    file: 'audio/vi/silk/4.wav',
    visualHint: 'Các đèn sáng lần lượt theo tầm với.',
  },
  'silk.5': {
    text: 'Cứu cả hai bạn gà con nhé!',
    file: 'audio/vi/silk/5.wav',
    visualHint: 'Kéo giỏ gần nhất trước khi đu tiếp.',
  },
  'silk.6': {
    text: 'Cứu hai bạn chỉ với năm sợi tơ!',
    file: 'audio/vi/silk/6.wav',
    visualHint: 'Chọn đường đu sao cho còn đủ tơ kéo hai giỏ.',
  },
  'silk.trio': {
    text: 'Cứu ba bạn bằng sáu sợi tơ nhé!',
    file: 'audio/vi/silk/trio.wav',
    visualHint: 'Ba giỏ gà con và số tơ còn lại.',
  },
  'silk.locked': {
    text: 'Cần chìa khóa để mở cổng!',
    file: 'audio/vi/silk/locked.wav',
    visualHint: 'Cổng và giỏ có cùng dấu chìa khóa vàng.',
  },
  'silk.success': {
    text: 'Tuyệt lắm! Con làm được rồi!',
    file: 'audio/vi/silk/success.wav',
    visualHint: 'Tơ ăn mừng và nút chơi tiếp hiện ra.',
  },
  'scale.free': {
    text: 'Chọn giỏ để đặt lên cân hoặc lấy ra.',
    file: 'audio/vi/scale/free.wav',
    visualHint: 'Mũi tên trên từng giỏ chỉ đĩa cân tương ứng.',
  },
  'scale.1': {
    text: 'Chọn một giỏ cho cân bằng rồi rung chuông!',
    file: 'audio/vi/scale/1.wav',
    visualHint: 'Ghép một giỏ cùng số với giỏ bên phải.',
  },
  'scale.2': {
    text: 'Chọn hai giỏ cho cân bằng rồi rung chuông!',
    file: 'audio/vi/scale/2.wav',
    visualHint: 'Hai giỏ bên trái cần bằng một giỏ bên phải.',
  },
  'scale.3': {
    text: 'Ghép hai giỏ bằng tổng bên trái rồi rung chuông!',
    file: 'audio/vi/scale/3.wav',
    visualHint: 'Ghép hai giỏ mới bên phải.',
  },
  'scale.4': {
    text: 'Thêm giỏ còn thiếu rồi rung chuông!',
    file: 'audio/vi/scale/4.wav',
    visualHint: 'Bên phải đã có sẵn một giỏ.',
  },
  'scale.5': {
    text: 'Thêm mỗi bên một giỏ rồi rung chuông!',
    file: 'audio/vi/scale/5.wav',
    visualHint: 'Xem mũi tên để chọn một giỏ cho mỗi bên.',
  },
  'scale.6': {
    text: 'Tìm hai cách cân bằng. Rung chuông sau mỗi cặp!',
    file: 'audio/vi/scale/6.wav',
    visualHint: 'Phép tính đầu tiên hiện phía trên cân để bé tìm cặp khác.',
  },
  'scale.pairs': {
    text: 'Tìm ba cặp cân bằng. Chọn mỗi bên một giỏ rồi rung chuông!',
    file: 'audio/vi/scale/pairs.wav',
    visualHint: 'Mỗi cặp đúng hiện thành một phép tính phía trên cân.',
  },
  'scale.success': {
    text: 'Giỏi quá! Hai bên bằng nhau rồi!',
    file: 'audio/vi/scale/success.wav',
    visualHint: 'Hai đĩa ngang nhau, thỏ con vui mừng.',
  },
  'frog.free': {
    text: 'Chọn mũi tên để ếch nhảy nhé!',
    file: 'audio/vi/frog/free.wav',
    visualHint: 'Ếch nhảy ngay theo hướng mũi tên.',
  },
  'frog.1': {
    text: 'Xếp hai mũi tên đến hoa sen rồi chọn Đi!',
    file: 'audio/vi/frog/1.wav',
    visualHint: 'Ếch và hoa sen ở cùng một hàng.',
  },
  'frog.2': {
    text: 'Xếp đường rẽ tới hoa sen rồi chọn Đi!',
    file: 'audio/vi/frog/2.wav',
    visualHint: 'Đi ngang rồi lên trên.',
  },
  'frog.3': {
    text: 'Tránh chỗ trống rồi về hoa sen nhé!',
    file: 'audio/vi/frog/3.wav',
    visualHint: 'Chỉ nhảy vào nơi có lá sen.',
  },
  'frog.4': {
    text: 'Gom đom đóm rồi tới hoa sen!',
    file: 'audio/vi/frog/4.wav',
    visualHint: 'Đom đóm vàng ở phía trên đường đi.',
  },
  'frog.5': {
    text: 'Gom cả hai đom đóm rồi tới hoa sen!',
    file: 'audio/vi/frog/5.wav',
    visualHint: 'Đom đóm nằm phía trên và dưới đường đi.',
  },
  'frog.6': {
    text: 'Sửa đường đi để gom hai đom đóm rồi về hoa sen!',
    file: 'audio/vi/frog/6.wav',
    visualHint: 'Thử hàng mũi tên có sẵn và sửa bước bị sai.',
  },
  'frog.sink': {
    text: 'Gom hai đom đóm rồi về sen. Rời lá là lá chìm!',
    file: 'audio/vi/frog/sink.wav',
    visualHint: 'Lá đã rời chỉ còn gợn nước. Viền đỏ chỉ bước rơi. Có thể đổi cả đường đi.',
  },
  'frog.success': {
    text: 'Giỏi quá! Ếch con về nhà rồi!',
    file: 'audio/vi/frog/success.wav',
    visualHint: 'Ngôi sao sáng quanh hoa sen.',
  },
  'detective.free': {
    text: 'Chọn một bạn rồi hỏi Nova nhé!',
    file: 'audio/vi/detective/free.wav',
    visualHint: 'Viền vàng đánh dấu bạn đang được hỏi. Đổi bạn để nghe câu trả lời khác.',
  },
  'detective.ask': {
    text: 'Hỏi Nova để tìm bạn bí mật!',
    file: 'audio/vi/detective/ask.wav',
    visualHint: 'Chọn một thẻ có dấu hỏi. Mỗi thẻ hỏi về một đặc điểm.',
  },
  'detective.more': {
    text: 'Hỏi thêm một câu nhé!',
    file: 'audio/vi/detective/more.wav',
    visualHint: 'So sánh các bạn còn lại trước khi chọn thẻ.',
  },
  'detective.pick': {
    text: 'Chọn bạn còn lại nhé!',
    file: 'audio/vi/detective/pick.wav',
    visualHint: 'Chạm vào hình duy nhất còn ngửa.',
  },
  'detective.wrong': {
    text: 'Bạn này khớp rồi. Giữ lại nhé!',
    file: 'audio/vi/detective/wrong.wav',
    visualHint: 'Úp hình khác với manh mối vừa nghe.',
  },
  'detective.stuck': {
    text: 'Hết lượt hỏi. Lùi một câu nhé!',
    file: 'audio/vi/detective/stuck.wav',
    visualHint: 'Mũi tên cong trả lại một lượt hỏi và mở các hình vừa úp.',
  },
  'detective.same': {
    text: 'Chưa loại được bạn nào!',
    file: 'audio/vi/detective/same.wav',
    visualHint: 'Lùi lại hoặc chọn một đặc điểm khác nhau giữa các bạn.',
  },
  'detective.hint': {
    text: 'So sánh các bạn còn lại nhé!',
    file: 'audio/vi/detective/hint.wav',
    visualHint: 'Tìm điểm khác nhau giữa các hình.',
  },
  'detective.success': {
    text: 'Con tìm đúng bạn bí mật rồi!',
    file: 'audio/vi/detective/success.wav',
    visualHint: 'Bạn bí mật tỏa sáng.',
  },
  'detective.bridge': {
    text: 'Bạn ấy đứng trên cầu không?',
    file: 'audio/vi/detective/bridge.wav',
    visualHint: 'Nhìn hình trên thẻ câu hỏi.',
  },
  'detective.bridgeYes': {
    text: 'Có, bạn đứng trên cầu!',
    file: 'audio/vi/detective/bridgeYes.wav',
    visualHint: 'Giữ các bạn có đặc điểm trên thẻ.',
  },
  'detective.bridgeNo': {
    text: 'Không, bạn đứng trên thảm!',
    file: 'audio/vi/detective/bridgeNo.wav',
    visualHint: 'Giữ các bạn không có đặc điểm trên thẻ.',
  },
  'detective.bell': {
    text: 'Bạn ấy có chuông không?',
    file: 'audio/vi/detective/bell.wav',
    visualHint: 'Nhìn hình trên thẻ câu hỏi.',
  },
  'detective.bellYes': {
    text: 'Có chuông!',
    file: 'audio/vi/detective/bellYes.wav',
    visualHint: 'Giữ các bạn có đặc điểm trên thẻ.',
  },
  'detective.bellNo': {
    text: 'Không có chuông!',
    file: 'audio/vi/detective/bellNo.wav',
    visualHint: 'Giữ các bạn không có đặc điểm trên thẻ.',
  },
  'detective.leaf': {
    text: 'Bạn ấy đội lá không?',
    file: 'audio/vi/detective/leaf.wav',
    visualHint: 'Nhìn hình trên thẻ câu hỏi.',
  },
  'detective.leafYes': {
    text: 'Có, bạn đội lá!',
    file: 'audio/vi/detective/leafYes.wav',
    visualHint: 'Giữ các bạn có đặc điểm trên thẻ.',
  },
  'detective.leafNo': {
    text: 'Không, bạn đội hoa!',
    file: 'audio/vi/detective/leafNo.wav',
    visualHint: 'Giữ các bạn không có đặc điểm trên thẻ.',
  },
  'detective.frog': {
    text: 'Bạn ấy là ếch phải không?',
    file: 'audio/vi/detective/frog.wav',
    visualHint: 'Nhìn hình trên thẻ câu hỏi.',
  },
  'detective.frogYes': {
    text: 'Đúng là ếch!',
    file: 'audio/vi/detective/frogYes.wav',
    visualHint: 'Giữ các bạn có đặc điểm trên thẻ.',
  },
  'detective.frogNo': {
    text: 'Không phải ếch!',
    file: 'audio/vi/detective/frogNo.wav',
    visualHint: 'Giữ các bạn không có đặc điểm trên thẻ.',
  },
  'detective.hide': {
    text: 'Úp những hình không khớp nhé!',
    file: 'audio/vi/detective/hide.wav',
    visualHint: 'So từng hình với câu trả lời vừa nghe.',
  },
  'detective.back': {
    text: 'Chưa loại được ai. Lùi một câu nhé!',
    file: 'audio/vi/detective/back.wav',
    visualHint: 'Mũi tên cong trả lại lượt hỏi.',
  },
  'detective.earlier': {
    text: 'Thử lùi thêm để so sánh các bạn nhé!',
    file: 'audio/vi/detective/earlier.wav',
    visualHint: 'Lùi từng câu rồi thử một đặc điểm khác.',
  },
  'rail.free': {
    text: 'Xoay đường ray rồi thả bi nhé!',
    file: 'audio/vi/rail/free.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.1': {
    text: 'Xoay thanh ray để bi vào giỏ!',
    file: 'audio/vi/rail/1.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.2': {
    text: 'Nối khúc cua xuống hàng dưới!',
    file: 'audio/vi/rail/2.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.3': {
    text: 'Đưa bi lên giỏ phía trên!',
    file: 'audio/vi/rail/3.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.4': {
    text: 'Lăn qua ngôi sao rồi vào giỏ!',
    file: 'audio/vi/rail/4.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.5': {
    text: 'Đưa bi qua sao ở hàng dưới!',
    file: 'audio/vi/rail/5.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.6': {
    text: 'Gom cả hai sao rồi về giỏ!',
    file: 'audio/vi/rail/6.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.gap': {
    text: 'Ray chưa nối. Con sửa chỗ bi dừng nhé!',
    file: 'audio/vi/rail/gap.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.miss': {
    text: 'Còn thiếu sao. Thử đường khác nhé!',
    file: 'audio/vi/rail/miss.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'rail.success': {
    text: 'Viên bi vào giỏ rồi!',
    file: 'audio/vi/rail/success.wav',
    visualHint: 'Xoay các ô sáng. Đinh tán đánh dấu ray cố định.',
  },
  'words.free': {
    text: 'Chạm vào tranh để nghe tên nhé!',
    file: 'audio/vi/words/free.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.1': {
    text: 'Ghép tên trong tranh theo mẫu nhé!',
    file: 'audio/vi/words/1.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.2': {
    text: 'Nghe rồi ghép tên trong tranh!',
    file: 'audio/vi/words/2.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.3': {
    text: 'Tìm chữ đúng. Có một chữ thừa!',
    file: 'audio/vi/words/3.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.4': {
    text: 'Nhìn kỹ dấu trên từng chữ nhé!',
    file: 'audio/vi/words/4.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.5': {
    text: 'Chọn chữ để ghép đúng tên!',
    file: 'audio/vi/words/5.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.6': {
    text: 'Ghép tên hai tranh từ trái sang phải!',
    file: 'audio/vi/words/6.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.short': {
    text: 'Còn ô trống. Con chọn thêm chữ nhé!',
    file: 'audio/vi/words/short.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.wrong': {
    text: 'Chưa khớp. Nghe tên rồi thử lại nhé!',
    file: 'audio/vi/words/wrong.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.success': {
    text: 'Con ghép đúng rồi!',
    file: 'audio/vi/words/success.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_leaf': {
    text: 'Đây là từ “lá”.',
    file: 'audio/vi/words/name_leaf.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_chick': {
    text: 'Đây là từ “gà”.',
    file: 'audio/vi/words/name_chick.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_duck': {
    text: 'Đây là từ “vịt”.',
    file: 'audio/vi/words/name_duck.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_frog': {
    text: 'Đây là từ “ếch”.',
    file: 'audio/vi/words/name_frog.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_bong': {
    text: 'Đây là từ “thỏ”.',
    file: 'audio/vi/words/name_bong.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_lotus': {
    text: 'Đây là từ “sen”.',
    file: 'audio/vi/words/name_lotus.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_buffalo': {
    text: 'Đây là từ “trâu”.',
    file: 'audio/vi/words/name_buffalo.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_bell': {
    text: 'Đây là từ “chuông”.',
    file: 'audio/vi/words/name_bell.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_basket': {
    text: 'Đây là từ “giỏ”.',
    file: 'audio/vi/words/name_basket.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'words.name_house': {
    text: 'Đây là từ “nhà”.',
    file: 'audio/vi/words/name_house.wav',
    visualHint: 'Chạm tranh để nghe tên. Chọn chữ theo thứ tự từ trái sang phải.',
  },
  'garden.free': {
    text: 'Chọn đám mây để tưới cây nhé!',
    file: 'audio/vi/garden/free.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.1': {
    text: 'Tưới một hàng có giọt trống nhé!',
    file: 'audio/vi/garden/1.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.2': {
    text: 'Tưới một hàng và một cột!',
    file: 'audio/vi/garden/2.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.3': {
    text: 'Có hàng cần tưới hai lần!',
    file: 'audio/vi/garden/3.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.4': {
    text: 'Đếm giọt ở nơi hai luống gặp nhau!',
    file: 'audio/vi/garden/4.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.5': {
    text: 'Tưới đủ giọt cho từng cây!',
    file: 'audio/vi/garden/5.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.6': {
    text: 'Giúp cả vườn nở hoa nhé!',
    file: 'audio/vi/garden/6.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.over': {
    text: 'Thừa nước rồi. Bấm lùi nhé!',
    file: 'audio/vi/garden/over.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'garden.success': {
    text: 'Cả vườn nở hoa rồi!',
    file: 'audio/vi/garden/success.wav',
    visualHint: 'Mây bên trái tưới hàng ngang. Mây phía trên tưới cột dọc.',
  },
  'tiny.chicken_meet': {
    text: 'Con gà, ò ó o!',
    file: 'audio/vi/tiny/chicken_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.chicken_where': {
    text: 'Con gà đâu?',
    file: 'audio/vi/tiny/chicken_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.chicken_peek': {
    text: 'Ú òa! Con gà, ò ó o!',
    file: 'audio/vi/tiny/chicken_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.chicken_found': {
    text: 'Đây rồi! Con gà, ò ó o!',
    file: 'audio/vi/tiny/chicken_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.duck_meet': {
    text: 'Con vịt, cạp cạp!',
    file: 'audio/vi/tiny/duck_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.duck_where': {
    text: 'Con vịt đâu?',
    file: 'audio/vi/tiny/duck_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.duck_peek': {
    text: 'Ú òa! Con vịt, cạp cạp!',
    file: 'audio/vi/tiny/duck_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.duck_found': {
    text: 'Đây rồi! Con vịt, cạp cạp!',
    file: 'audio/vi/tiny/duck_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.cow_meet': {
    text: 'Con bò, ò ò!',
    file: 'audio/vi/tiny/cow_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.cow_where': {
    text: 'Con bò đâu?',
    file: 'audio/vi/tiny/cow_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.cow_peek': {
    text: 'Ú òa! Con bò, ò ò!',
    file: 'audio/vi/tiny/cow_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.cow_found': {
    text: 'Đây rồi! Con bò, ò ò!',
    file: 'audio/vi/tiny/cow_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.pig_meet': {
    text: 'Con lợn, ụt ịt!',
    file: 'audio/vi/tiny/pig_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.pig_where': {
    text: 'Con lợn đâu?',
    file: 'audio/vi/tiny/pig_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.pig_peek': {
    text: 'Ú òa! Con lợn, ụt ịt!',
    file: 'audio/vi/tiny/pig_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.pig_found': {
    text: 'Đây rồi! Con lợn, ụt ịt!',
    file: 'audio/vi/tiny/pig_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.fish_meet': {
    text: 'Con cá, bơi bơi!',
    file: 'audio/vi/tiny/fish_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.fish_where': {
    text: 'Con cá đâu?',
    file: 'audio/vi/tiny/fish_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.fish_peek': {
    text: 'Ú òa! Con cá, bơi bơi!',
    file: 'audio/vi/tiny/fish_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.fish_found': {
    text: 'Đây rồi! Con cá, bơi bơi!',
    file: 'audio/vi/tiny/fish_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.shark_meet': {
    text: 'Cá mập, bơi nhanh nhanh!',
    file: 'audio/vi/tiny/shark_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.shark_where': {
    text: 'Cá mập đâu?',
    file: 'audio/vi/tiny/shark_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.shark_peek': {
    text: 'Ú òa! Cá mập, bơi nhanh nhanh!',
    file: 'audio/vi/tiny/shark_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.shark_found': {
    text: 'Đây rồi! Cá mập, bơi nhanh nhanh!',
    file: 'audio/vi/tiny/shark_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.crab_meet': {
    text: 'Con cua, bò ngang!',
    file: 'audio/vi/tiny/crab_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.crab_where': {
    text: 'Con cua đâu?',
    file: 'audio/vi/tiny/crab_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.crab_peek': {
    text: 'Ú òa! Con cua, bò ngang!',
    file: 'audio/vi/tiny/crab_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.crab_found': {
    text: 'Đây rồi! Con cua, bò ngang!',
    file: 'audio/vi/tiny/crab_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.turtle_meet': {
    text: 'Con rùa, bò chậm chậm.',
    file: 'audio/vi/tiny/turtle_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.turtle_where': {
    text: 'Con rùa đâu?',
    file: 'audio/vi/tiny/turtle_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.turtle_peek': {
    text: 'Ú òa! Con rùa, bò chậm chậm.',
    file: 'audio/vi/tiny/turtle_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.turtle_found': {
    text: 'Đây rồi! Con rùa, bò chậm chậm.',
    file: 'audio/vi/tiny/turtle_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.dog_meet': {
    text: 'Con chó, gâu gâu!',
    file: 'audio/vi/tiny/dog_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.dog_where': {
    text: 'Con chó đâu?',
    file: 'audio/vi/tiny/dog_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.dog_peek': {
    text: 'Ú òa! Con chó, gâu gâu!',
    file: 'audio/vi/tiny/dog_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.dog_found': {
    text: 'Đây rồi! Con chó, gâu gâu!',
    file: 'audio/vi/tiny/dog_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.cat_meet': {
    text: 'Con mèo, meo meo!',
    file: 'audio/vi/tiny/cat_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.cat_where': {
    text: 'Con mèo đâu?',
    file: 'audio/vi/tiny/cat_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.cat_peek': {
    text: 'Ú òa! Con mèo, meo meo!',
    file: 'audio/vi/tiny/cat_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.cat_found': {
    text: 'Đây rồi! Con mèo, meo meo!',
    file: 'audio/vi/tiny/cat_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.rabbit_meet': {
    text: 'Con thỏ, nhảy nhảy!',
    file: 'audio/vi/tiny/rabbit_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.rabbit_where': {
    text: 'Con thỏ đâu?',
    file: 'audio/vi/tiny/rabbit_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.rabbit_peek': {
    text: 'Ú òa! Con thỏ, nhảy nhảy!',
    file: 'audio/vi/tiny/rabbit_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.rabbit_found': {
    text: 'Đây rồi! Con thỏ, nhảy nhảy!',
    file: 'audio/vi/tiny/rabbit_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.buffalo_meet': {
    text: 'Con trâu, nghé ọ!',
    file: 'audio/vi/tiny/buffalo_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.buffalo_where': {
    text: 'Con trâu đâu?',
    file: 'audio/vi/tiny/buffalo_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.buffalo_peek': {
    text: 'Ú òa! Con trâu, nghé ọ!',
    file: 'audio/vi/tiny/buffalo_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.buffalo_found': {
    text: 'Đây rồi! Con trâu, nghé ọ!',
    file: 'audio/vi/tiny/buffalo_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.horse_meet': {
    text: 'Con ngựa, hí hí!',
    file: 'audio/vi/tiny/horse_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.horse_where': {
    text: 'Con ngựa đâu?',
    file: 'audio/vi/tiny/horse_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.horse_peek': {
    text: 'Ú òa! Con ngựa, hí hí!',
    file: 'audio/vi/tiny/horse_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.horse_found': {
    text: 'Đây rồi! Con ngựa, hí hí!',
    file: 'audio/vi/tiny/horse_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.goat_meet': {
    text: 'Con dê, be be!',
    file: 'audio/vi/tiny/goat_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.goat_where': {
    text: 'Con dê đâu?',
    file: 'audio/vi/tiny/goat_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.goat_peek': {
    text: 'Ú òa! Con dê, be be!',
    file: 'audio/vi/tiny/goat_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.goat_found': {
    text: 'Đây rồi! Con dê, be be!',
    file: 'audio/vi/tiny/goat_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.bird_meet': {
    text: 'Con chim, chíp chíp!',
    file: 'audio/vi/tiny/bird_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.bird_where': {
    text: 'Con chim đâu?',
    file: 'audio/vi/tiny/bird_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.bird_peek': {
    text: 'Ú òa! Con chim, chíp chíp!',
    file: 'audio/vi/tiny/bird_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.bird_found': {
    text: 'Đây rồi! Con chim, chíp chíp!',
    file: 'audio/vi/tiny/bird_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.elephant_meet': {
    text: 'Con voi, vòi dài dài!',
    file: 'audio/vi/tiny/elephant_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.elephant_where': {
    text: 'Con voi đâu?',
    file: 'audio/vi/tiny/elephant_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.elephant_peek': {
    text: 'Ú òa! Con voi, vòi dài dài!',
    file: 'audio/vi/tiny/elephant_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.elephant_found': {
    text: 'Đây rồi! Con voi, vòi dài dài!',
    file: 'audio/vi/tiny/elephant_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.monkey_meet': {
    text: 'Con khỉ, khẹc khẹc!',
    file: 'audio/vi/tiny/monkey_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.monkey_where': {
    text: 'Con khỉ đâu?',
    file: 'audio/vi/tiny/monkey_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.monkey_peek': {
    text: 'Ú òa! Con khỉ, khẹc khẹc!',
    file: 'audio/vi/tiny/monkey_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.monkey_found': {
    text: 'Đây rồi! Con khỉ, khẹc khẹc!',
    file: 'audio/vi/tiny/monkey_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.tiger_meet': {
    text: 'Con hổ, gừ gừ!',
    file: 'audio/vi/tiny/tiger_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.tiger_where': {
    text: 'Con hổ đâu?',
    file: 'audio/vi/tiny/tiger_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.tiger_peek': {
    text: 'Ú òa! Con hổ, gừ gừ!',
    file: 'audio/vi/tiny/tiger_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.tiger_found': {
    text: 'Đây rồi! Con hổ, gừ gừ!',
    file: 'audio/vi/tiny/tiger_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.bear_meet': {
    text: 'Con gấu, lắc lư!',
    file: 'audio/vi/tiny/bear_meet.wav',
    visualHint: 'Bạn thú nhảy lên khi bé chạm. Ba mẹ nói theo tiếng kêu.',
  },
  'tiny.bear_where': {
    text: 'Con gấu đâu?',
    file: 'audio/vi/tiny/bear_where.wav',
    visualHint: 'Nova hỏi. Bạn thú được hỏi khẽ đung đưa nếu bé chưa tìm thấy.',
  },
  'tiny.bear_peek': {
    text: 'Ú òa! Con gấu, lắc lư!',
    file: 'audio/vi/tiny/bear_peek.wav',
    visualHint: 'Đồ che rung lên, một bạn thú nhảy ra.',
  },
  'tiny.bear_found': {
    text: 'Đây rồi! Con gấu, lắc lư!',
    file: 'audio/vi/tiny/bear_found.wav',
    visualHint: 'Bạn thú được hỏi nhảy cao.',
  },
  'tiny.peekaboo_intro': {
    text: 'Ai đang trốn đấy? Con chạm thử nhé!',
    file: 'audio/vi/tiny/peekaboo_intro.wav',
    visualHint: 'Ba chỗ trốn lớn trên bãi cỏ.',
  },
  'tiny.sounds_intro': {
    text: 'Con chạm vào các bạn để nghe các bạn kêu nhé!',
    file: 'audio/vi/tiny/sounds_intro.wav',
    visualHint: 'Các bạn thú đứng trên bãi cỏ.',
  },
  'tiny.peekaboo_bye': {
    text: 'Con lấy khăn ú òa với mẹ nhé!',
    file: 'audio/vi/tiny/peekaboo_bye.wav',
    visualHint: 'Nova vẫy tay. Màn hình nghỉ.',
  },
  'tiny.sounds_bye': {
    text: 'Mình đi tìm các bạn thật nhé!',
    file: 'audio/vi/tiny/sounds_bye.wav',
    visualHint: 'Nova vẫy tay. Màn hình nghỉ.',
  },
}
