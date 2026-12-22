import { SiWhatsapp } from '@icons-pack/react-simple-icons'
import { ArrowUpRight } from 'lucide-react'
import Cal, { getCalApi } from '@calcom/embed-react'
import { useEffect } from 'react'
import { clinic, contact } from '../data'

const calcomEventUrl = import.meta.env.VITE_CALCOM_EVENT_URL
const calcomLink = (() => {
  if (!calcomEventUrl) return undefined
  try {
    const url = new URL(calcomEventUrl)
    if (!['cal.com', 'app.cal.com'].includes(url.hostname.toLowerCase())) return undefined
    return url.pathname.split('/').filter(Boolean).join('/') || undefined
  } catch {
    return undefined
  }
})()

export function Booking() {
  useEffect(() => {
    if (!calcomLink) return
    let cancelled = false
    const viewport = window.matchMedia('(max-width: 760px)')
    let updateUi: (() => void) | undefined
    void getCalApi({ namespace: 'myova' }).then((cal) => {
      if (cancelled) return
      updateUi = () => cal('ui', {
        theme: 'light',
        cssVarsPerTheme: {
          light: { 'cal-brand': '#5e7d9e' },
          dark: { 'cal-brand': '#5c80a4' },
        },
        hideEventTypeDetails: viewport.matches,
        layout: 'month_view',
      })
      updateUi()
      viewport.addEventListener('change', updateUi)
    }).catch(() => {
      // The booking content remains usable if Cal.com is blocked or unavailable.
    })
    return () => {
      cancelled = true
      if (updateUi) viewport.removeEventListener('change', updateUi)
    }
  }, [])

  return (
    <section className="booking" id="cita">
      <div className="wrap booking-grid">
        <div className="booking-copy">
          <h2>Agenda tu valoración.</h2>
          <p className="visit">
            ¿Es tu primera visita? Cuéntale a Magda qué te gustaría volver a hacer y qué días
            puedes acudir.
          </p>
          <a className="text-link ruled" href="#ubicacion">
            Ver horarios y ubicación <ArrowUpRight aria-hidden="true" />
          </a>
          <div className="booking-info-list">
            <a className="booking-info-card" href={contact} target="_blank" rel="noopener noreferrer">
              <span className="booking-info-icon"><SiWhatsapp size={22} color="currentColor" aria-hidden="true" /></span>
              <span className="booking-info-copy">
                <strong>WhatsApp</strong>
                <small>Escribe para consultar disponibilidad</small>
                <b>{clinic.phone}</b>
              </span>
              <ArrowUpRight className="booking-info-arrow" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="booking-calendar">
          {calcomLink ? (
            <div className="cal-embed">
              <Cal
                namespace="myova"
                calLink={calcomLink}
                style={{ width: '100%', height: '100%', overflow: 'scroll' }}
                config={{
                  layout: 'month_view',
                  useSlotsViewOnSmallScreen: 'true',
                  theme: 'light',
                }}
              />
            </div>
          ) : (
            <div className="booking-details-card" aria-label="Horarios de atención">
              <div className="booking-availability">
                <h3>Horarios de atención</h3>
                <dl className="booking-hours">
                  {clinic.hours.map(([day, time]) => (
                    <div key={day}>
                      <dt>{day}</dt>
                      <dd>{time}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
