import assert from 'node:assert/strict'
import test from 'node:test'
import { DinnerPartySession } from './DinnerPartySession.js'
import { getQuestionsForYear, QUESTIONS } from './data.js'

test('builds year-specific question text from the requested year', () => {
  const questions = getQuestionsForYear(2042)

  assert.match(questions[1].text, /akhir tahun 2042 dan di awal tahun 2042/)
  assert.match(questions[2].text, /membuat 2042 menjadi tidak terlupakan/)
})

test('starts without seeded participants or prize numbers', () => {
  const session = new DinnerPartySession()

  assert.deepEqual(session.guests, [])
  assert.deepEqual(session.prizeNumbers, [])
})

test('starts a new question cycle only after every question has been used', () => {
  let session = new DinnerPartySession()

  for (const question of QUESTIONS) {
    assert.ok(session.availableQuestions.some(({ id }) => id === question.id))
    session = session.setQuestion(question)
  }

  assert.equal(session.isQuestionCycleComplete, true)
  assert.equal(session.questionsRemaining.length, 0)
  assert.equal(session.availableQuestions.length, QUESTIONS.length)

  const nextQuestion = QUESTIONS[0]
  const nextCycle = session.setQuestion(nextQuestion)

  assert.deepEqual(nextCycle.usedQuestionIds, [nextQuestion.id])
  assert.equal(nextCycle.isQuestionCycleComplete, false)
  assert.equal(session.usedQuestionIds.length, QUESTIONS.length)
})

test('supports guest CRUD and preserves completion when renaming', () => {
  let session = new DinnerPartySession({ guests: [], prizeNumbers: [1, 2] })
  session = session.addGuest('  Brenda  ').selectGuest('Brenda')
  session = session.setQuestion(QUESTIONS[0]).completeGuest(QUESTIONS[0], 1)

  const renamed = session.renameGuest('Brenda', 'Brenda Lee')
  assert.deepEqual(renamed.guests, ['Brenda Lee'])
  assert.equal(renamed.selectedGuest, 'Brenda Lee')
  assert.equal(renamed.completedGuests['Brenda Lee'].prizeNumber, 1)
  assert.throws(() => renamed.addGuest(' brenda lee '), /sudah ada/)

  const removed = renamed.removeGuest('Brenda Lee')
  assert.deepEqual(removed.guests, [])
  assert.equal(removed.selectedGuest, null)
  assert.deepEqual(removed.completedGuests, {})
})

test('supports prize number CRUD while protecting numbers already drawn', () => {
  const session = new DinnerPartySession({ guests: [], prizeNumbers: [1, 2] })
  const added = session.addPrizeNumber('3')
  const updated = added.updatePrizeNumber(3, '4')
  const removed = updated.removePrizeNumber(4)

  assert.deepEqual(removed.prizeNumbers, [1, 2])
  assert.throws(() => session.addPrizeNumber(2), /sudah ada/)
  assert.throws(() => session.addPrizeNumber(0), /lebih besar dari 0/)

  const used = session.copy({ usedPrizeNumbers: [1] })
  assert.throws(() => used.updatePrizeNumber(1, 5), /sudah diundi/)
  assert.throws(() => used.removePrizeNumber(1), /sudah diundi/)
})

test('does not complete a draw without a configured prize number', () => {
  const session = new DinnerPartySession({ guests: ['Ari'], prizeNumbers: [] })
    .selectGuest('Ari')

  assert.throws(
    () => session.completeGuest(QUESTIONS[0], 1),
    /Nomor undian belum tersedia/,
  )
})

test('reset preserves the managed guest and prize lists', () => {
  const session = new DinnerPartySession({
    selectedGuest: 'Ari',
    currentQuestionId: QUESTIONS[0].id,
    guests: ['Ari'],
    prizeNumbers: [7, 9],
    usedQuestionIds: [1, 2],
    usedPrizeNumbers: [7],
    completedGuests: {
      Ari: {
        questionId: QUESTIONS[0].id,
        questionText: QUESTIONS[0].text,
        prizeNumber: 7,
      },
    },
  })

  const reset = session.reset()

  assert.equal(reset.selectedGuest, null)
  assert.equal(reset.currentQuestionId, null)
  assert.deepEqual(reset.guests, ['Ari'])
  assert.deepEqual(reset.prizeNumbers, [7, 9])
  assert.deepEqual(reset.usedQuestionIds, [])
  assert.deepEqual(reset.usedPrizeNumbers, [])
  assert.deepEqual(reset.completedGuests, {})
})
