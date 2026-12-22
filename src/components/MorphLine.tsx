import { forwardRef, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { TextMorphHandle, TextMorphProps } from './react-bits/text-morph'

const TextMorph = lazy(() =>
  import('./react-bits/text-morph').catch(() => ({
    default: forwardRef<TextMorphHandle, TextMorphProps>(() => null),
  })),
)

export function MorphLine() {
  const [enabled, setEnabled] = useState(false)
  const line = useRef<HTMLSpanElement>(null)
  const words = ['volver a hacer?', 'retomar hoy?', 'volver a hacer?']
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const target = line.current
    if (!target || !window.IntersectionObserver) return
    let timer: number
    // Leave the first paint and portrait entrance free of WebGL setup work.
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer)
      if (!entry.isIntersecting || reduced.matches) return
      timer = window.setTimeout(() => {
        observer.disconnect()
        const context = document.createElement('canvas').getContext('webgl2')
        if (context) {
          context.getExtension('WEBGL_lose_context')?.loseContext()
          setEnabled(true)
        }
      }, 900)
    })
    const check = () => {
      setEnabled(false)
      window.clearTimeout(timer)
      observer.disconnect()
      if (!reduced.matches) observer.observe(target)
    }
    void check()
    reduced.addEventListener('change', check)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      reduced.removeEventListener('change', check)
    }
  }, [])
  return (
    <span className="line" ref={line}>
      <span className="still">{words[0]}</span>
      {enabled && (
        <span className="effect" aria-hidden="true">
          <Suspense fallback={null}>
            <TextMorph
              words={words}
              align="left"
              intro={false}
              loop={false}
              morphColor="#627f9e"
              interval={2.1}
              duration={0.72}
              travel={0.26}
              tint={0.25}
              stagger={0.15}
              quality={window.innerWidth < 700 ? 0.75 : 1}
              onChange={(_, index) => {
                if (index === 2) setEnabled(false)
              }}
            />
          </Suspense>
        </span>
      )}
    </span>
  )
}
