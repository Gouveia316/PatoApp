import { useApp } from '../lib/store'
import type { Outfit } from './Duck'

const slot = (id: string) => (id.startsWith('hat_') ? 'hat' : id.startsWith('glasses_') ? 'glasses' : id.startsWith('neck_') ? 'neck' : 'room')

/** What the duck is currently wearing. */
export function useOutfit(): Outfit {
  const { duckItems } = useApp()
  const o: Outfit = {}
  for (const d of duckItems) {
    if (!d.equipped) continue
    const s = slot(d.item_id)
    if (s !== 'room') o[s] = d.item_id
  }
  return o
}

/** Room furniture currently placed. */
export function useRoomItems(): string[] {
  const { duckItems } = useApp()
  return duckItems.filter((d) => d.equipped && slot(d.item_id) === 'room').map((d) => d.item_id)
}

export { slot }
