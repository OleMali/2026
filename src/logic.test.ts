import { typingPose } from '@/features/tree/ballPose'
import { hangAt, layerAt, placeUnder } from '@/features/tree/hang'
import { covers, unzoom, viewFor, WHOLE, zoomAt } from '@/features/tree/zoomView'
import { sharpRatio } from '@/features/tree/sharpness'
import { describe, expect, it, vi } from 'vitest'
import { addTap, type Tap } from '@/features/analytics/trouble'
import { cannotOpen, formatOf } from '@/features/ornaments/cannotOpen'
import { player, usePlayer } from '@/features/music/player'
import { parseSpotifyLink } from '@/features/music/parseSpotifyLink'
import {
  addMedia,
  insertSlot,
  latestMedia,
  MAX_BALLS,
  type Media,
  removeSlot,
  replaceMedia,
  swapSlots,
} from '@/features/ornaments/slots'
import { useOrnaments } from '@/features/ornaments/store'
import { layoutTitle } from '@/features/ornaments/titleLine'
import { postLinks, signature } from '@/features/export/shareLinks'
import { rowsPose, rowsWidth } from '@/features/ornaments/rowsPose'
import { ballLayout, ballRadius, treeWidth } from '@/features/tree/ballLayout'
import { clipLayout } from '@/features/tree/clipLayout'
import { hexagon, inset, outwardOf, pixelated, serrated } from '@/features/tree/styles/outlines'
import { BOUNDS, radiusAt, STAR } from '@/features/tree/envelope'
import { wrapRows } from '@/features/tree/drawTitle'
import { CLOSER, titleTrack } from '@/features/tree/titleTrack'
import { fitCamera, FOV, type StageRect } from '@/features/tree/fitCamera'
import { pickBall } from '@/features/tree/pickBall'
import { prepareMedia } from '@/features/ornaments/prepareMedia'
import { parseTokens } from '@/tokens/parseTokens'
import { saveVideo } from '@/lib/saveVideo'
import { takeTurns } from '@/lib/takeTurns'

vi.mock('@/features/ornaments/prepareMedia', () => ({ prepareMedia: vi.fn() }))

const media = (id: string): Media => ({ id, kind: 'image', blob: new Blob() })

describe('slots', () => {
  const ids = (slots: readonly Media[]) => slots.map(({ id }) => id)

  it('grows with every photo, up to the limit', () => {
    const many = Array.from({ length: MAX_BALLS + 2 }, (_, i) => media(String(i)))
    const { slots, leftover } = addMedia([], many)
    expect(slots).toHaveLength(MAX_BALLS)
    expect(ids(leftover)).toEqual([String(MAX_BALLS), String(MAX_BALLS + 1)])
  })

  it('swaps two photos and closes the gap after deleting one', () => {
    const slots = [media('a'), media('b'), media('c')]
    expect(ids(swapSlots(slots, 0, 2))).toEqual(['c', 'b', 'a'])
    expect(swapSlots(slots, 0, 9)).toBe(slots)
    expect(ids(removeSlot(slots, 1))).toEqual(['a', 'c'])
  })
})

describe('undo', () => {
  const ids = () => useOrnaments.getState().slots.map(({ id }) => id)

  it('brings back a deleted photo and keeps what was added since', () => {
    useOrnaments.setState({ slots: [media('a'), media('b'), media('c')] })
    const { remove, swap, undo } = useOrnaments.getState()
    remove(1)
    useOrnaments.setState(({ slots }) => ({ slots: [...slots, media('d')] }))
    swap(0, 1)
    expect(ids()).toEqual(['c', 'a', 'd'])
    undo()
    undo()
    expect(ids()).toEqual(['a', 'b', 'c', 'd'])
    undo()
    expect(ids()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('brings back everything after Delete all, also when there was no room at first', () => {
    const { selectAll, removeAll, undo } = useOrnaments.getState()
    useOrnaments.setState({ slots: [media('a'), media('b')] })
    selectAll()
    expect(useOrnaments.getState().allSelected).toBe(true)
    removeAll()
    expect(ids()).toEqual([])
    expect(useOrnaments.getState().allSelected).toBe(false)
    useOrnaments.setState({ slots: Array.from({ length: MAX_BALLS - 1 }, (_, i) => media(String(i))) })
    undo()
    expect(ids()).toHaveLength(MAX_BALLS - 1)
    useOrnaments.setState({ slots: [media('c')] })
    undo()
    expect(ids()).toEqual(['a', 'b', 'c'])
  })

  it('deletes everything after the animation, and an undo in between stops it', () => {
    vi.useFakeTimers()
    const { vanishAll, undo } = useOrnaments.getState()
    useOrnaments.setState({ slots: [media('a'), media('b')] })
    vanishAll()
    undo()
    vi.runAllTimers()
    expect(ids()).toEqual(['a', 'b'])
    vanishAll()
    expect(ids()).toEqual(['a', 'b'])
    vi.runAllTimers()
    expect(ids()).toEqual([])
    expect(useOrnaments.getState().vanishing).toBe(false)
    undo()
    expect(ids()).toEqual(['a', 'b'])
    vi.useRealTimers()
  })

  it('takes back a swap after one of the photos got a title', () => {
    useOrnaments.setState({ slots: [media('a'), media('b')] })
    const { setTitle, swap, undo } = useOrnaments.getState()
    swap(0, 1)
    setTitle('a', ' Lisbon ')
    undo()
    expect(ids()).toEqual(['a', 'b'])
    expect(useOrnaments.getState().slots[0]!.title).toBe('Lisbon')
  })

  it('offers the button for deletes only, one press each', () => {
    useOrnaments.setState({ slots: [media('a'), media('b'), media('c')], deleted: 0 })
    const { remove, swap, undo } = useOrnaments.getState()
    const deleted = () => useOrnaments.getState().deleted
    remove(0)
    remove(0)
    expect(deleted()).toBe(2)
    undo()
    expect(deleted()).toBe(1)
    undo()
    expect(deleted()).toBe(0)
    expect(ids()).toEqual(['a', 'b', 'c'])
    remove(0)
    swap(0, 1)
    expect(deleted()).toBe(0) // The button would take back the swap instead.
  })

  it('never goes over the limit', () => {
    const full = Array.from({ length: MAX_BALLS }, (_, i) => media(String(i)))
    expect(insertSlot(full, 3, media('x'))).toBe(full)
    expect(replaceMedia(full, '3', media('x'))[3]?.id).toBe('x')
  })
})

describe('layoutTitle', () => {
  it('centers any title under the ball, with the dots after it', () => {
    for (const layout of ['curve', 'sides'] as const)
      for (const radius of [46, 70, 140])
        for (const length of [0, 100, 400]) {
          const track = titleTrack(layout, 6, radius, 23, 30)
          const { bandFrom, bandTo, textFrom, dots, scale } = layoutTitle(length, track)
          expect(bandFrom).toBeCloseTo(-bandTo)
          expect(textFrom + (length * scale) / 2).toBeCloseTo(0)
          expect(dots).toBeGreaterThan(bandTo)
          expect(dots).toBeLessThan(track.farthest)
          expect(scale).toBeLessThanOrEqual(1)
        }
  })
})

describe('titleTrack', () => {
  it('follows a hexagon: down one side, up the next, always clear of it', () => {
    const track = titleTrack('sides', 6, 100, 23, 30)
    expect(track.at(80).heading).toBeCloseTo(Math.PI / 6)
    expect(track.at(-80).heading).toBeCloseTo(-Math.PI / 6)
    expect(track.at(0).heading).toBe(0)
    expect(track.at(0).y - 8).toBeGreaterThan(100) // Half a letter is about 8.
    // As far from the straight side as asked, but closer by a part of the band. The side is at 100 * cos(30°).
    const { x, y } = track.at(80)
    expect(x * Math.sin(Math.PI / 6) + y * Math.cos(Math.PI / 6)).toBeCloseTo(100 * Math.cos(Math.PI / 6) + 23 - 30 * CLOSER)
  })
  it('has no jumps', () => {
    for (const radius of [30, 100]) {
      const track = titleTrack('sides', 6, radius, 23, 30)
      for (let along = -track.farthest; along < track.farthest; along++) {
        const [a, b] = [track.at(along), track.at(along + 1)]
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(1, 1)
      }
    }
  })
})

describe('postLinks', () => {
  it('fills in the signature with the whole address', () => {
    const url = 'https://example.com/2026/'
    const text = signature('2026 in your memories', url)
    expect(text).toBe(`Created in 2026 in your memories: ${url}`)
    const { whatsapp, x, bluesky } = postLinks(text)
    for (const link of [whatsapp, x, bluesky]) expect(new URL(link).searchParams.get('text')).toBe(text)
  })
})

describe('inset', () => {
  it('moves every side inward by the same distance, whatever the shape', () => {
    for (const outline of [hexagon, pixelated, serrated]) {
      const inner = inset(outline, 0.1)
      outline.forEach((from, i) => {
        const [x, y] = outwardOf(from, outline[(i + 1) % outline.length]!)
        expect((from[0] - inner[i]![0]) * x + (from[1] - inner[i]![1]) * y).toBeCloseTo(0.1)
      })
    }
  })
})

describe('wrapRows', () => {
  const measure = (text: string) => text.length

  it('keeps short titles on one row', () => expect(wrapRows('Lisbon', measure, 20)).toEqual(['Lisbon']))
  it('wraps long titles and never loses a letter', () => {
    const rows = wrapRows('A very long title for this photo', measure, 18)
    expect(rows).toEqual(['A very long title', 'for this photo'])
    expect(wrapRows('Donaudampfschiff', measure, 6)).toEqual(['Donaud', 'ampfsc', 'hiff'])
  })
})

describe('rowsPose', () => {
  const ball = { x: 160, y: 300, radius: 46, depth: 1 } as Parameters<typeof rowsPose>[0]

  it('centers rows under the ball, with the dots on screen', () => {
    const { x, y } = rowsPose(ball, serrated, { width: 100, height: 48 })
    expect(x).toBeCloseTo(-50)
    expect(y).toBeGreaterThan(ball.radius * 0.8)
    const { dots } = rowsPose(ball, serrated, { width: rowsWidth(ball, 320), height: 48 })
    expect(ball.x + dots.x + 16).toBeLessThan(320)
  })
})

describe('latestMedia', () => {
  it('follows the newest photo to whichever ball it hangs on', () => {
    const older = { ...media('older'), addedAt: 1 }
    const newer = { ...media('newer'), addedAt: 2 }
    expect(latestMedia([newer, media('undated'), older])).toBe(newer)
  })
  it('is empty for an empty tree', () => expect(latestMedia([])).toBeNull())
})

describe('parseSpotifyLink', () => {
  const id = '4BJd5cLNpzamZiRrNkcirO'
  it.each([
    [`https://open.spotify.com/track/${id}?si=96c63bfdd9394422`, `spotify:track:${id}`],
    [`open.spotify.com/intl-de/album/${id}`, `spotify:album:${id}`],
    [` spotify:playlist:${id} `, `spotify:playlist:${id}`],
    [`https://open.spotify.com.evil.com/track/${id}`, null],
    ['https://youtube.com/watch?v=1', null],
    ['', null],
  ])('%s', (input, expected) => expect(parseSpotifyLink(input)).toBe(expected))
})

describe('pickBall', () => {
  const balls = [
    { x: 100, y: 100, radius: 10, depth: 1 },
    { x: 130, y: 100, radius: 10, depth: 1 },
    { x: 300, y: 100, radius: 10, depth: -1 },
  ]
  it('takes the nearest ball, with a touch-sized target', () => {
    expect(pickBall(balls, 112, 100)).toBe(0)
    expect(pickBall(balls, 118, 100)).toBe(1)
    expect(pickBall(balls, 100, 121)).toBe(0)
    expect(pickBall(balls, 100, 130)).toBeNull()
  })
  it('prefers the enlarged ball over the ones it covers', () => {
    const open = { x: 120, y: 100, radius: 60, depth: 2, open: true }
    expect(pickBall([...balls, open], 100, 100)).toBe(3)
  })
  it('ignores balls behind the tree', () => expect(pickBall(balls, 300, 100)).toBeNull())
})

describe('adding photos', () => {
  it('hangs the first one right away, keeps the order, and skips what cannot be opened', async () => {
    const finish: Record<string, (ok: boolean) => void> = {}
    vi.mocked(prepareMedia).mockImplementation(
      ({ name }) =>
        new Promise((resolve, reject) => {
          finish[name] = (ok) => (ok ? resolve(media(name)) : reject(new Error('Unreadable')))
        }),
    )
    const ids = () => useOrnaments.getState().slots.map(({ id }) => id)
    useOrnaments.setState({ slots: [] })
    const adding = useOrnaments.getState().add(['a', 'b', 'c.heic', 'd'].map((name) => new File([], name)))

    finish['d']!(true)
    finish['a']!(true)
    await vi.waitFor(() => expect(ids()).toEqual(['a']))
    expect(useOrnaments.getState().busy).toBe(true)

    finish['c.heic']!(false)
    finish['b']!(true)
    await adding
    expect(ids()).toEqual(['a', 'b', 'd'])
    expect(useOrnaments.getState()).toMatchObject({ busy: false, uploaded: 3, notice: "HEIC isn't supported" })
  })
})

describe('player', () => {
  it('plays until the record is pressed', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)
    const spotify = { play: vi.fn(), pause: vi.fn(), resume: vi.fn(), restart: vi.fn() }
    const disconnect = player.connect(spotify)
    expect(spotify.play).toHaveBeenCalledTimes(1)
    player.report(true)

    player.repeat() // The end of the song.
    expect(spotify.restart).toHaveBeenCalledTimes(1)
    expect(spotify.resume).toHaveBeenCalledTimes(1)

    player.report(false) // A phone call.
    now.mockReturnValue(10_000)
    player.keepPlaying()
    expect(spotify.resume).toHaveBeenCalledTimes(2)
    player.report(true)

    player.stop() // The record.
    player.report(false)
    now.mockReturnValue(20_000)
    player.keepPlaying()
    player.repeat()
    expect(spotify.resume).toHaveBeenCalledTimes(2)

    player.restart()
    expect(spotify.resume).toHaveBeenCalledTimes(3)
    player.report(true)
    disconnect()
    expect(usePlayer.getState().playing).toBe(false)
    now.mockRestore()
  })
})

describe('takeTurns', () => {
  it('runs a few jobs at a time, and goes on after one fails', async () => {
    const turn = takeTurns(2)
    let [running, most] = [0, 0]
    const job = (i: number) => async () => {
      most = Math.max(most, ++running)
      await Promise.resolve()
      running--
      if (i === 1) throw new Error('unreadable')
      return i
    }
    const results = await Promise.allSettled([0, 1, 2, 3, 4].map((i) => turn(job(i))))
    expect(most).toBe(2)
    expect(results.map((result) => (result.status === 'fulfilled' ? result.value : null))).toEqual([0, null, 2, 3, 4])
  })
})

describe('analytics', () => {
  it('notices impatient taps on one spot, not slow ones or a drag across the page', () => {
    const count = (taps: Tap[]) => taps.reduce(addTap, [] as Tap[]).length
    expect(count([0, 200, 400, 600].map((at) => ({ x: 100, y: 100, at })))).toBe(4)
    expect(count([0, 1600, 3200, 4800].map((at) => ({ x: 100, y: 100, at })))).toBe(1)
    expect(count([0, 200, 400, 600].map((at) => ({ x: at, y: 100, at })))).toBe(1)
  })

  it("never passes on someone's own words from a file name", () => {
    expect(formatOf('IMG_1.heic')).toBe('HEIC')
    expect(formatOf('trip.with_sasha')).toBe('other')
    expect(formatOf('photo')).toBe('other')
  })
})

describe('saveVideo', () => {
  it.each([
    ['Chrome on an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/140.0', 5, true],
    ['an iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, true],
    ['a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, false],
    ['Android', 'Mozilla/5.0 (Linux; Android 16)', 5, false],
  ])('on %s', async (_, userAgent, maxTouchPoints, opensSheet) => {
    const share = vi.fn(async (_data: ShareData) => {})
    const link = { click: vi.fn() }
    vi.stubGlobal('navigator', { userAgent, maxTouchPoints, share, canShare: () => true })
    vi.stubGlobal('document', { createElement: () => link })
    const file = new File([], '2026.mp4')
    expect(await saveVideo(file)).toBe(true)
    expect(share.mock.calls).toEqual(opensSheet ? [[{ files: [file] }]] : [])
    expect(link.click).toHaveBeenCalledTimes(opensSheet ? 0 : 1)
    vi.unstubAllGlobals()
  })
})

describe('ballLayout', () => {
  const counts = Array.from({ length: MAX_BALLS }, (_, i) => i + 1)

  it('puts the first photos in front', () => {
    for (const count of counts) expect(ballLayout(count).slice(0, Math.ceil(count / 3)).every(({ z }) => z > 0)).toBe(true)
  })

  it('never lets balls run into each other or leave the frame', () => {
    for (const count of counts) {
      const layout = ballLayout(count)
      const radius = ballRadius(count)
      layout.forEach((a, i) => {
        expect(Math.hypot(a.x, a.z) + radius).toBeLessThanOrEqual(BOUNDS.width / 2)
        expect(Math.hypot(a.x, a.z)).toBeGreaterThan(radiusAt(a.y))
        for (const b of layout.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${count} balls`).toBeGreaterThan(radius * 1.8)
      })
    }
  })
})

describe('fitCamera', () => {
  it.each([
    ['desktop', { top: 160, width: 1408, height: 640 }, 900],
    ['phone', { top: 180, width: 343, height: 520 }, 812],
    ['landscape phone', { top: 10, width: 780, height: 290 }, 390],
  ])('keeps the tree inside the stage on %s', (_, stage, canvasHeight) => {
    const { distance, y } = fitCamera(stage, canvasHeight)
    const pixelsPerWorld = canvasHeight / (2 * distance * Math.tan((FOV * Math.PI) / 360))
    const top = canvasHeight / 2 - (BOUNDS.height - y) * pixelsPerWorld
    const bottom = canvasHeight / 2 + y * pixelsPerWorld
    expect(top).toBeGreaterThanOrEqual(stage.top - 0.01)
    expect(bottom).toBeLessThanOrEqual(stage.top + stage.height + 0.01)
    expect(BOUNDS.width * pixelsPerWorld).toBeLessThanOrEqual(stage.width + 0.01)
  })
  it('puts the star at the top of the stage on phones, and still fits the tree', () => {
    for (const [height, count] of [[600, 1], [600, MAX_BALLS], [400, 20]] as const) {
      const stage: StageRect = { top: 100, width: 367, height, fromTop: true }
      const { distance, y } = fitCamera(stage, 812, treeWidth(count))
      const pixelsPerWorld = 812 / (2 * distance * Math.tan((FOV * Math.PI) / 360))
      expect(812 / 2 - (STAR.y + STAR.radius - y) * pixelsPerWorld).toBeCloseTo(100)
      expect(812 / 2 + y * pixelsPerWorld).toBeLessThanOrEqual(100 + height)
      expect(treeWidth(count) * pixelsPerWorld).toBeLessThanOrEqual(367.01)
    }
  })
})

describe('clipLayout', () => {
  it.each([
    [1280, 800],
    [375, 812],
    [812, 375],
  ])('keeps the title above the tree and both inside a %ix%i frame', (width, height) => {
    const { baseline, fontSize, tree } = clipLayout(width, height)
    expect(baseline - fontSize).toBeGreaterThanOrEqual(0)
    expect(tree.top).toBeGreaterThan(baseline)
    expect(tree.top + tree.height).toBeLessThanOrEqual(height)
  })
})

describe('parseTokens', () => {
  it('reads tokens and skips comments', () => {
    expect(parseTokens('/* --no: 1; */ :root { --a: 1px; --b: var(--a); }')).toEqual([
      { name: '--a', value: '1px' },
      { name: '--b', value: 'var(--a)' },
    ])
  })
})

describe('sharpRatio', () => {
  it('draws more pixels than the screen has, within what a GPU can fill', () => {
    expect(sharpRatio(1, 1280, 800)).toBe(2)
    expect(sharpRatio(2, 1280, 800)).toBe(3)
    expect(sharpRatio(2, 2560, 1440)).toBeLessThan(2)
  })
})

describe('viewFor', () => {
  const page = { width: 1200, height: 800 }
  it('draws the whole page until you zoom in', () => {
    expect(viewFor({ x: 0, y: 0, ...page }, page)).toEqual(WHOLE)
  })
  it('covers what is visible, and stays inside the page', () => {
    for (const [x, y] of [[0, 0], [450, 300], [900, 600]] as const) {
      const visible = { x, y, width: 300, height: 200 }
      const view = viewFor(visible, page)
      expect(view.zoom).toBeGreaterThan(3)
      expect(covers(view, visible, page)).toBe(true)
      expect(view.x).toBeGreaterThanOrEqual(0)
      expect(view.x + page.width / view.zoom).toBeLessThanOrEqual(page.width + 0.001)
    }
  })
})

describe('typingPose', () => {
  it('puts the ball and its title in the middle of what the keyboard leaves free', () => {
    const { y, fit } = typingPose({ top: 0, height: 480 }, 0, 80, 'curve')
    expect(fit).toBe(1)
    expect(y - 80 * 1.4).toBeCloseTo(480 - (y + 80 + 44))
  })
  it('shrinks the ball rather than hide any of it, also after the page scrolled', () => {
    const { y, fit } = typingPose({ top: 100, height: 200 }, 90, 80, 'rows')
    expect(fit).toBeLessThan(1)
    expect(y - 80 * 1.4 * fit).toBeGreaterThanOrEqual(100)
    expect(y + 80 * fit + 64).toBeLessThanOrEqual(300)
  })
})

describe('zoomAt', () => {
  const page = { width: 400, height: 800 }
  it('keeps what is under the fingers under them', () => {
    const [from, to] = [{ x: 150, y: 300 }, { x: 170, y: 320 }]
    const view = zoomAt(WHOLE, from, to, 2, page)
    expect(unzoom(to, view)).toEqual(from)
  })
  it('scrolls with one finger at the same zoom, and stops at the edge', () => {
    const view = zoomAt(WHOLE, { x: 200, y: 400 }, { x: 200, y: 400 }, 2, page)
    expect(zoomAt(view, { x: 100, y: 100 }, { x: 60, y: 140 }, 2, page)).toEqual({ x: 120, y: 180, zoom: 2 })
    expect(zoomAt(view, { x: 0, y: 0 }, { x: 9999, y: 0 }, 2, page).x).toBe(0)
  })
  it('never shows anything past the page, and pinching back gives the whole of it', () => {
    const corner = zoomAt(WHOLE, { x: 0, y: 0 }, { x: 300, y: 300 }, 2, page)
    expect(corner).toEqual({ x: 0, y: 0, zoom: 2 })
    const close = zoomAt(WHOLE, { x: 390, y: 790 }, { x: 390, y: 790 }, 3, page)
    expect(zoomAt(close, { x: 200, y: 400 }, { x: 200, y: 400 }, 0.5, page)).toEqual(WHOLE)
  })
})

describe('placeUnder', () => {
  const view = { width: 1280, height: 800, camera: { y: 2.4, distance: 13 }, rotation: 0.6 }
  it('finds the spot that shows up under the pointer', () => {
    const slope = Math.tan(Math.PI / 12) / 400
    for (const [x, y] of [[640, 400], [560, 500], [700, 300]] as const) {
      const { place, beyond } = placeUnder({ x, y }, view, 0.3, 0.2)
      const spot = hangAt({ angle: place.angle + view.rotation, y: place.y }, 0.3)
      const distance = view.camera.distance - spot.z - 0.2
      expect(640 + spot.x / (slope * distance)).toBeCloseTo(x, 0)
      expect(400 - (spot.y - view.camera.y) / (slope * distance)).toBeCloseTo(y, 0)
      expect(beyond).toBe(0)
    }
  })
  it('stays on the tree when the pointer leaves it', () => {
    const { place, beyond } = placeUnder({ x: 1270, y: 790 }, view, 0.3, 0.2)
    expect(beyond).toBe(1)
    expect(place.y).toBeGreaterThan(0.5)
  })
})

describe('layerAt', () => {
  it('puts a ball in front of the ones already there', () => {
    const there = { angle: 0, y: 2, layer: 1 }
    expect(layerAt({ angle: 0.1, y: 2.1 }, [there], 0.3)).toBe(2)
    expect(layerAt({ angle: 3, y: 2 }, [there], 0.3)).toBe(1)
  })
})

describe('hang', () => {
  it('swaps photos between balls without moving the balls, and can be undone', () => {
    const media = (id: string) => ({ id, kind: 'image' as const, blob: new Blob() })
    useOrnaments.setState({ slots: [media('a'), media('b')] })
    const { hang, swap, undo } = useOrnaments.getState()
    const places = () => useOrnaments.getState().slots.map(({ id, place }) => [id, place?.y])
    hang(0, { angle: 1, y: 2 })
    swap(0, 1)
    expect(places()).toEqual([['b', 2], ['a', undefined]])
    undo()
    undo()
    expect(places()).toEqual([['a', undefined], ['b', undefined]])
  })
})

describe('cannotOpen', () => {
  it('names a format the browser lacks', () => {
    expect(cannotOpen(['IMG_1.HEIC'])).toBe("HEIC isn't supported")
    expect(cannotOpen(['a.heic', 'b.HEIC'])).toBe("2 HEIC files aren't supported")
  })

  it('does not blame the format of a broken or unknown file', () => {
    expect(cannotOpen(['broken.jpg'])).toBe("This file can't be opened")
    expect(cannotOpen(['no-ending'])).toBe("This file can't be opened")
    expect(cannotOpen(['a.heic', 'b.tiff'])).toBe("2 files can't be opened")
  })
})
