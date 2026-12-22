import { ArrowRight, ArrowUpRight, MapPin, Plus } from 'lucide-react'
import { clinic } from './data'
import { Header, Photo } from './components/Shared'
import { Hero } from './components/Hero'
import { Space } from './components/Space'
import SocialProof16 from './components/social-proof-16'
import { Consultorio } from './components/Consultorio'
import { Booking } from './components/Booking'
import Footer1 from './components/Footer1'
import Faq11 from './components/Faq11'
import Features9 from './components/features-9'
import { useMotion } from './useMotion'

function Magda() {
  return (
    <section id="magda" className="bio">
      <div className="wrap split">
        <div className="feature reveal">
          <Photo id={2} alt="Magda Núñez en la consulta de MYOVA" />
          <div className="detail">
            <Photo id={4} alt="Magda con una banda de resistencia y una mancuerna" />
          </div>
        </div>
        <div className="copy">
          <h2>
            Fisioterapia <em>a tu ritmo.</em>
          </h2>
          <p>
            Caminar con más confianza, volver a entrenar o subir las escaleras de casa. ¿Qué
            movimiento es importante para ti?
          </p>
          <p>
            Me formé en Terapia Física en la Universidad Autónoma de Aguascalientes. En MYOVA
            atiendo a personas de todas las edades, con especial atención al dolor crónico, la
            readaptación y el ejercicio.
          </p>
          <a className="text-link ruled" href="#servicios">
            Explora los servicios <ArrowRight />
          </a>
        </div>
      </div>
    </section>
  )
}

function Location() {
  return (
    <section id="ubicacion" className="location">
      <div className="wrap location-layout">
        <div className="location-copy">
          <h2 data-motion-reveal>Nos encuentras aquí.</h2>
        </div>
        <div className="location-facts">
          <address data-motion-reveal data-motion-delay="70">{clinic.address}</address>
          <div className="location-hours">
            <dl aria-label="Horario de atención publicado en el letrero">
              {clinic.hours.map(([day, time], index) => (
                <div key={day} data-motion-reveal data-motion-delay={String(140 + index * 70)}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="location-media">
          <div className="location-map-card" data-motion-reveal data-motion-delay="180">
            <div className="location-map-heading">
              <p><MapPin aria-hidden="true" /> Mapa de la zona</p>
              <a href={clinic.maps} target="_blank" rel="noopener noreferrer">
                Abrir en Google Maps <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
            <div className="location-map">
              <iframe
                title="Mapa de Google Maps para llegar a MYOVA, Prolongación Libertad 640, Aguascalientes"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(clinic.address)}&z=16&output=embed`}
                width="600"
                height="450"
                loading="eager"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
              <div className="location-map-caption" aria-hidden="true">
                <MapPin />
                <span><strong>MYOVA</strong><small>Prolongación Libertad 640</small></span>
              </div>
            </div>
          </div>
          <div className="location-photo feature" data-motion-reveal data-motion-delay="280">
            <Photo id={6} alt="Fachada blanca de MYOVA en Prolongación Libertad 640" />
          </div>
        </div>
      </div>
    </section>
  )
}
function Questions() {
  return <Faq11 />
}
export default function App() {
  useMotion()
  return (
    <div id="inicio">
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        <Hero />
        <Magda />
        <Features9 />
        <Consultorio />
        <SocialProof16 />
        <Location />
        <Space />
        <Questions />
        <Booking />
      </main>
      <Footer1 />
    </div>
  )
}

