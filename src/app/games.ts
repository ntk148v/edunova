import { bubbles } from '../games/bubbles'
import { house } from '../games/house'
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
]
export const games = [firstGame, ...toys]
