import { useState } from 'react'
import { formatPrizeNo } from './data'
import { useModalScrollLock } from '../../hooks/useModalScrollLock'

const buttonVariants = {
  control:
    'min-h-11 cursor-pointer rounded-md bg-[#f3ead8] px-3.5 py-2 text-xs font-medium text-[#5e461d] transition hover:bg-[#eadcc1] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
  outline:
    'min-h-11 cursor-pointer rounded-md border border-[#d9ccb2] px-3.5 py-2 text-xs font-medium text-[#6d6456] transition hover:bg-[#f7f1e3] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
  compact:
    'min-h-10 cursor-pointer rounded-md border border-[#d9ccb2] px-2 py-1.5 text-xs font-medium text-[#6d6456] transition hover:bg-[#f7f1e3] disabled:cursor-not-allowed disabled:opacity-50',
  question:
    'max-w-full cursor-pointer rounded-md bg-[#264438] px-6 py-3 text-center text-sm font-medium text-[#fbf8f1] shadow-sm transition hover:bg-[#1d352b] disabled:cursor-not-allowed disabled:opacity-[0.45] sm:text-base',
  prize:
    'max-w-full cursor-pointer rounded-md bg-[#9e3535] px-5 py-3 text-center text-sm font-medium text-white shadow-sm transition hover:bg-[#842929] disabled:cursor-not-allowed disabled:opacity-[0.45] sm:text-base',
}

const badgeTones = {
  forest: 'bg-[#264438]/10 text-[#264438]',
  gold: 'bg-[#c6a567]/15 text-[#785c28]',
}

export function ActionButton({ variant = 'control', className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`${buttonVariants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function StatusBadge({ tone = 'forest', className = '', children }) {
  return (
    <span className={`${badgeTones[tone]} ${className}`}>
      {children}
    </span>
  )
}

function AdminConfirmDialog({
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  showCancel = true,
  onConfirm,
  onCancel,
}) {
  useModalScrollLock(true)

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#231f20]/50 p-2 sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-description"
        data-lenis-prevent
        tabIndex={-1}
        autoFocus
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel()
        }}
        className="max-h-[calc(100dvh-1rem)] w-full min-w-0 max-w-md overflow-y-auto overscroll-contain rounded-lg border border-[#e6dac1] bg-[#fbf8f1] p-4 text-left shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
      >
        <div className="mb-4 flex items-start gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#9e3535]/10 text-lg font-semibold text-[#9e3535]"
          >
            !
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="admin-confirm-title"
              className="font-serif-display break-words text-xl font-semibold text-[#264438]"
            >
              {title}
            </h2>
            <p
              id="admin-confirm-description"
              className="mt-2 break-words text-sm leading-relaxed text-[#6d6456]"
            >
              {description}
            </p>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {showCancel && (
            <ActionButton
              variant="outline"
              className="w-full justify-center sm:w-auto"
              onClick={onCancel}
            >
              {cancelLabel}
            </ActionButton>
          )}
          <button
            type="button"
            className="min-h-11 w-full min-w-0 break-words rounded-md bg-[#9e3535] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#842929] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9e3535] sm:w-auto"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export function PaperCard({ className = '', children, ...props }) {
  return (
    <section className={`card-paper rounded-lg ${className}`} {...props}>
      {children}
    </section>
  )
}

export function BotanicalMark({ flipped = false }) {
  return (
    <svg
      className={`pointer-events-none absolute h-16 w-16 text-[#264438]/20 sm:h-20 sm:w-20 ${flipped ? 'bottom-2 right-2 rotate-180' : 'left-2 top-2'}`}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 85 C15 45, 35 20, 82 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="30" cy="48" rx="9" ry="4.5" transform="rotate(-35 30 48)" fill="currentColor" />
      <ellipse cx="46" cy="30" rx="9" ry="4.5" transform="rotate(-25 46 30)" fill="currentColor" />
      <ellipse cx="64" cy="19" rx="8" ry="4" transform="rotate(-15 64 19)" fill="currentColor" />
      <circle cx="24" cy="34" r="3.5" fill="#9e3535" fillOpacity="0.45" />
      <circle cx="38" cy="21" r="3" fill="#9e3535" fillOpacity="0.45" />
    </svg>
  )
}

export function PageHeader({
  canManage = true,
  access,
  currentYear,
  showAdminEntry = false,
}) {
  return (
    <header className="page-header page-gutter pb-4 text-center">
      <div className="mx-auto max-w-4xl">
        {showAdminEntry && (
          <div className="mb-1 flex justify-end">
            <AdminAccess {...access} openOnMount />
          </div>
        )}
        <img
          src="/logo.webp"
          alt="Logo Overcomer"
          width="96"
          height="96"
          className="mx-auto mb-2 h-20 w-20 object-contain sm:h-24 sm:w-24"
        />
        <div className="mb-1 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#8c703c] sm:tracking-[0.22em]">
          <span>✦</span>
          <span>Christmas Dinner Party {currentYear}</span>
          <span>✦</span>
        </div>
        <h1 className="font-script break-words text-3xl leading-tight text-[#264438] sm:text-4xl md:text-5xl">
          Table Reflection &amp; Joy
        </h1>
        <p className="mx-auto mt-1.5 max-w-xl text-sm text-[#5e564a]">
          {canManage
            ? 'Pilih nama peserta, acak pertanyaan spesial untuk malam Natal ini, lalu undi nomor hadiah setelah selesai bercerita.'
            : 'Pantau pertanyaan, giliran peserta, dan undian hadiah Christmas Dinner secara langsung.'}
        </p>
      </div>
    </header>
  )
}

export function SessionControls({
  session,
  canManage,
  onRandomGuest,
  onReset,
  onAddGuest,
  onRenameGuest,
  onRemoveGuest,
  onAddPrizeNumber,
  onUpdatePrizeNumber,
  onRemovePrizeNumber,
}) {
  const [manageOpen, setManageOpen] = useState(false)
  const [adminMenuOpen, setAdminMenuOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  return (
    <PaperCard className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid w-full grid-cols-2 gap-2 text-xs sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3 sm:text-sm">
          <StatusBadge
            tone="forest"
            className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium sm:px-3"
          >
            {session.completedEntries.length} / {session.guests.length} tamu selesai
          </StatusBadge>
          <StatusBadge
            tone="gold"
            className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 font-medium sm:px-3"
          >
            {session.isQuestionCycleComplete
              ? 'Putaran pertanyaan akan diulang'
              : `${session.questionsRemaining.length} pertanyaan tersisa`}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
          {canManage && (
            <div
              className="relative col-span-2 sm:col-span-1"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setAdminMenuOpen(false)
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setAdminMenuOpen(false)
                  event.currentTarget
                    .querySelector('[data-admin-menu-trigger]')
                    ?.focus()
                }
              }}
            >
              <ActionButton
                variant="outline"
                className="inline-flex w-full items-center justify-between gap-2 whitespace-nowrap sm:min-w-[9.5rem] sm:w-auto"
                aria-haspopup="true"
                aria-expanded={adminMenuOpen}
                aria-controls={adminMenuOpen ? 'admin-actions-menu' : undefined}
                data-admin-menu-trigger
                onClick={() => setAdminMenuOpen((open) => !open)}
              >
                Fitur Admin
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`h-4 w-4 transition-transform ${adminMenuOpen ? 'rotate-180' : ''}`}
                >
                  <path
                    d="m5 7.5 5 5 5-5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </ActionButton>
              {adminMenuOpen && (
                <div
                  id="admin-actions-menu"
                  className="absolute right-0 z-30 mt-2 grid min-w-[14rem] gap-1 rounded-md border border-[#e6dac1] bg-[#fbf8f1] p-1.5 shadow-xl"
                >
                  <button
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-left text-sm text-[#5e564a] transition hover:bg-[#f7f1e3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#264438]"
                    onClick={() => {
                      setAdminMenuOpen(false)
                      onRandomGuest()
                    }}
                  >
                    Acak Nama
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-left text-sm text-[#5e564a] transition hover:bg-[#f7f1e3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#264438]"
                    onClick={() => {
                      setAdminMenuOpen(false)
                      setResetConfirmOpen(true)
                    }}
                  >
                    Reset Sesi
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-left text-sm text-[#5e564a] transition hover:bg-[#f7f1e3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#264438]"
                    onClick={() => {
                      setAdminMenuOpen(false)
                      setManageOpen(true)
                    }}
                  >
                    Kelola Peserta &amp; Hadiah
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {manageOpen && (
        <GuestPrizeManager
          session={session}
          onClose={() => setManageOpen(false)}
          onAddGuest={onAddGuest}
          onRenameGuest={onRenameGuest}
          onRemoveGuest={onRemoveGuest}
          onAddPrizeNumber={onAddPrizeNumber}
          onUpdatePrizeNumber={onUpdatePrizeNumber}
          onRemovePrizeNumber={onRemovePrizeNumber}
        />
      )}
      {resetConfirmOpen && (
        <AdminConfirmDialog
          title="Reset sesi?"
          description="Riwayat undian, pertanyaan terpakai, dan pilihan peserta akan direset. Daftar peserta dan nomor hadiah tetap tersimpan."
          confirmLabel="Reset Sesi"
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={() => {
            setResetConfirmOpen(false)
            onReset()
          }}
        />
      )}
    </PaperCard>
  )
}

function GuestPrizeManager({
  session,
  onClose,
  onAddGuest,
  onRenameGuest,
  onRemoveGuest,
  onAddPrizeNumber,
  onUpdatePrizeNumber,
  onRemovePrizeNumber,
}) {
  const [guestName, setGuestName] = useState('')
  const [editingGuest, setEditingGuest] = useState(null)
  const [prizeNumber, setPrizeNumber] = useState('')
  const [editingPrize, setEditingPrize] = useState(null)
  const [guestToRemove, setGuestToRemove] = useState(null)
  const [prizeNotice, setPrizeNotice] = useState('')
  useModalScrollLock(true)

  function submitGuest(event) {
    event.preventDefault()
    if (onAddGuest(guestName)) setGuestName('')
  }

  function submitPrize(event) {
    event.preventDefault()
    if (onAddPrizeNumber(prizeNumber)) setPrizeNumber('')
  }

  function removeGuest(name) {
    const hasHistory = Boolean(session.completedGuests[name])
    if (hasHistory) {
      setGuestToRemove(name)
      return
    }

    onRemoveGuest(name)
  }

  function removePrize(number) {
    if (session.usedPrizeNumbers.includes(number)) {
      setPrizeNotice(
        'Nomor yang sudah diundi hanya dapat dihapus setelah riwayat sesi direset.',
      )
      return
    }

    onRemovePrizeNumber(number)
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#231f20]/45 p-2 sm:p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-prize-manager-title"
          data-lenis-prevent
          className="max-h-[90dvh] w-full min-w-0 max-w-3xl overflow-y-auto overscroll-contain rounded-lg border border-[#e6dac1] bg-[#fbf8f1] p-4 shadow-2xl sm:p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="guest-prize-manager-title"
                className="font-serif-display break-words text-xl font-semibold text-[#264438] sm:text-2xl"
              >
                Kelola Peserta &amp; Nomor Hadiah
              </h2>
              <p className="mt-1 text-sm text-[#6d6456]">
                Perubahan disimpan ke sesi bersama dan terlihat di perangkat lain.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xl text-[#6d6456] hover:bg-[#f3ead8]"
            >
              ×
            </button>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <section className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold text-[#264438]">
              Peserta ({session.guests.length})
            </h3>
            <form
              onSubmit={submitGuest}
              className="mb-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <input
                type="text"
                required
                maxLength={80}
                value={guestName}
                onChange={(event) => setGuestName(event.target.value)}
                placeholder="Nama peserta baru"
                aria-label="Nama peserta baru"
                className="min-h-11 min-w-0 w-full rounded-md border border-[#d9ccb2] bg-white px-3 text-sm outline-none focus:border-[#264438]"
              />
              <ActionButton
                type="submit"
                className="w-full justify-center sm:w-auto"
              >
                Tambah
              </ActionButton>
            </form>

            <ul className="max-h-56 space-y-2 overflow-y-auto overscroll-contain">
              {session.guests.map((name) => (
                <li
                  key={name}
                  className="grid min-w-0 gap-2 rounded-md border border-[#e6dac1] bg-white/80 p-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                >
                  {editingGuest?.current === name ? (
                    <form
                      className="col-span-full grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (onRenameGuest(name, editingGuest.next)) setEditingGuest(null)
                      }}
                    >
                      <input
                        type="text"
                        required
                        maxLength={80}
                        autoFocus
                        value={editingGuest.next}
                        onChange={(event) =>
                          setEditingGuest({ current: name, next: event.target.value })
                        }
                        aria-label={`Ubah nama ${name}`}
                        className="min-h-10 min-w-0 w-full rounded-md border border-[#d9ccb2] bg-white px-2 text-sm outline-none focus:border-[#264438]"
                      />
                      <ActionButton
                        type="submit"
                        className="w-full justify-center sm:w-auto"
                      >
                        Simpan
                      </ActionButton>
                      <ActionButton
                        variant="outline"
                        className="w-full justify-center sm:w-auto"
                        onClick={() => setEditingGuest(null)}
                      >
                        Batal
                      </ActionButton>
                    </form>
                  ) : (
                    <>
                      <span className="min-w-0 break-words text-sm text-[#231f20]">
                        {name}
                        {session.completedGuests[name] && (
                          <span className="ml-1 text-xs text-[#264438]">
                            ({formatPrizeNo(session.completedGuests[name].prizeNumber)})
                          </span>
                        )}
                      </span>
                      <div className="grid grid-cols-2 gap-2 sm:contents">
                        <ActionButton
                          variant="outline"
                          className="w-full justify-center sm:w-auto"
                          onClick={() => setEditingGuest({ current: name, next: name })}
                        >
                          Ubah
                        </ActionButton>
                        <ActionButton
                          variant="outline"
                          className="w-full justify-center sm:w-auto"
                          onClick={() => removeGuest(name)}
                        >
                          Hapus
                        </ActionButton>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold text-[#264438]">
              Nomor hadiah ({session.prizeNumbers.length})
            </h3>
            <form
              onSubmit={submitPrize}
              className="mb-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <input
                type="number"
                min="1"
                step="1"
                required
                value={prizeNumber}
                onChange={(event) => setPrizeNumber(event.target.value)}
                placeholder="Nomor baru"
                aria-label="Nomor hadiah baru"
                className="min-h-11 min-w-0 w-full rounded-md border border-[#d9ccb2] bg-white px-3 text-sm outline-none focus:border-[#264438]"
              />
              <ActionButton
                type="submit"
                className="w-full justify-center sm:w-auto"
              >
                Tambah
              </ActionButton>
            </form>

            <ul className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto overscroll-contain sm:grid-cols-2">
              {session.prizeNumbers.map((number) => {
                const isUsed = session.usedPrizeNumbers.includes(number)

                return (
                  <li
                    key={number}
                    className="grid min-w-0 gap-2 rounded-md border border-[#e6dac1] bg-white/80 p-2"
                  >
                    {editingPrize?.current === number ? (
                      <form
                        className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] gap-1"
                        onSubmit={(event) => {
                          event.preventDefault()
                          if (
                            onUpdatePrizeNumber(number, editingPrize.next)
                          ) {
                            setEditingPrize(null)
                          }
                        }}
                      >
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          autoFocus
                          value={editingPrize.next}
                          onChange={(event) =>
                            setEditingPrize({ current: number, next: event.target.value })
                          }
                          aria-label={`Ubah nomor ${number}`}
                          className="min-h-10 min-w-0 w-full rounded-md border border-[#d9ccb2] bg-white px-2 text-sm outline-none focus:border-[#264438]"
                        />
                        <ActionButton variant="compact" type="submit">OK</ActionButton>
                        <ActionButton
                          variant="compact"
                          onClick={() => setEditingPrize(null)}
                        >
                          ×
                        </ActionButton>
                      </form>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#9e3535]">
                            {formatPrizeNo(number)}
                          </span>
                          {isUsed && (
                            <span className="rounded-md bg-[#264438]/10 px-2 py-1 text-[10px] font-medium text-[#264438]">
                              Sudah keluar
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <ActionButton
                            variant="compact"
                            className="w-full justify-center"
                            disabled={isUsed}
                            onClick={() =>
                              setEditingPrize({ current: number, next: String(number) })
                            }
                          >
                            Ubah
                          </ActionButton>
                          <ActionButton
                            variant="compact"
                            className="w-full justify-center"
                            disabled={isUsed || session.prizeNumbers.length <= 1}
                            onClick={() => removePrize(number)}
                          >
                            Hapus
                          </ActionButton>
                        </div>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-xs text-[#857b6c]">
              Nomor yang sudah diundi dikunci sampai sesi di-reset agar riwayat
              tetap konsisten.
            </p>
          </section>
          </div>
        </section>
      </div>
      {guestToRemove && (
        <AdminConfirmDialog
          title="Hapus peserta?"
          description={`Hapus ${guestToRemove}? Riwayat pertanyaan dan hadiah peserta ini juga akan dihapus.`}
          confirmLabel="Hapus Peserta"
          onCancel={() => setGuestToRemove(null)}
          onConfirm={() => {
            onRemoveGuest(guestToRemove)
            setGuestToRemove(null)
          }}
        />
      )}
      {prizeNotice && (
        <AdminConfirmDialog
          title="Nomor belum dapat dihapus"
          description={prizeNotice}
          confirmLabel="Mengerti"
          showCancel={false}
          onCancel={() => setPrizeNotice('')}
          onConfirm={() => setPrizeNotice('')}
        />
      )}
    </>
  )
}

export function AdminAccess({
  cloudConfigured,
  syncStatus,
  syncError,
  authUser,
  isAdmin,
  adminVerified,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
  showTrigger = true,
  openOnMount = false,
}) {
  const [isOpen, setIsOpen] = useState(openOnMount)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  useModalScrollLock(isOpen)

  const syncLabels = {
    connecting: 'Menghubungkan ke Supabase…',
    connected: 'Sesi tersinkron',
    saving: 'Menyimpan perubahan…',
    error: 'Sinkronisasi bermasalah',
    local: 'Mode lokal',
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const success = await onSignIn(email, password)
    if (success) {
      setPassword('')
      setIsOpen(false)
    }
  }

  return (
    <>
      {showTrigger && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[#d9ccb2] bg-white/80 px-3 py-2 text-xs font-medium text-[#5e461d] transition hover:bg-[#f7f1e3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264438] sm:text-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4"
          >
            <path
              d="M10 2.5 4 5v4.3c0 3.8 2.6 6.7 6 8.2 3.4-1.5 6-4.4 6-8.2V5l-6-2.5Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M7.8 9.8a2.2 2.2 0 1 1 4.4 0v2.5H7.8V9.8Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
          {authUser && isAdmin ? 'Admin aktif' : 'Admin'}
        </button>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#231f20]/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-dialog-title"
            data-lenis-prevent
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-lg border border-[#e6dac1] bg-[#fbf8f1] p-5 text-left shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="admin-dialog-title"
                  className="font-serif-display text-xl font-semibold text-[#264438] sm:text-2xl"
                >
                  Akses Admin
                </h2>
                <p className="mt-1 text-sm text-[#6d6456]">
                  Kelola sesi Christmas Dinner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xl text-[#6d6456] hover:bg-[#f3ead8]"
              >
                ×
              </button>
            </div>

            {!cloudConfigured ? (
              <p role="status" className="rounded-md bg-[#f7eee2] p-3 text-sm text-[#8c4b35]">
                Login belum aktif. Konfigurasi VITE_SUPABASE_URL dan
                VITE_SUPABASE_PUBLISHABLE_KEY, lalu restart atau deploy ulang
                aplikasi.
              </p>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/80 p-3 text-xs sm:text-sm">
                  <span className={syncStatus === 'error' ? 'text-[#9e3535]' : 'text-[#5e564a]'}>
                    {syncLabels[syncStatus] || 'Status sinkronisasi tidak diketahui'}
                  </span>
                  <span className="text-[#857b6c]">
                    {authUser
                      ? isAdmin
                        ? 'Admin aktif'
                        : adminVerified
                          ? 'Akses hanya lihat'
                          : 'Memeriksa akses…'
                      : 'Belum login'}
                  </span>
                </div>

                {authUser ? (
                  <ActionButton
                    variant="outline"
                    className="w-full justify-center"
                    onClick={onSignOut}
                    disabled={authBusy}
                  >
                    {authBusy ? 'Memproses…' : 'Keluar dari akun admin'}
                  </ActionButton>
                ) : (
                  <form onSubmit={handleSubmit} className="grid gap-3">
                    <label className="grid gap-1.5 text-sm font-medium text-[#5e564a]">
                      Email admin
                      <input
                        type="email"
                        required
                        autoComplete="username"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className="min-h-11 rounded-md border border-[#d9ccb2] bg-white px-3 text-sm text-[#231f20] outline-none focus:border-[#264438]"
                      />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium text-[#5e564a]">
                      Password
                      <span className="relative block">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          className="min-h-11 w-full rounded-md border border-[#d9ccb2] bg-white px-3 pr-12 text-sm text-[#231f20] outline-none focus:border-[#264438]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((visible) => !visible)}
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                          aria-pressed={showPassword}
                          className="absolute inset-y-0 right-0 inline-flex min-h-11 w-11 items-center justify-center rounded-r-md text-[#6d6456] hover:bg-[#f7f1e3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#264438]"
                        >
                          {showPassword ? (
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="h-5 w-5"
                            >
                              <path
                                d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.5 4.4 9.5 6.1a1.7 1.7 0 0 1 0 1.8 13 13 0 0 1-3.1 3.5M6.2 6.3a14 14 0 0 0-3.7 4.8 1.7 1.7 0 0 0 0 1.8C3.5 14.6 6.8 19 12 19c.9 0 1.7-.1 2.5-.4"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : (
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="h-5 w-5"
                            >
                              <path
                                d="M2.5 12s3.3-7 9.5-7 9.5 7 9.5 7-3.3 7-9.5 7-9.5-7-9.5-7Z"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinejoin="round"
                              />
                              <circle
                                cx="12"
                                cy="12"
                                r="2.7"
                                stroke="currentColor"
                                strokeWidth="1.7"
                              />
                            </svg>
                          )}
                        </button>
                      </span>
                    </label>
                    <ActionButton
                      type="submit"
                      className="mt-1 w-full justify-center"
                      disabled={authBusy}
                    >
                      {authBusy ? 'Memproses…' : 'Masuk'}
                    </ActionButton>
                    <p className="text-xs text-[#857b6c]">
                      Hanya akun admin yang terdaftar yang dapat mengubah sesi.
                    </p>
                  </form>
                )}
              </>
            )}

            {(authError || syncError) && cloudConfigured && (
              <p role="alert" className="mt-3 text-sm text-[#9e3535]">
                {authError || syncError}
              </p>
            )}
          </section>
        </div>
      )}
    </>
  )
}

export function GuestSelector({ session, canSelect, onSelectGuest }) {
  return (
    <PaperCard className="p-5 sm:p-6">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h2 className="font-serif-display min-w-0 break-words text-lg font-semibold leading-tight text-[#264438] sm:text-xl md:text-2xl">
          1. Pilih Nama Peserta
        </h2>
        <span className="text-xs text-[#857b6c]">{session.guests.length} Peserta</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
        {session.guests.map((name, index) => {
          const isSelected = session.selectedGuest === name
          const doneInfo = session.completedGuests[name]
          const isDone = Boolean(doneInfo)

          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectGuest(name)}
              disabled={!canSelect}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-1.5 rounded-md border px-2 py-2.5 text-left text-xs transition sm:gap-2 sm:px-3 sm:text-sm ${
                isSelected
                  ? 'border-[#264438] bg-[#264438] font-medium text-[#fbf8f1] shadow-sm'
                  : isDone
                    ? 'border-[#bfd3c7] bg-[#eef4f0] text-[#355b4b] hover:border-[#264438]/50'
                    : 'border-[#e5dac3] bg-white/80 text-[#231f20] hover:border-[#c6a567] hover:bg-[#fffcf5]'
              } disabled:cursor-not-allowed disabled:opacity-75`}
            >
              <span className="min-w-0 break-words leading-tight">
                {index + 1}. {name}
              </span>
              {isDone && (
                <span
                  className={`shrink-0 whitespace-nowrap text-[10px] font-semibold leading-none sm:text-xs ${
                    isSelected ? 'text-[#e2d1ae]' : 'text-[#264438]'
                  }`}
                >
                  {doneInfo.prizeNumber ? `✓ ${formatPrizeNo(doneInfo.prizeNumber)}` : '✓'}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </PaperCard>
  )
}

export function ActiveTurnCard({
  selectedGuest,
  question,
  questionPreview,
  completed,
  shuffling,
  prizePreview,
  questionRevealKey,
  canDrawQuestion,
  canDrawPrize,
  currentYear,
  onDrawQuestion,
  onCompleteTurn,
}) {
  const displayedQuestion = questionPreview || question

  return (
    <PaperCard
      id="active-card-section"
      className="scroll-mt-4 p-3 sm:p-4"
    >
      <div className="gold-inner-frame relative overflow-hidden rounded-lg p-4 sm:p-8">
        <BotanicalMark />
        <BotanicalMark flipped />

        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <div className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-[#8c703c]">
            ✦ Giliran ✦
          </div>
          <h3 className="font-script min-h-[2.75rem] break-words text-3xl leading-tight text-[#231f20] sm:text-4xl">
            {selectedGuest || 'Pilih nama peserta di atas'}
          </h3>

          <div
            className={`mt-5 mb-5 flex min-h-[140px] flex-col items-center justify-center rounded-lg border border-[#e6dac1] bg-white/70 px-4 py-6 ${
              shuffling === 'question' ? 'shuffling' : ''
            }`}
          >
            {selectedGuest && (displayedQuestion || shuffling === 'question') && (
              <StatusBadge
                tone="gold"
                className="mb-3 rounded-md px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#7d602a]"
              >
                {shuffling === 'question' && questionPreview
                  ? `Mengacak... #${questionPreview.id}`
                  : displayedQuestion
                    ? `Pertanyaan #${displayedQuestion.id}`
                    : ''}
              </StatusBadge>
            )}
            <p
              key={questionRevealKey}
              className={`font-serif-display text-xl font-semibold leading-snug text-[#264438] sm:text-2xl ${
                questionRevealKey ? 'animate-reveal' : ''
              }`}
            >
              {!selectedGuest
                ? canDrawQuestion
                  ? 'Pilih satu nama peserta, lalu acak pertanyaan untuk memulai giliran.'
                  : 'Pilih nama peserta. Admin akan mengacak pertanyaan untuk memulai giliran.'
                : displayedQuestion
                  ? displayedQuestion.text
                  : canDrawQuestion
                    ? `Siap untuk ${selectedGuest}? Tekan "Acak Pertanyaan" untuk memunculkan pertanyaan secara acak!`
                    : `Menunggu admin mengacak pertanyaan untuk ${selectedGuest}.`}
            </p>
          </div>

          {(prizePreview || completed?.prizeNumber) && selectedGuest && (
            <div className="animate-reveal mb-6 rounded-lg border border-[#c6a567] bg-gradient-to-br from-[#fff9ec] to-[#f4e8cd] p-5 shadow-sm">
              <div className="mb-1 flex items-center justify-center gap-1 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8c703c] sm:gap-2 sm:text-xs sm:tracking-[0.22em]">
                <span aria-hidden="true">🎁</span>
                <span>Undian Hadiah Natal</span>
                <span aria-hidden="true">🎁</span>
              </div>
              <p className="font-serif-display text-lg font-semibold leading-snug text-[#264438] sm:text-xl">
                {prizePreview?.message ||
                  `Selamat, ${selectedGuest}! Kamu mendapatkan hadiah spesial Christmas Dinner ${currentYear}.`}
              </p>
              <div className="mt-3 inline-flex flex-col items-center rounded-md bg-[#9e3535] px-6 py-2.5 text-[#fbf8f1] shadow-sm">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#f5dec0]">
                  Nomor Undian Hadiah
                </span>
                <span className="font-serif-display mt-0.5 text-3xl font-bold tracking-wider sm:text-4xl">
                  {formatPrizeNo(prizePreview?.number || completed.prizeNumber)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {canDrawQuestion && selectedGuest && !completed && (
              <ActionButton
                variant="question"
                onClick={onDrawQuestion}
                disabled={shuffling !== null}
              >
                ✦ Acak Pertanyaan
              </ActionButton>
            )}
            {selectedGuest && question && !completed && (
              <ActionButton
                variant="prize"
                onClick={onCompleteTurn}
                disabled={!canDrawPrize || shuffling !== null}
              >
                🎁 Selesai Jawab &amp; Undi Hadiah
              </ActionButton>
            )}
          </div>
        </div>
      </div>
    </PaperCard>
  )
}

export function HistoryList({ entries }) {
  if (entries.length === 0) return null

  return (
    <PaperCard className="p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-serif-display min-w-0 break-words text-lg font-semibold leading-tight text-[#264438] sm:text-xl md:text-2xl">
          Riwayat Pertanyaan &amp; Hadiah
        </h2>
        <span className="text-xs text-[#857b6c]">{entries.length} tercatat</span>
      </div>
      <div className="space-y-2.5">
        {entries
          .slice()
          .reverse()
          .map(([guestName, info]) => (
            <div
              key={guestName}
              className="flex flex-col justify-between gap-2 rounded-lg border border-[#e6dac1] bg-white/80 p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="text-sm font-medium text-[#264438]">
                  {guestName} — Pertanyaan #{info.questionId}
                </div>
                <div className="mt-0.5 text-xs text-[#5e564a] sm:text-sm">
                  {info.questionText}
                </div>
              </div>
              {info.prizeNumber && (
                <span className="shrink-0 self-start rounded-md border border-[#9e3535]/20 bg-[#9e3535]/10 px-3 py-1 text-xs font-semibold text-[#9e3535] sm:self-center">
                  🎁 Hadiah {formatPrizeNo(info.prizeNumber)}
                </span>
              )}
            </div>
          ))}
      </div>
    </PaperCard>
  )
}

export function Toast({ message, visible }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`safe-toast pointer-events-none fixed left-1/2 z-[70] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-[#c6a567]/40 bg-[#264438] px-4 py-3 text-center text-sm font-medium leading-relaxed text-[#fbf8f1] shadow-xl transition-[opacity,transform] duration-300 ease-out ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
      }`}
    >
      {message}
    </div>
  )
}
