export const GUESTS = [
  'Brenda Fiona Hitipeuw',
  'Ferdina Simamora',
  'Janice Harlina',
  'Rebecca Bennett',
  'Nikita Lee',
  'Yoan Destriana',
  'Jonas Mulia Chandra',
  'Yoshie Augestya',
  'Jemimah Damara Putri',
  'Freddy Evan',
  'Lionita Chyntia',
  'Ariel Giordan Wijaya',
  'Aprilia Marcella',
  'Leonard Max Toshiro',
]

export function getCurrentYear() {
  return new Date().getFullYear()
}

export function getQuestionsForYear(year = getCurrentYear()) {
  return [
    { id: 1, text: 'Apa hal yg ingin kamu lepaskan di tahun ini?' },
    {
      id: 2,
      text: `Bagaimana perbedaan kamu di akhir tahun ${year} dan di awal tahun ${year}?`,
    },
    {
      id: 3,
      text: `Ceritakan momen yg paling berkesan di tahun ini! Yang membuat ${year} menjadi tidak terlupakan.`,
    },
    { id: 4, text: 'Ceritakan kebiasaan / hobi baru kamu di tahun ini!' },
    {
      id: 5,
      text: 'Apa hal yg paling membahagiakan di tahun ini? Yang kalo dipikir bisa bikin kamu senyum-senyum sendiri.',
    },
    { id: 6, text: 'Apa yg menjadi pelajaran paling berharga di tahun ini?' },
    { id: 7, text: 'Ceritakan nasihat terbaik yg kamu terima di tahun ini!' },
    { id: 8, text: 'Ceritakan pengalaman natal kamu yg paling lucu!' },
    {
      id: 9,
      text: 'Apa hal yg paling kamu tunggu-tunggu saat natal? Bagaimana cara mewujudkannya?',
    },
    { id: 10, text: 'Apa hadiah natal yg paling berkesan buat kamu? Mengapa?' },
    {
      id: 11,
      text: 'Bagaimana cara pandang kamu mengenai natal waktu kecil dan waktu dewasa sekarang?',
    },
    {
      id: 12,
      text: 'Jelaskan cara apa yg paling ingin kamu lakukan untuk menjadi pembawa sukacita di hari natal!',
    },
    {
      id: 13,
      text: 'Menurut kamu, apa hal utama yg harus dilakukan orang saat hari Natal?',
    },
    {
      id: 14,
      text: 'Dari semua tokoh dalam kisah kelahiran Tuhan Yesus (Yusuf, Maria, para gembala, dan orang majus). Yg mana yg paling menggambarkan kamu?',
    },
  ]
}

export const QUESTIONS = getQuestionsForYear()

export const PRIZE_NUMBERS = Array.from({ length: 14 }, (_, index) => index + 1)
export const STORAGE_KEY = 'christmas_dinner_2026_state_v2'

export function formatPrizeNo(number) {
  return `#${String(number).padStart(2, '0')}`
}
