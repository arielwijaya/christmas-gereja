import { GUESTS, PRIZE_NUMBERS, QUESTIONS } from './data'

const EMPTY_SESSION = {
  selectedGuest: null,
  currentQuestionId: null,
  usedQuestionIds: [],
  usedPrizeNumbers: [],
  completedGuests: {},
  noRepeat: true,
}

export class DinnerPartySession {
  constructor(data = {}) {
    const source = data && typeof data === 'object' && !Array.isArray(data) ? data : {}
    const completedGuests =
      source.completedGuests &&
      typeof source.completedGuests === 'object' &&
      !Array.isArray(source.completedGuests)
        ? source.completedGuests
        : {}

    this.selectedGuest = source.selectedGuest ?? EMPTY_SESSION.selectedGuest
    this.currentQuestionId = source.currentQuestionId ?? EMPTY_SESSION.currentQuestionId
    this.usedQuestionIds = Array.isArray(source.usedQuestionIds)
      ? [...source.usedQuestionIds]
      : [...EMPTY_SESSION.usedQuestionIds]
    this.usedPrizeNumbers = Array.isArray(source.usedPrizeNumbers)
      ? [...source.usedPrizeNumbers]
      : [...EMPTY_SESSION.usedPrizeNumbers]
    this.completedGuests = { ...completedGuests }
    this.noRepeat =
      typeof source.noRepeat === 'boolean' ? source.noRepeat : EMPTY_SESSION.noRepeat
  }

  get currentQuestion() {
    return QUESTIONS.find((question) => question.id === this.currentQuestionId) ?? null
  }

  get availableQuestions() {
    return this.noRepeat
      ? QUESTIONS.filter((question) => !this.usedQuestionIds.includes(question.id))
      : QUESTIONS
  }

  get availablePrizeNumbers() {
    const remaining = PRIZE_NUMBERS.filter(
      (number) => !this.usedPrizeNumbers.includes(number),
    )
    return remaining.length > 0 ? remaining : PRIZE_NUMBERS
  }

  get completedEntries() {
    return Object.entries(this.completedGuests)
  }

  toJSON() {
    return {
      selectedGuest: this.selectedGuest,
      currentQuestionId: this.currentQuestionId,
      usedQuestionIds: [...this.usedQuestionIds],
      usedPrizeNumbers: [...this.usedPrizeNumbers],
      completedGuests: { ...this.completedGuests },
      noRepeat: this.noRepeat,
    }
  }

  copy(updates) {
    return new DinnerPartySession({ ...this.toJSON(), ...updates })
  }

  selectGuest(name) {
    const completed = this.completedGuests[name]
    return this.copy({
      selectedGuest: name,
      currentQuestionId: completed ? completed.questionId : null,
    })
  }

  selectGuestFromQuery(name) {
    return this.copy({ selectedGuest: name })
  }

  chooseRandomGuest(random = Math.random) {
    const pending = GUESTS.filter((guest) => !this.completedGuests[guest])
    const pool = pending.length > 0 ? pending : GUESTS
    return this.selectGuest(pool[Math.floor(random() * pool.length)])
  }

  setNoRepeat(noRepeat) {
    return this.copy({ noRepeat })
  }

  setQuestion(question) {
    const usedQuestionIds =
      this.noRepeat && !this.usedQuestionIds.includes(question.id)
        ? [...this.usedQuestionIds, question.id]
        : this.usedQuestionIds

    return this.copy({
      currentQuestionId: question.id,
      usedQuestionIds,
    })
  }

  completeGuest(question, prizeNumber) {
    if (!this.selectedGuest || !question) {
      throw new Error('A selected guest and question are required to complete a turn.')
    }

    const usedQuestionIds =
      this.noRepeat && !this.usedQuestionIds.includes(question.id)
        ? [...this.usedQuestionIds, question.id]
        : this.usedQuestionIds
    const usedPrizeNumbers = this.usedPrizeNumbers.includes(prizeNumber)
      ? this.usedPrizeNumbers
      : [...this.usedPrizeNumbers, prizeNumber]

    return this.copy({
      completedGuests: {
        ...this.completedGuests,
        [this.selectedGuest]: {
          questionId: question.id,
          questionText: question.text,
          prizeNumber,
        },
      },
      usedQuestionIds,
      usedPrizeNumbers,
    })
  }

  reset() {
    return new DinnerPartySession({ noRepeat: this.noRepeat })
  }
}
