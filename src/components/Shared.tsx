import { ArrowUpRight } from 'lucide-react'
import Magnet from './react-bits/Magnet'
import Navigation6 from './Navigation6'

export function Logo() {
  return (
    <a className="logo" href="#inicio" aria-label="MYOVA, inicio">
      <img width="600" height="450" src="/media/logo.svg" alt="MYOVA" />
    </a>
  )
}
export function Appointment() {
  return (
    <Magnet
      style={{ display: undefined }}
      wrapperClassName="button-magnet"
      padding={80}
      magnetStrength={12}
      maxOffset={7}
    >
      <a className="button" href="#cita">
        Agenda tu valoración <ArrowUpRight />
      </a>
    </Magnet>
  )
}
export function Photo({
  id,
  alt,
  priority = false,
}: {
  id: number
  alt: string
  priority?: boolean
}) {
  return (
    <img
      className="shot"
      src={'/media/' + id + '-800.webp'}
      srcSet={[480, 800, 1024].map((w) => '/media/' + id + '-' + w + '.webp ' + w + 'w').join(', ')}
      sizes="(max-width:899px) 100vw, (max-width:1500px) 44vw, 700px"
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      width="768"
      height="1024"
    />
  )
}
export function Header() {
  return <Navigation6 />
}
