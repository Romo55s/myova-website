import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { inquiry, links } from '../data'
import Magnet from './react-bits/Magnet'

function NavigationLogo() {
  return <a className="logo" href="/" aria-label="MYOVA, inicio"><img width="600" height="450" src="/media/logo.svg" alt="MYOVA" /></a>
}

function NavigationAppointment({ compact = false }: { compact?: boolean }) {
  return (
    <Magnet style={{ display: undefined }} wrapperClassName="button-magnet" padding={80} magnetStrength={12} maxOffset={7}>
      <a className="button" href="#cita">
        {compact ? <><span className="rb-header-cta-full">{'Agenda tu valoraci\u00f3n'}</span><span className="rb-header-cta-short">Agendar</span></> : 'Agenda tu valoraci\u00f3n'}
        <ArrowUpRight />
      </a>
    </Magnet>
  )
}
const menuImages = [
  '/media/4-800.webp',
  '/media/2-800.webp',
  '/media/7-800.webp',
  '/media/2-800.webp',
]
const primaryLinks = [
  ['Videos', 'reels'],
  ...links.filter(([, id]) => id === 'ubicacion' || id === 'preguntas'),
]
const secondaryLinks = ['servicios', 'magda', 'consultorio', 'resenas'].flatMap((id) => links.filter(([, linkId]) => linkId === id))

export default function Navigation6() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [isPreviewVisible, setIsPreviewVisible] = useState(false)
  const menuRef = useRef<HTMLElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const cursorX = useMotionValue(0)
  const cursorY = useMotionValue(0)
  const smoothCursorX = useSpring(cursorX, { stiffness: 250, damping: 24 })
  const smoothCursorY = useSpring(cursorY, { stiffness: 250, damping: 24 })
  const previewX = useMotionValue(0)
  const previewY = useMotionValue(0)
  const smoothPreviewX = useSpring(previewX, { stiffness: 150, damping: 25 })
  const smoothPreviewY = useSpring(previewY, { stiffness: 150, damping: 25 })

  useEffect(() => {
    if (!isMenuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const firstLink = menuRef.current?.querySelector<HTMLAnchorElement>('.rb-menu-link')
    firstLink?.focus({ preventScroll: true })
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsMenuOpen(false)
      }
      if (event.key !== 'Tab' || !menuRef.current) return
      const focusable = [...menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable.at(-1)!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [isMenuOpen])

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }, [])

  const handlePointerMove = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    if (window.matchMedia('(max-width: 990px)').matches) return
    if (closeTimer.current) clearTimeout(closeTimer.current)
    cursorX.set(event.clientX)
    cursorY.set(event.clientY)
    const bounds = event.currentTarget.getBoundingClientRect()
    previewX.set(((event.clientX - bounds.left - bounds.width / 2) / (bounds.width / 2)) * 14)
    previewY.set(((event.clientY - bounds.top - bounds.height / 2) / (bounds.height / 2)) * 14)
    setHoveredIndex(index)
    setIsPreviewVisible(true)
  }

  const hidePreview = () => {
    closeTimer.current = setTimeout(() => {
      setHoveredIndex(null)
      setIsPreviewVisible(false)
      previewX.set(0)
      previewY.set(0)
    }, 70)
  }

  const closeMenu = () => {
    setIsMenuOpen(false)
    setHoveredIndex(null)
    setIsPreviewVisible(false)
  }

  return (
    <>
      <header className="rb-header">
        <div className="wrap bar rb-header-inner">
          <NavigationLogo />
          <nav className="rb-header-links" aria-label="Principal">
            {primaryLinks.map(([label, id]) => <a key={id} href={'#' + id}>{label}</a>)}
          </nav>
          <div className="rb-header-action"><NavigationAppointment compact /></div>
          <button
            ref={triggerRef}
            type="button"
            className="rb-menu-trigger"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Abrir menú de navegación"
            aria-haspopup="dialog"
            aria-expanded={isMenuOpen}
            aria-controls="myova-navigation-menu"
          >
            <Menu aria-hidden="true" />
            <span>Menú</span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.section
            ref={menuRef}
            id="myova-navigation-menu"
            className="rb-menu-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Navegación de MYOVA"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="rb-menu-top wrap">
              <NavigationLogo />
              <button type="button" className="rb-menu-trigger" onClick={closeMenu} aria-label="Cerrar menú">
                <X aria-hidden="true" />
                <span>Cerrar</span>
              </button>
            </div>
            <div className="rb-menu-body wrap">
              <p className="rb-menu-eyebrow">Explora MYOVA</p>
              <nav className="rb-menu-links" aria-label="Secciones">
                {secondaryLinks.map(([label, id], index) => (
                  <motion.a
                    className={index === 0 ? 'rb-menu-link rb-menu-link-featured' : 'rb-menu-link'}
                    key={id}
                    href={'#' + id}
                    onClick={closeMenu}
                    onMouseEnter={(event) => handlePointerMove(event, index)}
                    onMouseMove={(event) => handlePointerMove(event, index)}
                    onMouseLeave={hidePreview}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.34, delay: 0.05 + index * 0.045, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span>{label}</span><ArrowUpRight aria-hidden="true" />
                  </motion.a>
                ))}
              </nav>
              <div className="rb-menu-bottom">
                <div>
                  <span>MYOVA · Fisioterapia</span>
                  <p>Prolongación Libertad 640 · Aguascalientes</p>
                </div>
                <a className="rb-menu-contact" href={inquiry} target="_blank" rel="noreferrer">
                  Consultar disponibilidad por WhatsApp <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
            <motion.div
              className="rb-menu-preview"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: isPreviewVisible ? 1 : 0, scale: isPreviewVisible ? 1 : 0.92 }}
              transition={{ duration: 0.16 }}
              style={{ x: smoothCursorX, y: smoothCursorY }}
            >
              <AnimatePresence mode="wait" initial={false}>
                {hoveredIndex !== null && (
                  <motion.img
                    key={hoveredIndex}
                    src={menuImages[hoveredIndex]}
                    alt=""
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    style={{ x: smoothPreviewX, y: smoothPreviewY }}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}
