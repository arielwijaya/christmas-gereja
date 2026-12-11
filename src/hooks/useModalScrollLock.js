import { useEffect } from 'react'
import { useLenis } from 'lenis/react'

export function useModalScrollLock(isOpen) {
  const lenis = useLenis()

  useEffect(() => {
    if (!isOpen) return undefined

    const bodyOverflow = document.body.style.overflow
    const documentOverflow = document.documentElement.style.overflow
    const lenisWasStopped = lenis?.isStopped

    lenis?.stop()
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = documentOverflow
      if (!lenisWasStopped) lenis?.start()
    }
  }, [isOpen, lenis])
}
