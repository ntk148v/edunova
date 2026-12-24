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

export interface SlotState {
  animal: string | null
  /** A friend still sinking back into this hide. */
  leaving: string | null
}

/** Animals the hide at `index` may not show: out of, or still sinking into, another hide. */
export function busy(slots: SlotState[], index: number): string[] {
  return slots.flatMap((slot, i) => [slot.animal, i === index ? null : slot.leaving]).filter((id): id is string => id !== null)
}
