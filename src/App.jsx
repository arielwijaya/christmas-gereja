import { useEffect } from 'react'
import { Route, Routes } from 'react-router'
import { ReactLenis, useLenis } from 'lenis/react'
import gsap from 'gsap'
import 'lenis/dist/lenis.css'

import DinnerPartyPage from './features/dinner-party/DinnerPartyPage'
import { useCurrentYear } from './hooks/useCurrentYear'
import './App.css'

function LenisGsapSync() {
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis) return

    function update(time) {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(update)
    }
  }, [lenis])

  return null
}

function App() {
  const currentYear = useCurrentYear()

  useEffect(() => {
    document.title = `Christmas Dinner Party ${currentYear} — Kartu Pertanyaan & Undian Hadiah`
  }, [currentYear])

  return (
    <ReactLenis root options={{ autoRaf: false }}>
      <LenisGsapSync />
      <Routes>
        <Route path="/" element={<DinnerPartyPage currentYear={currentYear} />} />
        <Route
          path="/manage"
          element={<DinnerPartyPage currentYear={currentYear} showAdminEntry />}
        />
      </Routes>
    </ReactLenis>
  )
}

export default App
