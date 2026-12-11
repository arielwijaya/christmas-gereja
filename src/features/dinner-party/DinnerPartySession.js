import { getQuestionsForYear } from './data.js'

const EMPTY_SESSION = {
  selectedGuest: null,
  currentQuestionId: null,
  guests: [],
  prizeNumbers: [],
  usedQuestionIds: [],
  usedPrizeNumbers: [],
  completedGuests: {},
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
    const guests = Array.isArray(source.guests) ? source.guests : EMPTY_SESSION.guests
    const prizeNumbers = Array.isArray(source.prizeNumbers)
      ? source.prizeNumbers
      : EMPTY_SESSION.prizeNumbers

    this.selectedGuest = source.selectedGuest ?? EMPTY_SESSION.selectedGuest
    this.currentQuestionId = source.currentQuestionId ?? EMPTY_SESSION.currentQuestionId
    this.guests = [...new Set(
      guests
        .filter((name) => typeof name === 'string')
        .map((name) => name.trim())
        .filter(Boolean),
    )]
    this.prizeNumbers = [...new Set(
      prizeNumbers.filter((number) => Number.isSafeInteger(number) && number > 0),
    )].sort((a, b) => a - b)
    this.usedQuestionIds = Array.isArray(source.usedQuestionIds)
      ? [...source.usedQuestionIds]
      : [...EMPTY_SESSION.usedQuestionIds]
    this.usedPrizeNumbers = Array.isArray(source.usedPrizeNumbers)
      ? [...source.usedPrizeNumbers]
      : [...EMPTY_SESSION.usedPrizeNumbers]
    this.completedGuests = { ...completedGuests }
  }

  get currentQuestion() {
    return (
      getQuestionsForYear().find((question) => question.id === this.currentQuestionId) ??
      null
    )
  }

  get availableQuestions() {
    const remaining = this.questionsRemaining
    return remaining.length > 0 ? remaining : getQuestionsForYear()
  }

  get questionsRemaining() {
    return getQuestionsForYear().filter(
      (question) => !this.usedQuestionIds.includes(question.id),
    )
  }

  get isQuestionCycleComplete() {
    return getQuestionsForYear().length > 0 && this.questionsRemaining.length === 0
  }

  get availablePrizeNumbers() {
    const remaining = this.prizeNumbers.filter(
      (number) => !this.usedPrizeNumbers.includes(number),
    )
    return remaining.length > 0 ? remaining : this.prizeNumbers
  }

  get completedEntries() {
    return Object.entries(this.completedGuests)
  }

  toJSON() {
    return {
      selectedGuest: this.selectedGuest,
      currentQuestionId: this.currentQuestionId,
      guests: [...this.guests],
      prizeNumbers: [...this.prizeNumbers],
      usedQuestionIds: [...this.usedQuestionIds],
      usedPrizeNumbers: [...this.usedPrizeNumbers],
      completedGuests: { ...this.completedGuests },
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
    if (this.guests.length === 0) return this

    const pending = this.guests.filter((guest) => !this.completedGuests[guest])
    const pool = pending.length > 0 ? pending : this.guests
    return this.selectGuest(pool[Math.floor(random() * pool.length)])
  }

  addGuest(name) {
    const normalizedName = this.validateGuestName(name)
    if (this.guests.some((guest) => guest.toLowerCase() === normalizedName.toLowerCase())) {
      throw new Error('Nama peserta tersebut sudah ada.')
    }

    return this.copy({ guests: [...this.guests, normalizedName] })
  }

  renameGuest(currentName, nextName) {
    const normalizedName = this.validateGuestName(nextName)
    if (
      this.guests.some(
        (guest) =>
          guest !== currentName && guest.toLowerCase() === normalizedName.toLowerCase(),
      )
    ) {
      throw new Error('Nama peserta tersebut sudah ada.')
    }
    if (!this.guests.includes(currentName)) {
      throw new Error('Peserta yang akan diubah tidak ditemukan.')
    }

    const completedGuests = { ...this.completedGuests }
    if (Object.hasOwn(completedGuests, currentName)) {
      completedGuests[normalizedName] = completedGuests[currentName]
      delete completedGuests[currentName]
    }

    return this.copy({
      guests: this.guests.map((guest) =>
        guest === currentName ? normalizedName : guest,
      ),
      selectedGuest:
        this.selectedGuest === currentName ? normalizedName : this.selectedGuest,
      completedGuests,
    })
  }

  removeGuest(name) {
    if (!this.guests.includes(name)) {
      throw new Error('Peserta yang akan dihapus tidak ditemukan.')
    }

    const completedGuests = { ...this.completedGuests }
    delete completedGuests[name]

    return this.copy({
      guests: this.guests.filter((guest) => guest !== name),
      selectedGuest: this.selectedGuest === name ? null : this.selectedGuest,
      currentQuestionId: this.selectedGuest === name ? null : this.currentQuestionId,
      completedGuests,
    })
  }

  addPrizeNumber(number) {
    const normalizedNumber = this.validatePrizeNumber(number)
    if (this.prizeNumbers.includes(normalizedNumber)) {
      throw new Error('Nomor undian tersebut sudah ada.')
    }

    return this.copy({
      prizeNumbers: [...this.prizeNumbers, normalizedNumber].sort((a, b) => a - b),
    })
  }

  updatePrizeNumber(currentNumber, nextNumber) {
    const normalizedNumber = this.validatePrizeNumber(nextNumber)
    if (!this.prizeNumbers.includes(currentNumber)) {
      throw new Error('Nomor undian yang akan diubah tidak ditemukan.')
    }
    if (this.usedPrizeNumbers.includes(currentNumber)) {
      throw new Error('Nomor yang sudah diundi tidak dapat diubah sebelum reset sesi.')
    }
    if (
      normalizedNumber !== currentNumber &&
      this.prizeNumbers.includes(normalizedNumber)
    ) {
      throw new Error('Nomor undian tersebut sudah ada.')
    }

    return this.copy({
      prizeNumbers: this.prizeNumbers
        .map((number) => (number === currentNumber ? normalizedNumber : number))
        .sort((a, b) => a - b),
    })
  }

  removePrizeNumber(number) {
    if (!this.prizeNumbers.includes(number)) {
      throw new Error('Nomor undian yang akan dihapus tidak ditemukan.')
    }
    if (this.usedPrizeNumbers.includes(number)) {
      throw new Error('Nomor yang sudah diundi tidak dapat dihapus sebelum reset sesi.')
    }
    if (this.prizeNumbers.length <= 1) {
      throw new Error('Minimal harus ada satu nomor undian.')
    }

    return this.copy({
      prizeNumbers: this.prizeNumbers.filter((prizeNumber) => prizeNumber !== number),
    })
  }

  validateGuestName(name) {
    if (typeof name !== 'string') throw new Error('Nama peserta wajib berupa teks.')
    const normalizedName = name.trim()
    if (!normalizedName) throw new Error('Nama peserta tidak boleh kosong.')
    if (normalizedName.length > 80) throw new Error('Nama peserta maksimal 80 karakter.')
    return normalizedName
  }

  validatePrizeNumber(number) {
    const normalizedNumber = Number(number)
    if (!Number.isSafeInteger(normalizedNumber) || normalizedNumber <= 0) {
      throw new Error('Nomor undian harus berupa bilangan bulat lebih besar dari 0.')
    }
    return normalizedNumber
  }

  setQuestion(question) {
    const startsNewCycle = this.isQuestionCycleComplete
    const usedQuestionIds = startsNewCycle
      ? [question.id]
      : this.usedQuestionIds.includes(question.id)
        ? this.usedQuestionIds
        : [...this.usedQuestionIds, question.id]

    return this.copy({
      currentQuestionId: question.id,
      usedQuestionIds,
    })
  }

  completeGuest(question, prizeNumber) {
    if (!this.selectedGuest || !question) {
      throw new Error('A selected guest and question are required to complete a turn.')
    }
    const normalizedPrizeNumber = this.validatePrizeNumber(prizeNumber)
    if (!this.prizeNumbers.includes(normalizedPrizeNumber)) {
      throw new Error('Nomor undian belum tersedia.')
    }

    const usedPrizeNumbers = this.usedPrizeNumbers.includes(normalizedPrizeNumber)
      ? this.usedPrizeNumbers
      : [...this.usedPrizeNumbers, normalizedPrizeNumber]

    return this.copy({
      completedGuests: {
        ...this.completedGuests,
        [this.selectedGuest]: {
          questionId: question.id,
          questionText: question.text,
          prizeNumber: normalizedPrizeNumber,
        },
      },
      usedPrizeNumbers,
    })
  }

  reset() {
    return new DinnerPartySession({
      guests: this.guests,
      prizeNumbers: this.prizeNumbers,
    })
  }
}
