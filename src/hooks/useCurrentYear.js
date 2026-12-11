import { useEffect, useState } from 'react'
import { getCurrentYear } from '../features/dinner-party/data'

export function useCurrentYear() {
  const [year, setYear] = useState(getCurrentYear)

  useEffect(() => {
    let timeoutId

    function scheduleYearUpdate() {
      const now = new Date()
      const nextYear = new Date(now.getFullYear() + 1, 0, 1)
      timeoutId = window.setTimeout(() => {
        setYear(getCurrentYear())
        scheduleYearUpdate()
      }, nextYear.getTime() - now.getTime() + 50)
    }

    scheduleYearUpdate()
    return () => window.clearTimeout(timeoutId)
  }, [])

  return year
}
