import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Accessibility, Activity, Dumbbell, HeartPulse, type LucideIcon } from 'lucide-react'
import { groups, services } from '../data'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const icons: LucideIcon[] = [HeartPulse, Activity, Dumbbell, Accessibility]
gsap.registerPlugin(ScrollTrigger)

export default function Features9() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const id = useId()
  const sectionRef = useRef<HTMLElement | null>(null)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const group = groups[active]

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        })

        timeline
          .fromTo(
            '.features9-art',
            { autoAlpha: 0, y: 18, scale: 0.985 },
            { autoAlpha: 1, y: 0, scale: 1, duration: 0.68, ease: 'power3.out', immediateRender: false },
          )
          .fromTo(
            '.features9-tab',
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.055, ease: 'power3.out', immediateRender: false },
            '-=0.36',
          )
          .fromTo(
            '.features9-intro h2, .features9-intro > p',
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.08, ease: 'power3.out', immediateRender: false },
            '-=0.12',
          )
          .fromTo(
            '.features9-panel li',
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.34, stagger: 0.05, ease: 'power3.out', immediateRender: false },
            '-=0.14',
          )
          .fromTo(
            '.features9-cta',
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.34, ease: 'power3.out', immediateRender: false },
            '-=0.12',
          )
      }, section)

      return () => context.revert()
    })

    return () => media.revert()
  }, [])

  function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
    let next = active
    if (event.key === 'ArrowRight') next = (active + 1) % groups.length
    else if (event.key === 'ArrowLeft') next = (active - 1 + groups.length) % groups.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = groups.length - 1
    else return
    event.preventDefault()
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <section ref={sectionRef} className="services" id="servicios" aria-labelledby={`${id}-heading`}>
      <div className="wrap features9">
        <div className="features9-layout">
          <div className="features9-visual">
            <div className="features9-art" aria-hidden="true">
              <div className="features9-orbit" />
              <img
                src="/media/runner.webp"
                width="671"
                height="556"
                alt=""
                loading="eager"
              />
            </div>
          </div>

          <div className="features9-content">
            <div className="features9-tabs" role="tablist" aria-label="Áreas de servicio">
              {groups.map(({ title }, index) => {
                const Icon = icons[index]
                const selected = active === index
                return (
                  <button
                    key={title}
                    ref={(element) => { tabs.current[index] = element }}
                    id={`${id}-tab-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${id}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(index)}
                    onKeyDown={moveTab}
                    className={`features9-tab${selected ? ' is-active' : ''}`}
                  >
                    <span className="features9-tab-icon">
                      <motion.span
                        key={selected ? `active-${index}` : `idle-${index}`}
                        initial={reduce ? false : { opacity: 0.65, scale: 0.86, rotate: -8 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={{ duration: 0.28, ease: EASE }}
                      >
                        <Icon aria-hidden="true" strokeWidth={1.55} />
                      </motion.span>
                    </span>
                    <span>{title}</span>
                  </button>
                )
              })}
            </div>

            <div className="features9-intro">
              <h2 id={`${id}-heading`}>
                ¿En qué podemos <em>ayudarte?</em>
              </h2>
              <p>Explora las áreas de atención y los servicios publicados por MYOVA.</p>
            </div>

            <motion.div
              key={active}
              id={`${id}-panel`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${active}`}
              tabIndex={0}
              initial={{ opacity: 0, y: reduce ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.32, ease: EASE }}
              className="features9-panel"
            >
              <ul>
                {group.ids.map((serviceId) => (
                  <li key={serviceId}>{services[serviceId]}</li>
                ))}
              </ul>
            </motion.div>

            <a className="button features9-cta" href="#cita">
              Consulta disponibilidad <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
