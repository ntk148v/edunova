import type { ReactNode } from 'react'
import { atlases } from '../games/art'
import { asset } from '../runtime/registry'

type Atlas = keyof typeof atlases

/** One painted frame from a game atlas, cropped by its viewBox, centred on x and standing on `bottom`. */
function Cut({ atlas, frame, x, bottom, width, turn = 0 }: {
  atlas: Atlas; frame: string; x: number; bottom: number; width: number; turn?: number
}) {
  const { src, width: w, height: h, frames } = atlases[atlas]
  const [fx, fy, fw, fh] = frames[frame]!
  const height = width * fh / fw
  return (
    <g transform={turn ? `rotate(${turn} ${x} ${bottom})` : undefined}>
      <svg x={x - width / 2} y={bottom - height} width={width} height={height} viewBox={`${fx} ${fy} ${fw} ${fh}`}>
        <image href={asset(src)} width={w} height={h} />
      </svg>
    </g>
  )
}

/** Reuse the painted chick from the hanging baskets in the level picker and counter. */
export function Chicks({ trio = false }: { trio?: boolean }) {
  return (
    <svg className="chicks" viewBox={trio ? '0 0 152 78' : '0 0 60 78'} aria-hidden="true">
      {trio && <>
        <Cut atlas="playthings" frame="chick" x={28} bottom={73} width={49} turn={-9} />
        <Cut atlas="playthings" frame="chick" x={124} bottom={73} width={49} turn={9} />
      </>}
      <Cut atlas="playthings" frame="chick" x={trio ? 76 : 30} bottom={76} width={60} />
    </svg>
  )
}

/** Paper cutouts get a cream edge and a soft shadow, like stickers on the valley. */
const Paper = ({ children }: { children: ReactNode }) => <g filter="url(#map-cutout)">{children}</g>
const Ground = ({ rx = 84 }: { rx?: number }) => <ellipse cx="100" cy="143" rx={rx} ry="8" fill="url(#map-ground)" />

/** Bubble colours and their deeper edges, as in the bubbles game. */
const bubbles = [['#f08a6c', '#c4684e'], ['#f6c64a', '#c99a2a'], ['#5cbfc4', '#3f9599'], ['#b59be0', '#8d74b8']]

function Bubble({ x, y, r, tone }: { x: number; y: number; r: number; tone: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 0.8} fill="none" stroke={bubbles[tone]![1]} strokeOpacity="0.45" strokeWidth="1" />
      <circle cx={x} cy={y} r={r} fill={`url(#map-bubble-${tone})`} stroke="#fffdf6" strokeOpacity="0.95" strokeWidth="1.6" />
      <ellipse cx={x - r * 0.38} cy={y - r * 0.42} rx={r * 0.3} ry={r * 0.15} transform={`rotate(-35 ${x - r * 0.38} ${y - r * 0.42})`}
        fill="#fffdf5" fillOpacity="0.8" />
    </g>
  )
}

/** Shared filter and gradients. Rendered once per map; ids are only used by the vignettes. */
export function MapDefs() {
  return (
    <svg className="map-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="map-cutout" x="-10%" y="-10%" width="120%" height="125%" colorInterpolationFilters="sRGB">
          <feComponentTransfer in="SourceAlpha" result="solid"><feFuncA type="discrete" tableValues="0 1" /></feComponentTransfer>
          <feMorphology in="solid" operator="dilate" radius="2.2" result="grown" />
          <feFlood floodColor="#fff6e3" />
          <feComposite in2="grown" operator="in" result="edge" />
          <feGaussianBlur in="grown" stdDeviation="2.4" />
          <feOffset dy="3" result="blur" />
          <feFlood floodColor="#5e3b25" floodOpacity="0.3" />
          <feComposite in2="blur" operator="in" result="shade" />
          <feMerge><feMergeNode in="shade" /><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <radialGradient id="map-ground">
          <stop offset="0" stopColor="#5e3b25" stopOpacity="0.34" />
          <stop offset="1" stopColor="#5e3b25" stopOpacity="0" />
        </radialGradient>
        {bubbles.map(([tone], i) => (
          <radialGradient key={tone} id={`map-bubble-${i}`} cx="0.4" cy="0.36" r="0.66">
            <stop offset="0" stopColor="#fffcf0" stopOpacity="0.6" />
            <stop offset="0.6" stopColor={tone} stopOpacity="0.28" />
            <stop offset="0.9" stopColor={tone} stopOpacity="0.55" />
            <stop offset="1" stopColor={tone} stopOpacity="0.8" />
          </radialGradient>
        ))}
      </defs>
    </svg>
  )
}

const scenes: Record<string, ReactNode> = {
  // Toddler games and habitats. The farm vignette uses its own painting once it exists.
  'tiny-peekaboo': <>
    <Ground />
    <Paper>
      <Cut atlas="farm" frame="chicken" x={112} bottom={96} width={58} turn={12} />
      <Cut atlas="farm" frame="straw" x={96} bottom={148} width={140} />
    </Paper>
  </>,
  'tiny-sounds': <>
    <Ground />
    <Paper>
      <Cut atlas="farm" frame="duck" x={66} bottom={146} width={74} />
      <Cut atlas="farm" frame="pig" x={140} bottom={146} width={92} />
    </Paper>
  </>,
  'tiny-farm': <>
    <Ground rx={80} />
    <Paper>
      <Cut atlas="farm" frame="chicken" x={62} bottom={146} width={74} />
      <Cut atlas="farm" frame="pig" x={138} bottom={146} width={92} />
    </Paper>
  </>,
  'tiny-sea': <>
    <Ground rx={80} />
    <Paper>
      <Cut atlas="sea" frame="seaweed" x={60} bottom={146} width={84} />
      <Cut atlas="sea" frame="fish" x={128} bottom={110} width={80} turn={-8} />
      <Cut atlas="sea" frame="turtle" x={150} bottom={148} width={84} />
    </Paper>
  </>,
  'tiny-home': <>
    <Ground rx={80} />
    <Paper>
      <Cut atlas="home" frame="pillow" x={70} bottom={148} width={100} />
      <Cut atlas="home" frame="cat" x={64} bottom={110} width={60} turn={-6} />
      <Cut atlas="home" frame="dog" x={146} bottom={146} width={80} />
    </Paper>
  </>,
  'tiny-forest': <>
    <Ground rx={80} />
    <Paper>
      <Cut atlas="forest" frame="leaves" x={62} bottom={148} width={100} />
      <Cut atlas="forest" frame="monkey" x={66} bottom={112} width={62} turn={-8} />
      <Cut atlas="forest" frame="elephant" x={142} bottom={146} width={96} />
    </Paper>
  </>,
  picnic: <>
    <Ground />
    <Paper>
      <Cut atlas="toys" frame="bong" x={68} bottom={144} width={102} />
      <Cut atlas="toys" frame="basket" x={156} bottom={132} width={78} />
      {/* Carrots lean on the front of the basket so they read as carrots. */}
      <Cut atlas="toys" frame="carrot" x={136} bottom={148} width={46} turn={-22} />
      <Cut atlas="toys" frame="carrot" x={176} bottom={148} width={44} turn={18} />
    </Paper>
  </>,
  bubbles: <>
    <Ground rx={64} />
    <Paper><Cut atlas="playthings" frame="jar" x={78} bottom={144} width={76} /></Paper>
    {/* Bubbles drift right and down from the wand, clear of the star in the top corner. */}
    <Bubble x={127} y={36} r={16} tone={0} />
    <Bubble x={150} y={74} r={21} tone={1} />
    <Bubble x={182} y={66} r={9} tone={3} />
    <Bubble x={178} y={106} r={13} tone={2} />
  </>,
  house: <>
    <Ground rx={88} />
    <Paper>
      <Cut atlas="playthings" frame="cottage" x={100} bottom={146} width={164} />
      {/* The round door from the shape game. */}
      <circle cx="100" cy="107" r="20" fill="#d99a55" />
      <circle cx="99.4" cy="106" r="17.5" fill="#f0c27e" fillOpacity="0.55" />
      <circle cx="100" cy="107" r="14.5" fill="#3f2416" />
      <ellipse cx="100" cy="110.5" rx="10" ry="9" fill="#5b3622" fillOpacity="0.75" />
    </Paper>
  </>,
  bridge: <>
    <ellipse cx="100" cy="136" rx="90" ry="11" fill="#7fc2cc" fillOpacity="0.75" />
    <path d="M30 136q12-3 24 0M120 139q12-3 24 0" stroke="#eaf6f4" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" fill="none" />
    <Paper>
      {/* A short span of the plank bridge, in the bridge game's wood colours. */}
      <rect x="22" y="80" width="9" height="40" rx="3" fill="#a4683c" />
      <rect x="169" y="80" width="9" height="40" rx="3" fill="#a4683c" />
      <circle cx="26.5" cy="80" r="6" fill="#c98c55" />
      <circle cx="173.5" cy="80" r="6" fill="#c98c55" />
      <path d="M27 84q73 22 146 0" stroke="#e7c98f" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Cut atlas="playthings" frame="duck" x={98} bottom={117} width={90} />
      <rect x="14" y="114" width="172" height="15" rx="4" fill="#c98c55" />
      <rect x="14" y="114" width="172" height="5" rx="2.5" fill="#dca36a" />
      <path d="M44 115v13M74 115v13M104 115v13M134 115v13M164 115v13" stroke="#a4683c" strokeWidth="2" />
    </Paper>
  </>,
  rail: <>
    <Ground />
    <Paper>
      <path d="M25 46H72Q100 46 100 75V88Q100 114 133 114H172" fill="none" stroke="var(--wood-dark)" strokeWidth="30" />
      <path d="M25 46H72Q100 46 100 75V88Q100 114 133 114H172" fill="none" stroke="var(--color-gold)" strokeWidth="16" />
      <circle cx="42" cy="39" r="27" fill="var(--color-accent)" />
      <circle cx="34" cy="30" r="6" fill="var(--color-paper)" />
      <Cut atlas="toys" frame="basket" x={149} bottom={144} width={99} />
    </Paper>
  </>,
  words: <>
    <Ground />
    <Paper>
      <Cut atlas="playthings" frame="duck" x={104} bottom={114} width={91} />
      {['v','ị','t'].map((c,i)=><g key={c} transform={`translate(${45+i*55} 116)`}>
        <rect x="-24" y="-25" width="48" height="51" rx="10" fill="var(--color-gold)" />
        <text y="10" textAnchor="middle" fontSize="41" fill="var(--color-ink)">{c}</text>
      </g>)}
    </Paper>
  </>,
  garden: <>
    <Ground />
    <Paper>
      <image href={asset('art/frog/leaf.webp')} x="9" y="80" width="178" height="70" preserveAspectRatio="none" />
      <image href={asset('art/frog/lotus.webp')} x="31" y="8" width="137" height="127" />
    </Paper>
  </>,
  detective: <>
    <Ground />
    <Paper>
      <Cut atlas="toys" frame="nova" x={80} bottom={145} width={112} />
      <path d="M150 91l27 39" stroke="var(--wood-dark)" strokeWidth="16" strokeLinecap="round" />
      <circle cx="132" cy="69" r="37" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="7" />
      <Cut atlas="toys" frame="bell" x={132} bottom={94} width={43} turn={12} />
    </Paper>
  </>,
  scale: <>
    <Ground />
    <Paper>
      <path d="M100 33v101M70 136h60M22 48h156" stroke="var(--wood-dark)" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="48" r="11" fill="var(--color-gold)" />
      {[43, 157].map(x => <g key={x}>
        <path d={`M${x - 32} 103L${x} 48l32 55`} fill="none" stroke="var(--wood-dark)" strokeWidth="3" />
        <Cut atlas="toys" frame="basket" x={x} bottom={137} width={78} />
        <Cut atlas="toys" frame="carrot" x={x} bottom={116} width={39} turn={12} />
      </g>)}
    </Paper>
  </>,
  frog: <>
    <Ground />
    <Paper>
      <image href={asset('art/frog/leaf.webp')} x="4" y="79" width="164" height="73" preserveAspectRatio="none" />
      <image href={asset('art/frog/frog.webp')} x="14" y="0" width="135" height="135" />
      <image href={asset('art/frog/lotus.webp')} x="120" y="51" width="80" height="80" />
    </Paper>
  </>,
  silk: <>
    <Ground />
    <Paper>
      <image href={asset('art/silk/hero.webp')} x="0" y="8" width="142" height="142" />
      <image href={asset('art/silk/lantern.webp')} x="125" y="0" width="73" height="73" />
    </Paper>
  </>,
  music: <>
    <Ground rx={90} />
    <Paper>
      <Cut atlas="playthings" frame="frog" x={104} bottom={138} width={58} />
      <Cut atlas="playthings" frame="buffalo" x={48} bottom={145} width={94} />
      <Cut atlas="playthings" frame="chick" x={158} bottom={145} width={72} />
    </Paper>
  </>,
}

/** A painted cutout scene for one game, drawn from that game's own artwork. */
export function Vignette({ id }: { id: string }) {
  return (
    <svg className="stop-art" viewBox="0 0 200 150" aria-hidden="true" focusable="false">
      {scenes[id]}
    </svg>
  )
}
