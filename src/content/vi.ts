import type { CueSource } from './catalog'

/**
 * Lời thoại tiếng Việt cho phần chung và trò Bữa tiệc thỏ con.
 * Văn bản lấy nguyên văn từ kịch bản đã duyệt; âm thanh là từng câu
 * ghi trọn trong public/audio/vi, không ghép từ lẻ.
 */
export const cues: Record<string, CueSource> = {
  'common.intro': {
    text: 'Mình là Nô Va. Con chọn bạn Bông để cùng chơi nhé!',
    file: 'audio/vi/common/intro.wav',
    visualHint: 'Nô Va vẫy tay ở giữa màn hình, cạnh nút chân dung bạn Bông.',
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
  'picnic.demo': {
    text: 'Con mang cà rốt đến đĩa của Bông nhé.',
    file: 'audio/vi/picnic/demo.wav',
    visualHint: 'Mũi tay theo củ cà rốt rời giỏ, trôi đến đĩa của Bông rồi đặt xuống.',
  },
  'picnic.bell': {
    text: 'Con rung chuông để mời các bạn ăn nhé!',
    file: 'audio/vi/picnic/bell.wav',
    visualHint: 'Nô Va rung chiếc chuông trên bàn, ba vòng sáng lan ra quanh chuông.',
  },
  'picnic.pair': {
    text: 'Mỗi bạn một củ nhé!',
    file: 'audio/vi/picnic/pair.wav',
    visualHint: 'Hai đĩa sáng lần lượt, mỗi đĩa nhận đúng một củ cà rốt.',
  },
  'picnic.spare': {
    text: 'Mỗi bạn một củ. Cà rốt còn thừa, con để trong giỏ nhé!',
    file: 'audio/vi/picnic/spare.wav',
    visualHint: 'Ba đĩa sáng từng cái, củ còn thừa trôi trở về giỏ ở góc bàn.',
  },
  'picnic.share': {
    text: 'Chia hết bốn củ để hai bạn có phần bằng nhau nhé.',
    file: 'audio/vi/picnic/share.wav',
    visualHint: 'Bốn củ chia đều vào hai đĩa, mỗi đĩa sáng lên với hai củ.',
  },
  'picnic.retry': {
    text: 'Con thử nhìn lại các đĩa nhé!',
    file: 'audio/vi/picnic/retry.wav',
    visualHint: 'Các đĩa nhấp nháy nhẹ, Nô Va nghiêng đầu nhìn sang đĩa còn trống.',
  },
  'picnic.success': {
    text: 'Cảm ơn con! Mời các bạn cùng ăn nào!',
    file: 'audio/vi/picnic/success.wav',
    visualHint: 'Các bạn mỉm cười ăn cà rốt, hoa và sao nhỏ nở quanh bàn tiệc.',
  },
  'picnic.hint': {
    text: 'Con cùng xem Nô Va làm nhé!',
    file: 'audio/vi/picnic/hint.wav',
    visualHint: 'Nô Va làm mẫu chậm: bế cà rốt, đưa qua đĩa rồi buông tay.',
  },
}
