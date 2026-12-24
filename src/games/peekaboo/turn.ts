/**
 * The next animal in rotation that is not already out of a hide. Habitats have at least as many
 * animals as hides, and at most one hide is closed when this runs, so one is always free.
 */
export function nextAnimal(animals: string[], turn: number, out: string[]): { id: string; turn: number } {
  for (let step = 0; step < animals.length; step++) {
    const id = animals[(turn + step) % animals.length]!
    if (!out.includes(id)) return { id, turn: turn + step + 1 }
  }
  return { id: animals[turn % animals.length]!, turn: turn + 1 }
}
