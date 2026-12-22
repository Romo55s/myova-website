import { useEffect } from 'react'

export function useMotion() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (!window.IntersectionObserver || !Element.prototype.animate) return
    const running = new Set<Animation>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const target = entry.target
          observer.unobserve(target)
          if (reduced.matches || target.getBoundingClientRect().top < 80) continue
          const customDelay = target.getAttribute('data-motion-delay')
          const delay = customDelay !== null
            ? Number(customDelay)
            : target.matches('figure:nth-child(2)')
            ? 85
            : target.matches('figure:nth-child(3)')
              ? 140
              : 0
          const anim = target.animate(
            [
              { opacity: 0.22, transform: 'translateY(14px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 620,
              delay,
              fill: 'backwards',
              easing: 'cubic-bezier(.22,1,.36,1)',
            },
          )
          running.add(anim)
          anim.onfinish = anim.oncancel = () => running.delete(anim)
        }
      },
      { rootMargin: '0px 0px -2% 0px' },
    )
    document
      .querySelectorAll('.reveal,.copy,.booking-heading,.faq h2,.service-title,[data-motion-reveal]')
      .forEach((node) => observer.observe(node))
    function stop() {
      running.forEach((anim) => anim.cancel())
    }
    reduced.addEventListener('change', stop)
    return () => {
      observer.disconnect()
      stop()
      reduced.removeEventListener('change', stop)
    }
  }, [])
}
