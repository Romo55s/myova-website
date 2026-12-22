import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { SiWhatsapp } from '@icons-pack/react-simple-icons'
import { ArrowDown, ArrowUpRight, Building2, CalendarClock } from 'lucide-react'
import { clinic, contact } from '../data'
import { Appointment } from './Shared'
import { MorphLine } from './MorphLine'

export function Hero() {
  const heroRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap
          .timeline()
          .fromTo(
            '.lead',
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.54, ease: 'power3.out', immediateRender: false },
            0,
          )
          .fromTo(
            '.portrait img',
            { autoAlpha: 0, y: 16 },
            { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', immediateRender: false },
            0,
          )
      }, hero)

      return () => context.revert()
    })

    return () => media.revert()
  }, [])

  return (
    <>
      <section ref={heroRef} className="hero" aria-labelledby="headline">
        <div className="wrap hero-main">
          <div className="lead">
            <h1 id="headline" aria-label="¿Qué te gustaría volver a hacer?">
              ¿Qué te gustaría <MorphLine />
            </h1>
            <p className="intro">
              Soy <strong>Magda Núñez</strong>, fisioterapeuta en MYOVA. Te acompaño en tu
              recuperación con ejercicio y readaptación a tu ritmo.
            </p>
            <div className="actions">
              <Appointment />
              <a href="#servicios" className="text-link">
                Ver servicios <ArrowDown />
              </a>
            </div>
          </div>
          <div className="portrait">
            <div className="disc" />
            <img
              width={2050}
              height={2732}
              alt="LTF Magda Núñez con el uniforme azul de MYOVA"
              src="/media/magda-960.webp"
              srcSet={[640, 960, 1440, 1920]
                .map((w) => '/media/magda-' + w + '.webp ' + w + 'w')
                .join(', ')}
              sizes="(max-width:760px) 113vw, (max-width:1600px) 52vw, 900px"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>
      <div className="info">
        <div className="info-viewport">
          <div className="info-track" aria-label="Datos de MYOVA">
            {[0, 1, 2, 3].map((copy) => (
              <div className="info-group" key={copy} aria-hidden={copy > 0 ? true : undefined}>
                <a href="#ubicacion" tabIndex={copy > 0 ? -1 : undefined}>
                  <Building2 aria-hidden="true" />
                  <span>
                    <small>Consultorio</small>
                    {clinic.address.split(',')[0]}
                  </span>
                  <ArrowUpRight />
                </a>
                <a href="#ubicacion" tabIndex={copy > 0 ? -1 : undefined}>
                  <CalendarClock aria-hidden="true" />
                  <span>
                    <small>Horarios</small>Lun a vie · {clinic.hours[0][1]}
                    <br />
                    Sáb · {clinic.hours[1][1]}
                  </span>
                  <ArrowUpRight />
                </a>
                <a href={contact} tabIndex={copy > 0 ? -1 : undefined}>
                  <SiWhatsapp size={24} color="currentColor" aria-hidden="true" />
                  <span>
                    <small>WhatsApp</small>
                    {clinic.phone}
                  </span>
                  <ArrowUpRight />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

