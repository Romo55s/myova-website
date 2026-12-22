import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { SiFacebook, SiInstagram, SiWhatsapp } from '@icons-pack/react-simple-icons'
import { clinic, contact, facebookPage, links } from '../data'

const socialIcons = { whatsapp: SiWhatsapp, instagram: SiInstagram, facebook: SiFacebook }
type SocialKey = keyof typeof socialIcons
type FooterLink = { text: string; href: string; external?: boolean; icon?: SocialKey }

const columns: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: 'Explora MYOVA',
    links: links.slice(0, 4).map(([text, id]) => ({ text, href: `#${id}` })),
  },
  {
    title: 'Información',
    links: [
      { text: 'Preguntas frecuentes', href: '#preguntas' },
      { text: 'Agenda tu valoración', href: '#cita' },
      { text: 'Cómo llegar', href: clinic.maps, external: true },
    ],
  },
  {
    title: 'Contacto',
    links: [
      { text: `WhatsApp · ${clinic.phone}`, href: contact, external: true, icon: 'whatsapp' },
      { text: clinic.handle, href: clinic.instagram, external: true, icon: 'instagram' },
      { text: 'Facebook', href: facebookPage, external: true, icon: 'facebook' },
    ],
  },
]

const footerVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
}
const gridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
}

export default function Footer1() {
  const reducedMotion = useReducedMotion()

  return (
    <footer className="myova-footer">
      <div className="wrap myova-footer-inner">
        <motion.div
          className="myova-footer-grid"
          variants={gridVariants}
          initial={reducedMotion ? 'visible' : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, margin: '-48px' }}
        >
          <motion.div className="myova-footer-brand" variants={footerVariants}>
            <a className="logo" href="#inicio" aria-label="MYOVA, inicio">
              <img width="600" height="450" src="/media/logo-white.svg" alt="MYOVA" />
            </a>
            <div className="myova-footer-brand-copy">
              <h2>{clinic.name}</h2>
              <p>Fisioterapia en Aguascalientes.</p>
            </div>
            <dl className="myova-footer-hours" aria-label="Horario publicado en el letrero">
              {clinic.hours.map(([day, time]) => (
                <div key={day}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          {columns.map((column) => (
            <motion.nav
              className="myova-footer-column"
              aria-label={column.title}
              key={column.title}
              variants={footerVariants}
            >
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.text}>
                    <a
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                    >
                      {link.icon ? (() => {
                        const Icon = socialIcons[link.icon]
                        return <Icon className="myova-footer-social-icon" aria-hidden="true" />
                      })() : null}
                      {link.text}
                      {!link.icon && link.external ? (
                        <ArrowUpRight aria-hidden="true" />
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.nav>
          ))}
        </motion.div>

        <div className="myova-footer-wordmark" aria-hidden="true">MYOVA</div>
      </div>
    </footer>
  )
}
