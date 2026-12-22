import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import GradientCarousel from './react-bits/gradient-carousel'
import { clinic } from '../data'

const reelIds = [
  'DYFyBPexQcQ', 'DY0OEZnRWLV', 'DZyjYRAxITJ', 'DchgTeUR_BX',
  'DdCwT1lR2xZ', 'Dew8tFhxvWQ', 'DgLLg1YREBN', 'DgYEymOh7Us',
]
const reelPosters = reelIds.map((id) => `/videos/posters/${id}.jpg`)
const reelVideos = reelIds.map((id) => `/videos/${id}.mp4`)
const reelAlts = reelIds.map((_, index) => `Reel ${index + 1} de MYOVA`)

export function Space() {
  const [playingReel, setPlayingReel] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (playingReel !== null) {
      if (!dialog.open) dialog.showModal()
      void videoRef.current?.play().catch(() => {})
    } else if (dialog.open) {
      dialog.close()
    }
  }, [playingReel])

  return (
    <section id="reels" className="space">
      <div className="wrap space-editorial">
        <div className="space-editorial-heading">
          <div>
            <h2>Ejercicio y consultorio</h2>
          </div>
          <p className="space-editorial-intro">
            Videos de ejercicios y del espacio de atención.
          </p>
        </div>
        <div className="space-carousel-stage">
          <GradientCarousel
            images={reelPosters}
            alts={reelAlts}
            videos={reelVideos}
            cardWidth={260}
            cardAspectRatio={9 / 16}
            cardRadius={4}
            cardGap={10}
            maxRotationDegrees={20}
            maxDepthPx={110}
            minScale={0.86}
            backgroundBlur={22}
            gradientSize={0.78}
            gradientIntensity={0.32}
            drift={0}
            grain={0.08}
            depthBlur={0.6}
            shadow={0.55}
            hoverTurn={0.2}
            autoplay={0}
            theme="light"
            ariaLabel="Reels de MYOVA"
            onCardClick={(index) => {
              setPlayingReel(index)
            }}
          />
        </div>
        <div className="space-reels-meta">
          <a href={clinic.instagram} target="_blank" rel="noopener noreferrer">
            Ver perfil de MYOVA <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
      <dialog
        className="reel-dialog"
        ref={dialogRef}
        aria-label="Video de MYOVA"
        onClose={() => {
          videoRef.current?.pause()
          setPlayingReel(null)
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close()
        }}
      >
        {playingReel !== null && (
          <div className="reel-dialog-content">
            <div className="reel-dialog-toolbar">
              <button type="button" className="icon" aria-label="Cerrar video" onClick={() => dialogRef.current?.close()}>
                <X aria-hidden="true" />
              </button>
            </div>
            <video
              key={reelVideos[playingReel]}
              ref={videoRef}
              src={reelVideos[playingReel]}
              poster={reelPosters[playingReel]}
              controls
              autoPlay
              playsInline
              preload="metadata"
              aria-label={`Reel ${playingReel + 1} de MYOVA`}
            />
          </div>
        )}
      </dialog>
    </section>
  )
}
