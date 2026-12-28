import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Credit } from '@/components/Credit'
import { Glass } from '@/components/Glass'
import { SegmentedControl } from '@/components/SegmentedControl'
import { ExportButtons } from '@/features/export/ExportButtons'
import { MusicButton } from '@/features/music/MusicButton'
import { MusicPanel } from '@/features/music/MusicPanel'
import { AddMediaButton } from '@/features/ornaments/AddMediaButton'
import { BallActions } from '@/features/ornaments/BallActions'
import { BallTitle } from '@/features/ornaments/BallTitle'
import { DeleteAll } from '@/features/ornaments/DeleteAll'
import { MediaSquare } from '@/features/ornaments/MediaSquare'
import { MemoryCount } from '@/features/ornaments/MemoryCount'
import { Notice } from '@/features/ornaments/Notice'
import { PhotoList } from '@/features/ornaments/PhotoList'
import { StartOver } from '@/features/ornaments/StartOver'
import { UndoButton } from '@/features/ornaments/UndoButton'
import { useOrnaments } from '@/features/ornaments/store'
import { useStageGestures } from '@/features/ornaments/useStageGestures'
import { stage } from '@/features/tree/stage'
import { treeStyles } from '@/features/tree/styles'
import { TreeCanvas } from '@/features/tree/TreeCanvas'
import { content } from './content'
import styles from './HomePage.module.css'
import { usePreferences } from './usePreferences'

const treeOptions = treeStyles.map(({ value, label, swatch }) => ({ value, label, swatch: swatch() }))

export function HomePage() {
  const canvas = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const { treeStyle, track, setTreeStyle, setTrack } = usePreferences()
  const { titleLayout } = treeStyles.find(({ value }) => value === treeStyle)!
  const isOpen = useOrnaments((state) => state.open !== null)
  const hasPhotos = useOrnaments((state) => state.slots.length > 0)
  const [musicOpen, setMusicOpen] = useState(false)
  const closeMusic = useCallback(() => setMusicOpen(false), [])
  const toggleMusic = () => {
    useOrnaments.getState().setPicking(false)
    setMusicOpen(!musicOpen)
  }
  useStageGestures(canvas)

  // The music panel and the square for photos share a corner, so only one is open at a time.
  useEffect(() => useOrnaments.subscribe(({ picking }) => picking && closeMusic()), [closeMusic])

  // The CSS decides where the tree goes. The camera follows whatever box it leaves free.
  useLayoutEffect(() => {
    const element = frame.current!
    const measure = () => {
      const { top, width, height } = element.getBoundingClientRect()
      const fromTop = getComputedStyle(element).getPropertyValue('--tree-from-top').trim() === '1'
      stage.rect = { top, width, height, fromTop }
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(document.documentElement)
    return () => observer.disconnect()
  }, [])

  return (
    <main className={styles.page} data-open={isOpen || undefined} data-filled={hasPhotos || undefined}>
      <div ref={canvas} className={styles.canvas}>
        <TreeCanvas treeStyle={treeStyle} />
      </div>

      <header className={styles.header}>
        <h1 className={styles.title}>{content.title}</h1>
        <p className={styles.subtitle}>{content.subtitle}</p>
        <div role="status" className={styles.status}>
          <MemoryCount />
          <DeleteAll />
          <Notice />
        </div>
      </header>

      <div ref={frame} className={styles.stage} />
      <PhotoList />
      <BallActions />
      <BallTitle layout={titleLayout} />
      <MediaSquare />
      <MusicPanel uri={track} open={musicOpen} onClose={closeMusic} onChange={setTrack} />

      {/* Always in the colors of Foil, so it stays the same when the tree changes. */}
      <Glass role="group" aria-label="Tree options" data-theme="foil" className={styles.toolbar}>
        <AddMediaButton />
        <SegmentedControl label="Tree style" options={treeOptions} value={treeStyle} onChange={setTreeStyle} />
        <MusicButton open={musicOpen} onClick={toggleMusic} />
        <ExportButtons title={content.videoTitle} site={`${content.title} ${content.subtitle}`} />
        <UndoButton />
      </Glass>

      <StartOver />
      <Credit lines={content.credit.lines} href={content.credit.url} className={styles.credit} />
    </main>
  )
}
