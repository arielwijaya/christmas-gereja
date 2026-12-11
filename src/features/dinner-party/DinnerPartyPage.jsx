import { ActiveTurnCard, GuestSelector, HistoryList, PageHeader, SessionControls, Toast } from './components'
import { useDinnerParty } from './useDinnerParty'

export default function DinnerPartyPage({ currentYear, showAdminEntry = false }) {
  const {
    session,
    isReady,
    sharedLoaded,
    cloudConfigured,
    canManage,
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
    clearHistory,
    addGuest,
    renameGuest,
    removeGuest,
    addPrizeNumber,
    updatePrizeNumber,
    removePrizeNumber,
    signIn,
    signOut,
    retryLoad,
  } = useDinnerParty()

  const selectedGuest = session.selectedGuest
  const completed = selectedGuest ? session.completedGuests[selectedGuest] : null
  const access = {
    cloudConfigured,
    syncStatus,
    syncError,
    authUser,
    isAdmin,
    adminVerified,
    authBusy,
    authError,
    onSignIn: signIn,
    onSignOut: signOut,
  }

  if (cloudConfigured && !isReady) {
    return (
      <div className="app-shell flex flex-col">
        <PageHeader
          canManage={false}
          access={access}
          currentYear={currentYear}
          showAdminEntry={showAdminEntry}
        />
        <main className="page-main page-gutter flex-1">
          <p role="status" className="mx-auto max-w-4xl py-8 text-center text-[#5e564a]">
            Menghubungkan ke sesi Christmas Dinner…
          </p>
        </main>
      </div>
    )
  }

  if (cloudConfigured && !sharedLoaded) {
    return (
      <div className="app-shell flex flex-col">
        <PageHeader
          canManage={false}
          access={access}
          currentYear={currentYear}
          showAdminEntry={showAdminEntry}
        />
        <main className="page-main page-gutter flex-1">
          <div className="mx-auto max-w-4xl rounded-lg border border-[#e6dac1] bg-white/90 p-5 text-center shadow-sm">
            <p
              role="alert"
              className="whitespace-pre-line text-left text-sm leading-relaxed text-[#9e3535]"
            >
              {syncError}
            </p>
            <button
              type="button"
              onClick={retryLoad}
              className="mt-4 min-h-11 rounded-md bg-[#264438] px-4 py-2 text-sm font-medium text-white"
            >
              Coba lagi
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell flex flex-col">
      <PageHeader
        canManage={canManage}
        access={access}
        currentYear={currentYear}
        showAdminEntry={showAdminEntry}
      />
      <main className="page-main page-gutter flex-1">
        <div className="mx-auto max-w-4xl space-y-6">
          <SessionControls
            session={session}
            canManage={canManage}
            canClearCloudHistory={cloudConfigured && isAdmin}
            onRandomGuest={chooseRandomGuest}
            onReset={resetSession}
            onClearHistory={clearHistory}
            onAddGuest={addGuest}
            onRenameGuest={renameGuest}
            onRemoveGuest={removeGuest}
            onAddPrizeNumber={addPrizeNumber}
            onUpdatePrizeNumber={updatePrizeNumber}
            onRemovePrizeNumber={removePrizeNumber}
          />
          <GuestSelector session={session} canManage={canManage} onSelectGuest={selectGuest} />
          <ActiveTurnCard
            selectedGuest={selectedGuest}
            question={session.currentQuestion}
            questionPreview={questionPreview}
            completed={completed}
            shuffling={shuffling}
            prizePreview={prizePreview}
            questionRevealKey={questionRevealKey}
            canManage={canManage}
            currentYear={currentYear}
            onDrawQuestion={drawRandomQuestion}
            onCompleteTurn={drawPrizeForGuest}
          />
          <HistoryList entries={session.completedEntries} />
        </div>
      </main>
      <Toast message={toast} visible={toastVisible} />
    </div>
  )
}
