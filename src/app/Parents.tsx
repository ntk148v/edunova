import { useRef, useState } from 'react'
import { adventures, firstGame, games, toys, type Age } from './games'
import { tinyGames } from './tinyGames'
import type { Progress, Settings } from '../learning/store'
import type { Outcome } from '../runtime/contract'
import { asset } from '../runtime/registry'
import './parents.css'

const pilotActivities = [
  { task: 'pair', title: 'Mỗi bạn một củ', detail: 'Hai bạn, hai củ cà rốt' },
  { task: 'spare', title: 'Để lại một củ trong giỏ', detail: 'Ba bạn, bốn củ cà rốt' },
  { task: 'share', title: 'Chia đều cho hai bạn', detail: 'Mỗi bạn nhận hai củ cà rốt' },
]

// The six picnic levels share these three tasks.
const activities = [
  { task: 'pair', title: 'Mỗi bạn một củ', detail: 'Hai hoặc ba bạn, vừa đủ cà rốt' },
  { task: 'spare', title: 'Để lại một củ trong giỏ', detail: 'Ba bạn, bốn củ, thừa một củ' },
  { task: 'share', title: 'Mỗi bạn hai củ', detail: 'Hai hoặc ba bạn, có màn thừa một củ' },
]

const outcomes: Record<Outcome, string> = {
  independent: 'Tự làm',
  helped: 'Làm sau gợi ý',
  incomplete: 'Chưa hoàn thành',
}

type Tip = typeof firstGame.tip

interface TipProps {
  dismiss?: () => void
  /** One activity per game, played together away from the screen. */
  tips?: readonly Tip[]
}

export function FamilyTip({ dismiss, tips = [firstGame.tip] }: TipProps) {
  return (
    <aside className="family-tip" aria-label="Chơi cùng con ngoài màn hình">
      <span className="nova-sprite" aria-hidden="true"
        style={{ backgroundImage: `url(${asset('art/picnic/sheet.png')})` }} />
      <div>
        {tips.map(tip => (
          <section key={tip.title}>
            <h2>{tip.title}</h2>
            <p>{tip.text}</p>
          </section>
        ))}
      </div>
      {dismiss && (
        <button type="button" aria-label="Đóng gợi ý" onClick={dismiss}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5" /></svg>
        </button>
      )}
    </aside>
  )
}

interface Props {
  age?: Age
  expanded?: boolean
  progress: Progress
  settings: Settings
  configure: (settings: Partial<Settings>) => void
  reset: () => boolean
  back: () => void
}

export function Parents({ age, expanded, progress, settings, configure, reset, back }: Props) {
  const older = age === 'older'
  const confirmation = useRef<HTMLDialogElement>(null)
  const [cleared, setCleared] = useState<boolean>()
  const extra = adventures.filter(game => expanded && (older || progress.latest(game.id, game.task)))
  const volume = Math.round(100 * settings.volume)

  return (
    <main className="parents" style={{ backgroundImage: `url(${asset('art/common/valley.png')})` }}>
      <div className="parents-book">
        <header>
          <button type="button" onClick={back}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m8-8-8 8 8 8" /></svg>
            Quay lại
          </button>
          <h1>Góc phụ huynh</h1>
          <img src={asset('art/common/bong.png')} alt="" />
        </header>
        <div className="parents-page">
          <div className="parents-columns">
            <section>
              <h2>{expanded ? 'Hoạt động của bé' : 'Bữa tiệc thỏ con'}</h2>
              <p>{expanded
                ? 'Kết quả gần nhất của từng hoạt động trên thiết bị này. Khi bé dừng giữa lượt chơi lại, kết quả đã hoàn thành trước đó vẫn được giữ. Cả nhà dùng chung một tiến trình trong trình duyệt.'
                : 'Kết quả gần nhất của từng hoạt động trên thiết bị này. Cả nhà dùng chung một tiến trình trong trình duyệt.'}</p>
              <dl>
                {[...(expanded ? activities : pilotActivities).map(item => ({ ...item, id: 'picnic' })), ...(expanded ? toys : []), ...extra].map(({ id, task, title, detail }) => {
                  const result = progress.latest(id, task)
                  return (
                    <div key={task}>
                      <dt><strong>{title}</strong>{detail}</dt>
                      <dd>{result ? outcomes[result.outcome] : 'Chưa chơi'}</dd>
                    </div>
                  )
                })}
              </dl>
            </section>
            <section className="parents-options">
              <h2>Cài đặt</h2>
              <label htmlFor="volume">Âm lượng <span aria-hidden="true">{volume}%</span></label>
              <input id="volume" type="range" min="0" max="100" value={volume}
                aria-valuetext={`${volume}%`}
                onChange={event => configure({ volume: event.target.valueAsNumber / 100 })} />
              <label>
                Chế độ gia đình
                <input type="checkbox" checked={settings.family} aria-describedby="family-detail"
                  onChange={event => configure({ family: event.target.checked })} />
              </label>
              <p id="family-detail">Phóng to vùng chạm khi cả nhà chơi trên màn hình lớn.</p>
              <button type="button" className="parents-delete" onClick={() => confirmation.current?.showModal()}>
                Xóa tiến trình
              </button>
              {cleared === true && <p role="status">Đã xóa tiến trình và đặt lại cài đặt.</p>}
              {cleared === false && <p role="alert">Không thể xác nhận đã xóa. Dữ liệu cũ có thể vẫn còn trong trình duyệt.</p>}
              {!progress.persistent && <p role="alert">Trình duyệt không lưu được thay đổi. Cả nhà vẫn có thể chơi trong phiên này.</p>}
            </section>
          </div>
          <FamilyTip tips={age === 'tiny' ? tinyGames.map(game => game.tip) : expanded ? [...games, ...extra].map(game => game.tip) : undefined} />
        </div>
      </div>
      <dialog ref={confirmation} aria-labelledby="reset-title" aria-describedby="reset-detail">
        <h2 id="reset-title">Xóa tiến trình của cả nhà?</h2>
        <p id="reset-detail">Mọi kết quả và cài đặt EduNova trong trình duyệt này sẽ bị xóa. Bạn không thể hoàn tác.</p>
        <form method="dialog">
          <button type="submit">Hủy</button>
          <button type="submit" className="parents-delete" onClick={() => setCleared(reset())}>Xác nhận xóa</button>
        </form>
      </dialog>
    </main>
  )
}
