import { useCallback, useEffect, useRef, useState } from 'react'
import {
  dinnerPartyRepository,
  getSharedSessionLoadErrorMessage,
  SessionConflictError,
} from './DinnerPartyRepository'
import { DinnerPartySession } from './DinnerPartySession'
import { formatPrizeNo } from './data'

const QUESTION_SHUFFLE_TICKS = 10
const QUESTION_SHUFFLE_INTERVAL = 65
const PRIZE_SHUFFLE_TICKS = 12
const PRIZE_SHUFFLE_INTERVAL = 70
const REALTIME_CONNECTION_ERROR =
  'Koneksi realtime Supabase terputus. Coba muat ulang halaman.'

export function useDinnerParty() {
  const [session, setSession] = useState(() =>
    dinnerPartyRepository.isCloudEnabled
      ? new DinnerPartySession()
      : dinnerPartyRepository.load(),
  )
  const [isReady, setIsReady] = useState(!dinnerPartyRepository.isCloudEnabled)
  const [sharedLoaded, setSharedLoaded] = useState(!dinnerPartyRepository.isCloudEnabled)
  const [syncStatus, setSyncStatus] = useState(
    dinnerPartyRepository.isCloudEnabled ? 'connecting' : 'local',
  )
  const [syncError, setSyncError] = useState('')
  const [authUser, setAuthUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminVerified, setAdminVerified] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [shuffling, setShuffling] = useState(null)
  const [questionPreview, setQuestionPreview] = useState(null)
  const [prizePreview, setPrizePreview] = useState(null)
  const [questionRevealKey, setQuestionRevealKey] = useState(0)
  const [toast, setToast] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const shufflingRef = useRef(false)
  const shuffleTimerRef = useRef(null)
  const toastTimerRef = useRef(null)
  const revisionRef = useRef(null)
  const persistedSessionRef = useRef(JSON.stringify(session))
  const saveQueueRef = useRef(Promise.resolve())
  const saveGenerationRef = useRef(0)
  const resetPendingRef = useRef(false)
  const sessionRef = useRef(session)
  const canManage = !dinnerPartyRepository.isCloudEnabled || isAdmin
  const canPlay = !dinnerPartyRepository.isCloudEnabled || sharedLoaded

  useEffect(() => {
    if (!dinnerPartyRepository.isCloudEnabled) return undefined

    let active = true
    const unsubscribeRealtime = dinnerPartyRepository.watchShared(
      ({ session: remoteSession, revision }) => {
        if (!active || (revisionRef.current !== null && revision <= revisionRef.current)) {
          return
        }

        revisionRef.current = revision
        persistedSessionRef.current = JSON.stringify(remoteSession)
        setSession(remoteSession)
        setSharedLoaded(true)
        setIsReady(true)
      },
      (status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') {
          setSyncStatus((current) => (current === 'saving' ? current : 'connected'))
          setSyncError((current) =>
            current === REALTIME_CONNECTION_ERROR ? '' : current,
          )
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setSyncStatus('error')
          setSyncError(REALTIME_CONNECTION_ERROR)
        }
      },
    )
    const unsubscribeAuth = dinnerPartyRepository.listenToAuth((user) => {
      if (!active) return
      setAuthUser(user)
      setAdminVerified(false)
      if (!user) setIsAdmin(false)
    })

    Promise.all([
      dinnerPartyRepository.loadShared(),
      dinnerPartyRepository.getAuthSession(),
    ])
      .then(([remote, user]) => {
        if (!active) return

        if (revisionRef.current === null || remote.revision >= revisionRef.current) {
          revisionRef.current = remote.revision
          persistedSessionRef.current = JSON.stringify(remote.session)
          setSession(remote.session)
        }

        setAuthUser(user)
        setSharedLoaded(true)
        setIsReady(true)
        setSyncStatus('connected')
        setSyncError('')
      })
      .catch((error) => {
        if (!active) return
        console.error('Tidak dapat memuat sesi bersama dari Supabase.', error)
        setSyncError(getSharedSessionLoadErrorMessage(error))
        setSyncStatus('error')
        setIsReady(true)
      })

    return () => {
      active = false
      unsubscribeRealtime()
      unsubscribeAuth()
    }
  }, [loadAttempt])

  useEffect(() => {
    if (!dinnerPartyRepository.isCloudEnabled || !authUser) return undefined

    let active = true
    dinnerPartyRepository
      .isCurrentUserAdmin()
      .then((allowed) => {
        if (active) {
          setIsAdmin(allowed)
          setAdminVerified(true)
        }
      })
      .catch((error) => {
        if (!active) return
        console.error('Tidak dapat memverifikasi akses admin Supabase.', error)
        setAuthError(error.message || 'Tidak dapat memverifikasi akses admin.')
        setIsAdmin(false)
        setAdminVerified(true)
      })

    return () => {
      active = false
    }
  }, [authUser])

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  useEffect(() => {
    if (!isReady) return

    const serializedSession = JSON.stringify(session)
    if (serializedSession === persistedSessionRef.current) return

    if (!dinnerPartyRepository.isCloudEnabled) {
      dinnerPartyRepository.save(session)
      persistedSessionRef.current = serializedSession
      return
    }

    if (!sharedLoaded || !isAdmin || revisionRef.current === null) return

    setSyncStatus('saving')
    setSyncError('')

    const generation = saveGenerationRef.current
    const saveTask = saveQueueRef.current.then(async () => {
      if (generation !== saveGenerationRef.current) return null

      try {
        const revision = await dinnerPartyRepository.saveShared(
          session,
          revisionRef.current,
        )
        if (revisionRef.current === null || revision >= revisionRef.current) {
          revisionRef.current = revision
          persistedSessionRef.current = serializedSession
        }
        return revision
      } catch (error) {
        if (generation !== saveGenerationRef.current) return null

        console.error('Tidak dapat menyimpan sesi bersama ke Supabase.', error)
        setSyncStatus('error')
        setSyncError(error.message || 'Tidak dapat menyimpan sesi bersama.')

        if (!(error instanceof SessionConflictError)) return null

        saveGenerationRef.current += 1
        try {
          const latest = await dinnerPartyRepository.loadShared()
          if (revisionRef.current === null || latest.revision >= revisionRef.current) {
            revisionRef.current = latest.revision
            persistedSessionRef.current = JSON.stringify(latest.session)
            sessionRef.current = latest.session
            setSession(latest.session)
          }
          setSyncStatus('connected')
        } catch (loadError) {
          console.error('Tidak dapat memuat ulang sesi bersama.', loadError)
          setSyncError(loadError.message || 'Tidak dapat memuat ulang sesi bersama.')
        }

        return null
      }
    })
    saveQueueRef.current = saveTask.catch(() => {})

    saveTask.then((revision) => {
      if (generation === saveGenerationRef.current && revision !== null) {
        setSyncStatus('connected')
      }
    })
  }, [session, isReady, sharedLoaded, isAdmin])

  useEffect(
    () => () => {
      clearInterval(shuffleTimerRef.current)
      clearTimeout(toastTimerRef.current)
    },
    [],
  )

  function showToast(message) {
    setToast(message)
    setToastVisible(true)
    clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2600)
  }

  async function applyGuestAction(action, params, updateLocal, successMessage = '') {
    if (!canPlay) {
      showToast('Sesi belum siap. Tunggu sampai sinkronisasi selesai.')
      return false
    }
    if (resetPendingRef.current) {
      showToast('Tunggu reset sesi selesai disinkronkan.')
      return false
    }

    if (!dinnerPartyRepository.isCloudEnabled) {
      try {
        const nextSession = updateLocal(sessionRef.current)
        sessionRef.current = nextSession
        setSession(nextSession)
        if (successMessage) showToast(successMessage)
        return true
      } catch (error) {
        showToast(error.message || 'Aksi tidak dapat diterapkan.')
        return false
      }
    }

    if (!sharedLoaded || revisionRef.current === null) {
      showToast('Sesi belum siap disinkronkan. Coba lagi sebentar.')
      return false
    }

    setSyncStatus('saving')
    setSyncError('')
    const generation = saveGenerationRef.current
    const actionTask = saveQueueRef.current.then(async () => {
      if (generation !== saveGenerationRef.current) return null
      const result = await dinnerPartyRepository.performGuestAction(
        action,
        params,
        revisionRef.current,
      )
      if (
        generation === saveGenerationRef.current &&
        (revisionRef.current === null || result.revision >= revisionRef.current)
      ) {
        revisionRef.current = result.revision
      }
      return result
    })
    saveQueueRef.current = actionTask.then(
      () => undefined,
      () => undefined,
    )

    try {
      const result = await actionTask
      if (!result || generation !== saveGenerationRef.current) return false

      if (revisionRef.current !== null && revisionRef.current > result.revision) {
        setSyncStatus('connected')
        showToast('Sesi diperbarui di perangkat lain. Silakan coba aksi lagi.')
        return false
      }

      revisionRef.current = result.revision
      persistedSessionRef.current = JSON.stringify(result.session)
      sessionRef.current = result.session
      setSession(result.session)
      setSyncStatus('connected')
      if (successMessage) showToast(successMessage)
      return true
    } catch (error) {
      if (generation !== saveGenerationRef.current) return false

      console.error('Tidak dapat menyimpan aksi guest ke Supabase.', error)
      if (error instanceof SessionConflictError) {
        saveGenerationRef.current += 1
        try {
          const latest = await dinnerPartyRepository.loadShared()
          if (revisionRef.current === null || latest.revision >= revisionRef.current) {
            revisionRef.current = latest.revision
            persistedSessionRef.current = JSON.stringify(latest.session)
            sessionRef.current = latest.session
            setSession(latest.session)
          }
          setSyncStatus('connected')
          showToast('Sesi berubah di perangkat lain. Data terbaru dimuat; coba lagi.')
        } catch (loadError) {
          console.error('Tidak dapat memuat ulang sesi setelah aksi guest gagal.', loadError)
          setSyncStatus('error')
          setSyncError(loadError.message || 'Tidak dapat memuat ulang sesi bersama.')
          showToast('Aksi gagal. Koneksi Supabase bermasalah; coba lagi.')
        }
      } else {
        setSyncStatus('error')
        const message = error.message || 'Tidak dapat menyimpan aksi guest.'
        setSyncError(message)
        showToast(`Aksi gagal: ${message}`)
      }
      return false
    }
  }

  function selectGuest(name) {
    if (shufflingRef.current) return

    void applyGuestAction(
      'select_guest',
      { guest: name },
      (current) => current.selectGuest(name),
    )

    if (window.innerWidth < 768) {
      document
        .getElementById('active-card-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  function drawRandomQuestion() {
    if (
      !canManage ||
      resetPendingRef.current ||
      !session.selectedGuest ||
      session.completedGuests[session.selectedGuest] ||
      shufflingRef.current
    ) return

    const pool = session.availableQuestions
    if (pool.length === 0) {
      showToast('Belum ada pertanyaan yang tersedia.')
      return
    }

    const startsNewCycle = session.isQuestionCycleComplete
    shufflingRef.current = true
    setShuffling('question')
    setQuestionPreview(null)
    let ticks = 0

    shuffleTimerRef.current = setInterval(() => {
      const preview = pool[Math.floor(Math.random() * pool.length)]
      setQuestionPreview(preview)
      ticks += 1

      if (ticks >= QUESTION_SHUFFLE_TICKS) {
        clearInterval(shuffleTimerRef.current)
        shuffleTimerRef.current = null
        const chosen = pool[Math.floor(Math.random() * pool.length)]
        void applyGuestAction(
          'draw_question',
          { guest: session.selectedGuest, questionId: chosen.id },
          (current) => current.setQuestion(chosen),
          startsNewCycle
            ? 'Semua pertanyaan sudah keluar. Putaran baru dimulai.'
            : '',
        ).then((saved) => {
          shufflingRef.current = false
          setShuffling(null)
          setQuestionPreview(null)
          if (saved) setQuestionRevealKey((key) => key + 1)
        })
      }
    }, QUESTION_SHUFFLE_INTERVAL)
  }

  function drawPrizeForGuest() {
    if (!canPlay || resetPendingRef.current) return
    const question = session.currentQuestion
    const guest = session.selectedGuest
    if (!guest || !question || shufflingRef.current) return

    const prizePool = session.availablePrizeNumbers
    if (prizePool.length === 0) {
      showToast('Tambahkan nomor hadiah terlebih dahulu.')
      return
    }

    shufflingRef.current = true
    setShuffling('prize')
    setPrizePreview({
      message: `Mengundi nomor hadiah untuk ${guest}...`,
      number: 1,
    })
    let ticks = 0

    shuffleTimerRef.current = setInterval(() => {
      const previewNumber = prizePool[Math.floor(Math.random() * prizePool.length)]
      setPrizePreview((preview) => ({ ...preview, number: previewNumber }))
      ticks += 1

      if (ticks >= PRIZE_SHUFFLE_TICKS) {
        clearInterval(shuffleTimerRef.current)
        shuffleTimerRef.current = null
        const chosenPrize = prizePool[Math.floor(Math.random() * prizePool.length)]
        const latestSession = sessionRef.current

        if (
          latestSession.selectedGuest !== guest ||
          latestSession.currentQuestionId !== question.id ||
          !latestSession.availablePrizeNumbers.includes(chosenPrize)
        ) {
          shufflingRef.current = false
          setShuffling(null)
          setPrizePreview(null)
          showToast('Sesi berubah selama undian. Silakan coba lagi.')
          return
        }

        void applyGuestAction(
          'complete_turn',
          {
            guest,
            questionId: question.id,
            questionText: question.text,
            prizeNumber: chosenPrize,
          },
          (current) => current.completeGuest(question, chosenPrize),
          `Selamat ${guest}! Nomor undian hadiah: ${formatPrizeNo(chosenPrize)}`,
        ).then((saved) => {
          shufflingRef.current = false
          setShuffling(null)
          setPrizePreview(null)
          if (saved) loadConfetti()
        })
      }
    }, PRIZE_SHUFFLE_INTERVAL)
  }

  function loadConfetti() {
    void import('canvas-confetti')
      .then(({ default: confetti }) =>
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.65 },
          colors: ['#264438', '#c6a567', '#9e3535', '#fbf8f1'],
        }),
      )
      .catch((error) => {
        console.error('Tidak dapat memuat animasi confetti.', error)
      })
  }

  function chooseRandomGuest() {
    if (!canManage) return
    if (resetPendingRef.current) {
      showToast('Tunggu reset sesi selesai disinkronkan.')
      return
    }
    if (shufflingRef.current) return

    if (session.guests.length === 0) {
      showToast('Tambahkan peserta terlebih dahulu.')
      return
    }

    const nextSession = session.chooseRandomGuest()
    setSession(nextSession)
    showToast(`Giliran acak: ${nextSession.selectedGuest}`)
  }

  async function resetSession() {
    if (!canManage || resetPendingRef.current) return
    if (shufflingRef.current) return

    if (!dinnerPartyRepository.isCloudEnabled) {
      setSession((current) => current.reset())
      showToast('Sesi berhasil direset.')
      return
    }

    if (!sharedLoaded || !isAdmin || revisionRef.current === null) {
      showToast('Sesi belum siap disinkronkan. Reset tidak dilakukan.')
      return
    }

    resetPendingRef.current = true
    setSyncStatus('saving')
    setSyncError('')
    const generation = saveGenerationRef.current
    const resetTask = saveQueueRef.current.then(async () => {
      if (generation !== saveGenerationRef.current) return null

      return dinnerPartyRepository.resetShared(revisionRef.current)
    })
    saveQueueRef.current = resetTask.then(
      () => undefined,
      () => undefined,
    )

    try {
      const result = await resetTask
      if (!result || generation !== saveGenerationRef.current) {
        showToast('Sesi berubah di perangkat lain. Data terbaru dimuat; ulangi reset.')
        return
      }

      if (revisionRef.current !== null && revisionRef.current > result.revision) {
        saveGenerationRef.current += 1
        setSyncStatus('connected')
        showToast('Reset tersimpan, tetapi sesi sudah diperbarui dari perangkat lain.')
        return
      }

      saveGenerationRef.current += 1
      revisionRef.current = result.revision
      persistedSessionRef.current = JSON.stringify(result.session)
      sessionRef.current = result.session
      setSession(result.session)
      setSyncStatus('connected')
      showToast('Sesi berhasil direset dan disinkronkan ke Supabase.')
    } catch (error) {
      if (generation !== saveGenerationRef.current) return

      console.error('Tidak dapat mereset sesi bersama di Supabase.', error)
      if (error instanceof SessionConflictError) {
        saveGenerationRef.current += 1
        try {
          const latest = await dinnerPartyRepository.loadShared()
          if (revisionRef.current === null || latest.revision >= revisionRef.current) {
            revisionRef.current = latest.revision
            persistedSessionRef.current = JSON.stringify(latest.session)
            sessionRef.current = latest.session
            setSession(latest.session)
          }
          setSyncStatus('connected')
          showToast('Sesi berubah di perangkat lain. Data terbaru dimuat; ulangi reset.')
        } catch (loadError) {
          console.error('Tidak dapat memuat ulang sesi bersama setelah reset gagal.', loadError)
          setSyncStatus('error')
          setSyncError(loadError.message || 'Tidak dapat memuat ulang sesi bersama.')
          showToast('Reset gagal. Koneksi Supabase bermasalah; coba lagi.')
        }
      } else {
        setSyncStatus('error')
        const message = error.message || 'Tidak dapat mereset sesi bersama.'
        setSyncError(message)
        showToast(`Reset gagal: ${message}`)
      }
    } finally {
      resetPendingRef.current = false
    }
  }

  function applySessionChange(change, successMessage) {
    if (!canManage) return false
    if (resetPendingRef.current) {
      showToast('Tunggu reset sesi selesai disinkronkan.')
      return false
    }

    try {
      setSession(change(session))
      showToast(successMessage)
      return true
    } catch (error) {
      showToast(error.message || 'Perubahan tidak dapat diterapkan.')
      return false
    }
  }

  function addGuest(name) {
    return applySessionChange((current) => current.addGuest(name), 'Peserta ditambahkan.')
  }

  function renameGuest(currentName, nextName) {
    return applySessionChange(
      (current) => current.renameGuest(currentName, nextName),
      'Nama peserta diperbarui.',
    )
  }

  function removeGuest(name) {
    return applySessionChange((current) => current.removeGuest(name), 'Peserta dihapus.')
  }

  function addPrizeNumber(number) {
    return applySessionChange(
      (current) => current.addPrizeNumber(number),
      'Nomor hadiah ditambahkan.',
    )
  }

  function updatePrizeNumber(currentNumber, nextNumber) {
    return applySessionChange(
      (current) => current.updatePrizeNumber(currentNumber, nextNumber),
      'Nomor hadiah diperbarui.',
    )
  }

  function removePrizeNumber(number) {
    return applySessionChange(
      (current) => current.removePrizeNumber(number),
      'Nomor hadiah dihapus.',
    )
  }

  const signIn = useCallback(async (email, password) => {
    setAuthBusy(true)
    setAuthError('')
    try {
      await dinnerPartyRepository.signIn(email, password)
      return true
    } catch (error) {
      setAuthError(error.message || 'Login admin gagal.')
      return false
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    setAuthBusy(true)
    setAuthError('')
    try {
      await dinnerPartyRepository.signOut()
    } catch (error) {
      setAuthError(error.message || 'Tidak dapat keluar dari akun admin.')
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const retryLoad = useCallback(() => {
    revisionRef.current = null
    setSyncError('')
    setSyncStatus('connecting')
    setIsReady(false)
    setSharedLoaded(false)
    setLoadAttempt((attempt) => attempt + 1)
  }, [])

  return {
    session,
    isReady,
    sharedLoaded,
    cloudConfigured: dinnerPartyRepository.isCloudEnabled,
    canManage,
    canPlay,
    syncStatus,
    syncError,
    authUser,
    isAdmin,
    adminVerified,
    authBusy,
    authError,
    shuffling,
    questionPreview,
    prizePreview,
    questionRevealKey,
    toast,
    toastVisible,
    selectGuest,
    drawRandomQuestion,
    drawPrizeForGuest,
    chooseRandomGuest,
    resetSession,
    addGuest,
    renameGuest,
    removeGuest,
    addPrizeNumber,
    updatePrizeNumber,
    removePrizeNumber,
    signIn,
    signOut,
    retryLoad,
  }
}
