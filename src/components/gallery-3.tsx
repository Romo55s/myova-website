import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import './gallery-3.css'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type Photo = {
  title: string
  place: string
  note: string
  photo: string
  alt: string
  width: number
  height: number
}

type Collection = {
  label: string
  photos: Photo[]
}

const collections: Collection[] = [
  {
    label: 'Interior',
    photos: [
      {
        title: 'Recepción',
        place: 'Aguascalientes, Ags.',
        note: 'Banco, plantas y logotipo de MYOVA en la recepción.',
        photo: '/media/08-recepcion-hq.webp',
        alt: 'Banco, plantas y logotipo de MYOVA en la recepción del consultorio',
        width: 2000,
        height: 2667,
      },
      {
        title: 'Área de ejercicio',
        place: 'Aguascalientes, Ags.',
        note: 'Bandas, pelotas y colchonetas en el área de ejercicio.',
        photo: '/media/07-consultorio-hq.webp',
        alt: 'Área de ejercicio de MYOVA con bandas, pelotas y colchonetas',
        width: 2000,
        height: 2667,
      },
      {
        title: 'Espejo y bandas',
        place: 'Aguascalientes, Ags.',
        note: 'El espejo y las bandas forman parte del equipo visible en el consultorio.',
        photo: '/media/09-espejo-hq.webp',
        alt: 'Espejo, bandas y equipo de ejercicio dentro del consultorio MYOVA',
        width: 2000,
        height: 2653,
      },
    ],
  },
  {
    label: 'Fachada',
    photos: [
      {
        title: 'Entrada de MYOVA',
        place: 'Aguascalientes, Ags.',
        note: 'Fachada blanca con el acceso abierto al consultorio.',
        photo: '/media/06-fachada-hq.webp',
        alt: 'Fachada de MYOVA con el acceso abierto al consultorio',
        width: 2000,
        height: 2667,
      },
      {
        title: 'Letrero exterior',
        place: 'Aguascalientes, Ags.',
        note: 'Detalle del letrero de MYOVA sobre la entrada.',
        photo: '/media/06-letrero-zoom-hq.webp',
        alt: 'Detalle del letrero exterior de MYOVA en la fachada',
        width: 1600,
        height: 2000,
      },
    ],
  },
]

export default function Gallery3() {
  const id = useId()
  const reduce = useReducedMotion() ?? false
  const [tab, setTab] = useState(0)
  const [selected, setSelected] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const collection = collections[tab]
  const featured = collection.photos[selected]

  const choose = (index: number) => {
    setTab(index)
    setSelected(0)
  }

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = collections.length - 1
    let next = tab
    if (event.key === 'ArrowRight') next = tab === last ? 0 : tab + 1
    else if (event.key === 'ArrowLeft') next = tab === 0 ? last : tab - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return
    event.preventDefault()
    choose(next)
    tabs.current[next]?.focus()
  }

  return (
    <section id="consultorio" aria-labelledby={`${id}-heading`} className="consultorio gallery3">
      <div className="wrap">
        <header className="consultorio-heading gallery3-heading">
          <h2 id={`${id}-heading`}>Conoce el consultorio.</h2>
          <p>Un recorrido visual por el espacio de MYOVA en Aguascalientes.</p>
        </header>

        <div className="gallery3-browser">
          <div
            className="gallery3-tabs"
            role="tablist"
            aria-label="Zonas del consultorio"
            onKeyDown={onTabKey}
          >
            {collections.map((item, index) => {
              const active = index === tab
              return (
                <button
                  key={item.label}
                  ref={(node) => { tabs.current[index] = node }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${index}`}
                  aria-selected={active}
                  aria-controls={`${id}-panel`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => choose(index)}
                  className={`gallery3-tab${active ? ' is-active' : ''}`}
                >
                  {active && (
                    <motion.span
                      layoutId={`${id}-pill`}
                      transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
                      className="gallery3-tab-pill"
                    />
                  )}
                  <span className="gallery3-tab-label">{item.label}</span>
                </button>
              )
            })}
          </div>

          <div
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${tab}`}
            className="gallery3-panel"
          >
            <div className="gallery3-feature">
              <AnimatePresence initial={false}>
                <motion.img
                  key={featured.photo}
                  src={featured.photo}
                  alt={featured.alt}
                  width={featured.width}
                  height={featured.height}
                  decoding="async"
                  draggable={false}
                  initial={{ opacity: 0, scale: reduce ? 1 : 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
                  className="gallery3-feature-image"
                />
              </AnimatePresence>
            </div>

            <div className="gallery3-details">
              <div className="gallery3-caption" aria-live="polite">
                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={featured.photo}
                    initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                    transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
                  >
                    <h3>{featured.title}</h3>
                    <p className="gallery3-place">{featured.place}</p>
                    <p className="gallery3-note">{featured.note}</p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <AnimatePresence initial={false} mode="wait">
                <motion.ul
                  key={collection.label}
                  aria-label={`Fotografías: ${collection.label.toLowerCase()}`}
                  className="gallery3-thumbnails"
                >
                  {collection.photos.map((photo, index) => {
                    const active = index === selected
                    return (
                      <motion.li
                        key={photo.photo}
                        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                        animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.4, ease: EASE, delay: reduce ? 0 : index * 0.04 } }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      >
                        <button
                          type="button"
                          onClick={() => setSelected(index)}
                          aria-pressed={active}
                          aria-label={`Mostrar ${photo.title}`}
                          className={`gallery3-thumbnail${active ? ' is-active' : ''}`}
                        >
                          <img
                            src={photo.photo}
                            alt=""
                            width={photo.width}
                            height={photo.height}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                        </button>
                      </motion.li>
                    )
                  })}
                </motion.ul>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
