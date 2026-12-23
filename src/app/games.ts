import { silk } from '../games/silk'
import { bridge } from '../games/bridge'
import { bubbles } from '../games/bubbles'
import { house } from '../games/house'
import { music } from '../games/music'
import { picnic, pilotPicnic } from '../games/picnic'

export const firstGame = {
  // Like the toys: free play first, six levels, and leaving mid-round records nothing.
  ...picnic, invitationOnly: true, title: 'Bữa tiệc thỏ con',
  // Any finished pair, spare or share round earns the picnic's one star.
  task: ['pair', 'spare', 'share'] as readonly string[],
  tip: {
    title: 'Phát khăn cho thú bông',
    text: 'Ba mẹ lấy ba bạn thú bông và bốn chiếc khăn. Mời bé phát cho mỗi bạn một chiếc, rồi hỏi “Con thấy bạn nào còn thiếu không?”',
  },
}
/** Same id and title as the picnic, with the original pilot scene and scoring. */
export const pilotGame = { ...firstGame, invitationOnly: false, load: pilotPicnic.load }
export const toys = [
  {
    ...bubbles, invitationOnly: true, title: 'Bong bóng sắc màu', task: 'count', detail: 'Đếm và chọc bóng theo mẫu',
    tip: { title: 'Vỗ tay cùng con', text: 'Ba mẹ vỗ tay hai lần. Mời bé làm theo, rồi đổi lượt để bé dẫn nhịp.' },
  },
  {
    ...house, invitationOnly: true, title: 'Ngôi nhà hình khối', task: 'circle', detail: 'Ghép khối theo hình và thứ tự',
    tip: { title: 'Tìm hình tròn trong phòng', text: 'Mời bé tìm đồ vật hình tròn trong phòng rồi dùng ngón tay vẽ theo đường viền.' },
  },
  {
    ...bridge, title: 'Cây cầu sắc màu', task: 'pattern',
    detail: 'Lát tiếp, sửa cầu và ghép đối xứng',
    tip: { title: 'Xếp hàng theo mẫu', text: 'Ba mẹ xếp đồ vật theo màu: đỏ, xanh, đỏ, xanh. Mời bé chọn món tiếp theo, rồi để bé tự tạo mẫu mới.' },
  },
  {
    ...music, title: 'Dàn nhạc tí hon', task: 'echo',
    detail: 'Gõ lại theo thứ tự xuôi và ngược',
    tip: { title: 'Gõ nhịp cùng con', text: 'Ba mẹ gõ nhẹ lên bàn: chậm, chậm, nhanh. Mời bé gõ lại giống hệt, rồi đổi lượt để bé ra nhịp.' },
  },
]
export const games = [firstGame, ...toys]

export const adventure = {
  ...silk, title: 'Biệt đội Tơ', task: 'rescue', detail: 'Chọn đường đu dây và kéo giỏ cứu bạn',
  tip: {
    title: 'Tìm đường cứu bạn',
    text: 'Đặt vài chiếc gối làm đảo và hai bạn thú bông làm khách chờ đón. Con thử tìm đường đi qua ít đảo nhất để đón cả hai nhé!',
  },
}
export const adventures = [adventure]
