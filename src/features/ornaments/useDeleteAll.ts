import { useReducedMotion } from '@/lib/useReducedMotion'
import { useOrnaments } from './store'

/** The photos crumble into dust, unless someone asked their device for less motion. */
export function useDeleteAll() {
  const reduced = useReducedMotion()
  const { removeAll, vanishAll } = useOrnaments.getState()
  return reduced ? removeAll : vanishAll
}
