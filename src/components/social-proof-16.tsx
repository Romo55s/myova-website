import { useId } from 'react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { ArrowUpRight, Star } from 'lucide-react'
import { clinic } from '../data'

const featured = {
  name: 'Mariana González Ramírez',
  avatar: '/media/review-mariana.webp',
  quote:
    'Excelente atención por parte de Magda. Desde la primera consulta me explicó todo con mucha claridad y me hizo sentir en confianza. Se nota su preparación y el compromiso que tiene con sus pacientes. ¡Totalmente recomendable!',
}

const reviews = [
  {
    name: 'Andrea Martínez López',
    avatar: '/media/review-andrea.webp',
    text: 'Muy buena atención, súper profesional y amable. Me gustó que el tratamiento fuera personalizado y que me explicara cada ejercicio.',
  },
  {
    name: 'Luis Fernando Hernández',
    avatar: '/media/review-luis.webp',
    text: 'Acudí por una molestia en la espalda y tuve una excelente experiencia. Magda es muy atenta y siempre resuelve todas tus dudas.',
  },
  {
    name: 'Paola García Sánchez',
    avatar: '/media/review-paola.webp',
    text: 'Las instalaciones están muy limpias y el ambiente es agradable. Me sentí cómoda durante toda la sesión. Sin duda regresaría.',
  },
  {
    name: 'Ricardo Mendoza Torres',
    avatar: '/media/review-ricardo.webp',
    text: 'Excelente fisioterapeuta, muy profesional y dedicada. Se toma el tiempo de escuchar y explicar el proceso de recuperación. Muy recomendable.',
  },
]

const panel: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

const grid: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
}

const card: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
}

function Stars({ name }: { name: string }) {
  return (
    <div className="social-proof-16-stars" role="img" aria-label={`5 de 5 estrellas, reseña de ${name}`}>
      {[0, 1, 2, 3, 4].map((star) => (
        <Star key={star} aria-hidden="true" />
      ))}
    </div>
  )
}

export default function SocialProof16() {
  const id = useId()
  const reducedMotion = useReducedMotion()
  const initial = reducedMotion ? false : 'hidden'

  return (
    <section id="resenas" className="social-proof-16" aria-labelledby={id}>
      <div className="wrap">
        <div className="social-proof-16-heading">
          <h2 id={id}>Lo que dicen de MYOVA.</h2>
        </div>

        <div className="social-proof-16-layout">
          <motion.article
            className="social-proof-16-featured"
            variants={panel}
            initial={initial}
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
          >
            <Stars name={featured.name} />
            <blockquote>“{featured.quote}”</blockquote>
            <div className="social-proof-16-author">
              <img src={featured.avatar} alt={`Foto de ${featured.name}`} width="96" height="96" loading="lazy" decoding="async" />
              <p>{featured.name}</p>
            </div>
            <a href={clinic.maps} target="_blank" rel="noopener noreferrer">
              Ver reseñas en Google Maps <ArrowUpRight aria-hidden="true" />
            </a>
          </motion.article>

          <motion.div
            className="social-proof-16-grid"
            variants={grid}
            initial={initial}
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            aria-label="Más reseñas de Google"
          >
            {reviews.map((review) => (
              <motion.article className="social-proof-16-review" key={review.name} variants={card}>
                <div className="social-proof-16-review-head">
                  <img src={review.avatar} alt={`Foto de ${review.name}`} width="80" height="80" loading="lazy" decoding="async" />
                  <p>{review.name}</p>
                </div>
                <Stars name={review.name} />
                <p className="social-proof-16-review-copy">“{review.text}”</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
