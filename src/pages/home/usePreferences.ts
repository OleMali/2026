import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { treeStyles, type TreeStyleValue } from '@/features/tree/styles'
import { DEFAULT_TRACK } from './content'

interface Preferences {
  treeStyle: TreeStyleValue
  track: string
  setTreeStyle: (treeStyle: TreeStyleValue) => void
  setTrack: (track: string) => void
}

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      treeStyle: 'foil',
      track: DEFAULT_TRACK,
      setTreeStyle: (treeStyle) => set({ treeStyle }),
      setTrack: (track) => set({ track }),
    }),
    {
      name: 'my-2026:preferences',
      version: 1,
      migrate: (saved) => saved as Preferences,
      // Saved trees outlive the styles they were saved with.
      merge: (saved, initial) => {
        const merged = { ...initial, ...(saved as Partial<Preferences>) }
        const exists = treeStyles.some(({ value }) => value === merged.treeStyle)
        return exists ? merged : { ...merged, treeStyle: initial.treeStyle }
      },
    },
  ),
)

// Runs before React hears about the change, so the 3D scene already reads the new theme's tokens.
const applyTheme = ({ treeStyle }: Preferences) => {
  document.documentElement.dataset.theme = treeStyle
}
applyTheme(usePreferences.getState())
usePreferences.subscribe(applyTheme)
