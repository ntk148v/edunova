import type Phaser from 'phaser'

type Pen = Phaser.GameObjects.Graphics

/** One joined stroke with round ends. Phaser's separate lineBetween calls leave gaps at bends. */
function stroke(g: Pen, color: number, weight: number, points: [number, number][]) {
  g.lineStyle(weight, color).beginPath().moveTo(...points[0]!)
  for (const point of points.slice(1)) g.lineTo(...point)
  g.strokePath()
  g.fillStyle(color)
  for (const point of [points[0]!, points.at(-1)!]) g.fillCircle(...point, weight / 2)
}

export function tick(g: Pen, x: number, y: number, color: number) {
  stroke(g, color, 9, [[x - 17, y], [x - 5, y + 12], [x + 17, y - 13]])
}

/** A level shaft and a tangent semicircle, sharing the tip of the chevron. */
export function returnArrow(g: Pen, x: number, y: number, color: number, scale = 1) {
  const r = 15 * scale
  const tip = x - 21 * scale
  const bend = x + 6 * scale
  const end = x - 4 * scale
  g.lineStyle(8 * scale, color).beginPath().moveTo(tip, y - r).lineTo(bend, y - r)
    .arc(bend, y, r, -Math.PI / 2, Math.PI / 2).lineTo(end, y + r).strokePath()
  g.fillStyle(color).fillCircle(end, y + r, 4 * scale)
  stroke(g, color, 8 * scale, [[tip + r, y - 2 * r], [tip, y - r], [tip + r, y]])
}
