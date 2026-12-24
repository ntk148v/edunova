/** At most four friends fit with touch targets big enough for a toddler. */
export const MAX_FRIENDS = 4

/** Four different friends, kept in list order. A place with four or fewer keeps them all. */
export function pickFriends<T>(animals: T[], random: () => number): T[] {
  if (animals.length <= MAX_FRIENDS) return [...animals]
  const pool = animals.map((animal, index) => ({ animal, index }))
  const picked: typeof pool = []
  while (picked.length < MAX_FRIENDS) picked.push(pool.splice(Math.min(pool.length - 1, Math.floor(random() * pool.length)), 1)[0]!)
  return picked.sort((a, b) => a.index - b.index).map(p => p.animal)
}
