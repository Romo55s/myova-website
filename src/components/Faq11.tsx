import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import { clinic, contact, questions } from '../data'

const ease = [0.22, 1, 0.36, 1] as const

export default function Faq11() {
  const id = useId()
  const reduceMotion = useReducedMotion()
  const [active, setActive] = useState(0)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const [question, answer] = questions[active]

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null
    if (event.key === 'ArrowDown') next = (index + 1) % questions.length
    if (event.key === 'ArrowUp') next = (index + questions.length - 1) % questions.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = questions.length - 1
    if (next === null) return
    event.preventDefault()
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <section className="faq11" id="preguntas" aria-labelledby={`${id}-heading`}>
      <div className="wrap faq11-inner">
        <motion.div
          className="faq11-header"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-64px' }}
          transition={{ duration: 0.55, ease }}
        >
          <h2 id={`${id}-heading`}>Preguntas frecuentes</h2>
          <p>Te cuento sobre las valoraciones, los servicios que ofrezco y mi consultorio.</p>
        </motion.div>

        <div className="faq11-grid">
          <motion.div
            className="faq11-question-column"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-64px' }}
            transition={{ duration: 0.55, ease, delay: 0.05 }}
          >
            <div className="faq11-tabs" role="tablist" aria-orientation="vertical" aria-label="Preguntas frecuentes">
              {questions.map(([itemQuestion], index) => {
                const selected = index === active
                return (
                  <div className="faq11-item" key={itemQuestion}>
                    <button
                      ref={(node) => { tabs.current[index] = node }}
                      id={`${id}-tab-${index}`}
                      className={`faq11-tab${selected ? ' is-active' : ''}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`${id}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(index)}
                      onKeyDown={(event) => onKeyDown(event, index)}
                    >
                      <span>{itemQuestion}</span>
                      <Plus className="faq11-plus" aria-hidden="true" strokeWidth={1.7} />
                      <ArrowRight className="faq11-arrow" aria-hidden="true" strokeWidth={1.7} />
                    </button>
                    <AnimatePresence initial={false}>
                      {selected && (
                        <motion.div
                          className="faq11-mobile-answer"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: reduceMotion ? 0 : 0.32, ease }}
                        >
                          <p>{questions[index][1]}</p>
                          <div className="faq11-mobile-signature">
                            <img src="/media/magda-640.webp" width="64" height="64" alt="" />
                            <span><strong>Magda Núñez</strong><small>{clinic.education}</small></span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
            <p className="faq11-contact">
              ¿Tienes otra pregunta?{' '}
              <a href={contact} target="_blank" rel="noopener noreferrer">
                Escríbeme por WhatsApp <ArrowUpRight aria-hidden="true" />
              </a>
            </p>
          </motion.div>

          <motion.div
            className="faq11-answer-pane"
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-64px' }}
            transition={{ duration: 0.55, ease, delay: 0.1 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="faq11-answer-content"
                key={active}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
                transition={{ duration: reduceMotion ? 0 : 0.24, ease }}
              >
                <h3>{question}</h3>
                <p className="faq11-answer-text">{answer}</p>
                <div className="faq11-signature">
                  <img src="/media/magda-640.webp" width="84" height="84" alt="Magda Núñez en MYOVA" />
                  <span><strong>Magda Núñez</strong><small>{clinic.education}</small></span>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
