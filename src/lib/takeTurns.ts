/** Runs a few jobs at a time. Decoding a hundred photos at once would use up a phone's memory. */
export function takeTurns(atOnce: number) {
  const waiting: (() => void)[] = []
  let running = 0
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (running === atOnce) await new Promise<void>((start) => waiting.push(start))
    else running++
    try {
      return await job()
    } finally {
      // The next one takes over this place, so nobody can get in between.
      const next = waiting.shift()
      if (next) next()
      else running--
    }
  }
}
