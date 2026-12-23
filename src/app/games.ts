import { bridge } from '../games/bridge'
import { bubbles } from '../games/bubbles'
import { house } from '../games/house'
import { music } from '../games/music'
import { picnic } from '../games/picnic'

export const firstGame = { ...picnic, title: 'Bữa tiệc thỏ con' }
export const toys = [
  {
    ...bubbles, invitationOnly: true, title: 'Bong bóng sắc màu', task: 'count', detail: 'Dừng lại sau hai quả',
    tip: { title: 'Vỗ tay cùng con', text: 'Ba mẹ vỗ tay hai lần. Mời bé làm theo, rồi đổi lượt để bé dẫn nhịp.' },
  },
  {
    ...house, invitationOnly: true, title: 'Ngôi nhà hình khối', task: 'circle', detail: 'Tìm hình tròn giữa các khối',
    tip: { title: 'Tìm hình tròn trong phòng', text: 'Mời bé tìm đồ vật hình tròn trong phòng rồi dùng ngón tay vẽ theo đường viền.' },
  },
  {
    ...bridge, title: 'Cây cầu sắc màu', task: 'pattern',
    detail: 'Nối tiếp mẫu màu trên cầu',
    tip: { title: 'Xếp hàng theo mẫu', text: 'Ba mẹ xếp đồ vật theo màu: đỏ, xanh, đỏ, xanh. Mời bé chọn món tiếp theo, rồi để bé tự tạo mẫu mới.' },
  },
  {
    ...music, title: 'Dàn nhạc tí hon', task: 'echo',
    detail: 'Nghe rồi gõ lại giai điệu',
    tip: { title: 'Gõ nhịp cùng con', text: 'Ba mẹ gõ nhẹ lên bàn: chậm, chậm, nhanh. Mời bé gõ lại giống hệt, rồi đổi lượt để bé ra nhịp.' },
  },
]
export const games = [firstGame, ...toys]
