import { sceneAssets } from '../games/art'
import type { Game } from '../runtime/contract'
import { detective } from '../games/detective'
import { scale } from '../games/scale'
import { frog } from '../games/frog'
import { silk } from '../games/silk'
import { bridge } from '../games/bridge'
import { bubbles } from '../games/bubbles'
import { house } from '../games/house'
import { music } from '../games/music'
import { picnic, pilotPicnic } from '../games/picnic'

/** Age groups. Kept in memory only, never stored. */
export type Age = 'tiny' | 'young' | 'older'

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

export const silkGame = {
  ...silk, title: 'Biệt đội Tơ', task: 'rescue', detail: 'Chọn đường đu dây và kéo giỏ cứu bạn',
  tip: {
    title: 'Tìm đường cứu bạn',
    text: 'Đặt vài chiếc gối làm đảo và hai bạn thú bông làm khách chờ đón. Con thử tìm đường đi qua ít đảo nhất để đón cả hai nhé!',
  },
}
export const detectiveGame = {
  ...detective, title: 'Thám tử Nova', task: 'deduce', detail: 'Đặt câu hỏi và loại dần các hình theo manh mối',
  tip: {
    title: 'Đoán đồ vật bí mật',
    text: 'Bày bốn món đồ quen thuộc. Ba mẹ chọn thầm một món. Con hỏi từng câu có hoặc không rồi cất những món không khớp. Đổi vai cho con chọn đồ.',
  },
}
const workshop = (id: string, title: string, task: string, skill: string, detail: string,
  tip: { title: string; text: string }, load: Game['load'], extra: string[] = []) => ({
  id, title, task, detail, tip, load, invitationOnly: true,
  skills: [skill], locales: ['vi'], assets: [...sceneAssets, ...extra],
  inputs: ['pointer', 'touch', 'hand'] as Game['inputs'],
})

export const railGame = workshop('rail', 'Kỹ sư nhí', 'roll', 'engineering', 'Xoay ray để đưa viên bi qua sao vào giỏ', {
    title: 'Nối đường đi', text: 'Vẽ từng đoạn đường thẳng hoặc cong trên các mảnh giấy. Mời con xoay giấy để nối thành đường từ nhà đến trường.',
  }, async () => (await import('../games/rail/scene')).createRail)
export const wordsGame = workshop('words', 'Đảo chữ bí mật', 'spell', 'literacy', 'Ghép chữ có dấu theo tên tranh', {
    title: 'Ghép tên đồ vật', text: 'Viết mỗi chữ trong từ “lá” lên một tờ giấy. Đổi chỗ hai chữ rồi mời con ghép lại. Thử thêm một chữ thừa.',
  }, async () => (await import('../games/words/scene')).createWords, ['art/frog/leaf.webp', 'art/frog/lotus.webp', 'art/frog/frog.webp'])
export const gardenGame = workshop('garden', 'Hạt mầm thức giấc', 'water', 'reasoning', 'Tính số giọt khi tưới theo hàng và cột', {
    title: 'Vườn trên giấy', text: 'Vẽ bốn cây thành hai hàng. Khi con chọn một hàng hoặc cột, vẽ một giọt cho mỗi cây trên luống. Cây nào nhận được hai giọt?',
  }, async () => (await import('../games/garden/scene')).createGarden, ['art/frog/lotus.webp'])

export const adventures = [
  silkGame,
  {
    ...scale, title: 'Cân bằng cà rốt', task: 'balance', detail: 'Ghép các nhóm cà rốt có tổng bằng nhau',
    tip: {
      title: 'Chia hạt thành hai nhóm',
      text: 'Lấy tám hạt đậu. Mời con chia vào hai chiếc bát, đếm từng bát rồi tìm một cách chia khác vẫn được tám hạt.',
    },
  },
  {
    ...frog, title: 'Ếch con tìm đường', task: 'code', detail: 'Xếp lệnh, thử đường đi và sửa từng bước',
    tip: {
      title: 'Dẫn đường cho ếch',
      text: 'Xếp vài tờ giấy làm lá sen. Ba mẹ làm ếch, con đọc từng lệnh đi lên, xuống, trái hoặc phải. Cả nhà đổi vai và thử sửa một lệnh đi lạc.',
    },
  },
  detectiveGame,
  railGame,
  wordsGame,
  gardenGame,
]
