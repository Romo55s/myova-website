import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

export type ParallaxCardsLayout = 'orbit' | 'staggered'
export type ParallaxCardsTheme = 'auto' | 'light' | 'dark'

export interface ParallaxCardsProps {
  images: string[]
  alts?: string[]
  cardCount?: number
  perspective?: number
  mouseSensitivity?: number
  cardWidth?: number
  cardHeight?: number
  imagePosition?: string
  animationDuration?: number
  enableDepthFog?: boolean
  fogIntensity?: number
  enableMagneticAttraction?: boolean
  magneticStrength?: number
  layout?: ParallaxCardsLayout
  rotation?: number
  radius?: number
  frame?: number
  frameColor?: string
  shadow?: number
  grayscale?: number
  focusScale?: number
  theme?: ParallaxCardsTheme
  onCardClick?: (index: number, imageUrl: string) => void
  className?: string
  videoCards?: boolean
  videoAutoplay?: boolean
  horizontalSpread?: number
  verticalSpread?: number
}

const orbit = [
  [-.25,-.2,-200,.9,-5,5],[.25,-.25,-300,.85,-3,-4],[-.3,.2,-400,.8,4,6],[.3,.25,-500,.75,5,-5],
  [0,-.3,-700,.7,-6,0],[-.35,0,-800,.65,0,7],[.35,0,-900,.6,0,-7],[0,.3,-1000,.55,6,0],
  [-.2,-.15,-1200,.5,-3,3],[.2,-.15,-1300,.45,-3,-3],[-.2,.15,-1400,.4,3,3],[.2,.15,-1500,.35,3,-3],
]
const rolls = [-1.75,1.92,2.2,-1.95,.65,1.6,-1.45,-.9,-2.4,2.95,-2.3,1.8]
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

export default function ParallaxCards({
  images, alts = [], cardCount = images.length, perspective = 2500, mouseSensitivity = 3,
  cardWidth = 430, cardHeight = 350, imagePosition = 'center', animationDuration = 1.2,
  enableDepthFog = false, fogIntensity = 1, enableMagneticAttraction = false, magneticStrength = 50,
  layout = 'orbit', rotation = 0, radius = 12, frame = 0, frameColor, shadow = 1,
  grayscale = 0, focusScale = 1.1, theme = 'auto', onCardClick, className = '',
  videoCards = false, videoAutoplay = false, horizontalSpread = .88, verticalSpread = .82,
}: ParallaxCardsProps) {
  const root = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState(-1)
  const cards = images.slice(0, clamp(cardCount, 0, 12))

  useEffect(() => {
    const host = root.current
    const stage = scene.current
    if (!host || !stage) return
    const interactionRoot = host.parentElement ?? host
    const view = host.ownerDocument.defaultView ?? window
    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let width = 0
    let height = 0
    const buttons = Array.from(stage.querySelectorAll<HTMLElement>('.parallax-card'))
    const pose = (animate: boolean) => {
      width = host.clientWidth
      height = host.clientHeight
      const fit = Math.min(1, width / (cardWidth * 1.45), height / (cardHeight * 1.3))
      buttons.forEach((button, i) => {
        const [ox, oy, z, size, pitch, yaw] = orbit[i]
        let x: number, y: number, depth: number, scale: number, rx: number, ry: number, roll: number
        if (selected === i && !videoCards) {
          x = 0; y = 0; depth = 160; scale = Math.min(focusScale, width * .72 / cardWidth, height * .82 / cardHeight); rx = 0; ry = 0; roll = 0
        } else if (layout === 'staggered' || buttons.length < 4) {
          const cols = width < 600 ? Math.min(2, buttons.length) : buttons.length < 4 ? buttons.length : Math.min(4, Math.ceil(Math.sqrt(buttons.length * 1.5)))
          const rows = Math.ceil(buttons.length / cols)
          const row = Math.floor(i / cols)
          const col = i % cols
          const rowCount = Math.min(cols, buttons.length - row * cols)
          const unit = Math.min(fit, width * .78 / (cols * cardWidth), height * .68 / (rows * cardHeight))
          x = ((col - (rowCount - 1) / 2 + (row - (rows - 1) / 2) * .07) * horizontalSpread * width) / cols
          y = ((row - (rows - 1) / 2 + (col % 2 - .5) * .14) * verticalSpread * height) / rows
          depth = 0; scale = unit * (.86 + .1 * (i % 2)); rx = y / height * 14; ry = -x / width * 14; roll = rolls[i] * rotation
        } else {
          x = ox * Math.min(view.innerWidth, width * 1.32); y = oy * Math.min(view.innerHeight, height * 1.43, width * 1.36)
          depth = z; scale = size * fit; rx = pitch; ry = yaw; roll = rolls[i] * rotation
        }
        const fog = enableDepthFog ? clamp((-depth / 1500) * fogIntensity, 0, 1) : 0
        button.style.setProperty('--pc-pose', `translate3d(${x}px,${y}px,${depth}px) rotateZ(${roll}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`)
        button.style.opacity = String(Math.max(.3, 1 - fog * .7))
        button.style.filter = fog ? `blur(${fog * 8}px)` : 'none'
        button.style.transitionDuration = animate && !reduced.matches ? `${animationDuration}s` : '0ms'
        button.setAttribute('aria-pressed', String(selected === i))
        button.style.zIndex = String(selected === i ? 30 : 12 - i)
      })
    }
    const resize = new ResizeObserver(() => pose(false))
    resize.observe(host)
    const move = (event: PointerEvent) => {
      if (reduced.matches || selected !== -1 || !event.isPrimary) return
      const rect = host.getBoundingClientRect()
      stage.style.setProperty('--pc-tilt-x', `${-((event.clientY - rect.top) / rect.height - .5) * mouseSensitivity}deg`)
      stage.style.setProperty('--pc-tilt-y', `${((event.clientX - rect.left) / rect.width - .5) * mouseSensitivity}deg`)
      if (enableMagneticAttraction) buttons.forEach((button) => {
        const box = button.getBoundingClientRect()
        const dx = event.clientX - (box.left + box.width / 2)
        const dy = event.clientY - (box.top + box.height / 2)
        const distance = Math.hypot(dx, dy)
        const gain = distance ? Math.max(0, 1 - distance / 500) * magneticStrength / distance : 0
        button.style.setProperty('--pc-magnet-x', `${dx * gain}px`)
        button.style.setProperty('--pc-magnet-y', `${dy * gain}px`)
      })
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => { stage.style.setProperty('--pc-active', '1') })
    }
    const leave = () => {
      stage.style.setProperty('--pc-tilt-x', '0deg'); stage.style.setProperty('--pc-tilt-y', '0deg')
      buttons.forEach((button) => { button.style.setProperty('--pc-magnet-x', '0px'); button.style.setProperty('--pc-magnet-y', '0px') })
    }
    pose(true)
    interactionRoot.addEventListener('pointermove', move)
    interactionRoot.addEventListener('pointerleave', leave)
    interactionRoot.addEventListener('pointercancel', leave)
    view.addEventListener('resize', () => pose(false))
    return () => { cancelAnimationFrame(raf); resize.disconnect(); interactionRoot.removeEventListener('pointermove', move); interactionRoot.removeEventListener('pointerleave', leave); interactionRoot.removeEventListener('pointercancel', leave) }
  }, [images.length, cardCount, cardWidth, cardHeight, perspective, mouseSensitivity, layout, rotation, enableDepthFog, fogIntensity, enableMagneticAttraction, magneticStrength, animationDuration, focusScale, horizontalSpread, verticalSpread, videoCards, selected])

  useEffect(() => {
    const videos = root.current?.querySelectorAll<HTMLVideoElement>('.parallax-video')
    videos?.forEach((video) => {
      if (!videoAutoplay) {
        video.pause()
        return
      }
      void video.play().catch(() => {})
    })
  }, [videoAutoplay, images.length])

  function navigate(event: KeyboardEvent<HTMLElement>, index: number) {
    if (event.key === 'Escape') { setSelected(-1); return }
    const target = event.key === 'ArrowLeft' ? (index + cards.length - 1) % cards.length : event.key === 'ArrowRight' ? (index + 1) % cards.length : event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : undefined
    if (target === undefined) return
    event.preventDefault(); root.current?.querySelectorAll<HTMLElement>('.parallax-card')[target]?.focus()
  }

  return <div ref={root} className={`parallax-cards ${className}`} style={{ perspective }}>
    <div ref={scene} className="parallax-scene">
      {cards.map((url, index) => <div key={`${url}-${index}`} className="parallax-card" role={videoCards ? 'group' : 'button'} tabIndex={videoCards ? undefined : 0} aria-label={alts[index] || `Foto ${index + 1}`} aria-pressed={videoCards ? undefined : selected === index} onKeyDown={videoCards ? undefined : (event) => navigate(event, index)} onPointerDown={videoCards ? undefined : (event) => { if (event.isPrimary && event.button === 0) { setSelected(index); onCardClick?.(index, url) } }} onClick={videoCards ? undefined : () => { setSelected(selected === index ? -1 : index); onCardClick?.(index, url) }} style={{ width: cardWidth, height: cardHeight, borderRadius: radius, padding: frame, background: frameColor || (theme === 'dark' ? '#151515' : '#f2f2f2'), boxShadow: `0 25px 50px -12px rgb(0 0 0 / ${clamp(shadow, 0, 2) * .25})`, '--pc-position': imagePosition, '--pc-gray': grayscale } as CSSProperties}>{videoCards ? <video className="parallax-video" src={url} aria-label={alts[index] || `Reel ${index + 1} de MYOVA`} muted autoPlay={videoAutoplay} loop playsInline preload={videoAutoplay ? 'auto' : 'none'} /> : <span className="parallax-photo" aria-hidden="true" style={{ backgroundImage: `url(${JSON.stringify(url)})`, backgroundPosition: imagePosition, filter: grayscale ? `grayscale(${clamp(grayscale, 0, 1)})` : undefined }} />}</div>)}
    </div>
  </div>
}
