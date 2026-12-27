import clsx from 'clsx'
import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { displacementMap } from './displacementMap'
import styles from './Glass.module.css'

// Only Chromium can run an SVG filter on the backdrop, and @supports can't tell:
// Safari accepts the syntax and then draws nothing. userAgentData exists only in Chromium.
const canRefract = typeof navigator !== 'undefined' && 'userAgentData' in navigator

/**
 * Liquid glass. The backdrop bends at the edges in Chromium
 * and falls back to frosted blur everywhere else.
 */
export function Glass({ ref: outerRef, className, style, children, ...props }: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null)
  useImperativeHandle(outerRef, () => ref.current!)
  const id = `glass-${useId().replace(/[^\w-]/g, '')}`
  const [size, setSize] = useState<{ width: number; height: number; radius: number }>()

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !canRefract) return
    const measure = () => {
      // offsetWidth ignores transforms, so an entrance animation can't skew the map.
      const { offsetWidth: width, offsetHeight: height } = element
      const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2)
      if (width && height) setSize({ width, height, radius })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={clsx(styles.glass, className)}
      style={size ? { ...style, backdropFilter: `url(#${id}) blur(var(--glass-blur)) saturate(1.4)` } : style}
      {...props}
    >
      {size && (
        <svg aria-hidden className={styles.filter}>
          <filter
            id={id}
            x="0"
            y="0"
            width={size.width}
            height={size.height}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={displacementMap(size)} width={size.width} height={size.height} result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={-48} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
