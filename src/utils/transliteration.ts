/**
 * O'zbek transliteratsiya moduli — Kirill ↔ Lotin
 * Spec: DOCs/SPEC_Transliteratsiya_Jadval.md
 */

// Kirill → Lotin: 2-belgili (digraf) avval
const CYR_TO_LAT_MULTI: [string, string][] = [
  ['Ча', 'Cha'], ['ча', 'cha'],
  ['Чи', 'Chi'], ['чи', 'chi'],
  ['Чу', 'Chu'], ['чу', 'chu'],
  ['Шш', 'Sh'],  // avoid double-processing
]

// Kirill → Lotin: to'liq jadval (longest-match birinchi)
const CYR_TO_LAT: [string, string][] = [
  ['Ча', 'Cha'], ['Чо', 'Cho'], ['Чу', 'Chu'], ['Чи', 'Chi'], ['Ча', 'Cha'],
  ['ча', 'cha'], ['чо', 'cho'], ['чу', 'chu'], ['чи', 'chi'],
  ['Ша', 'Sha'], ['Шо', 'Sho'], ['Шу', 'Shu'], ['Ши', 'Shi'],
  ['ша', 'sha'], ['шо', 'sho'], ['шу', 'shu'], ['ши', 'shi'],
  ['Щ', 'Sh'], ['щ', 'sh'],
  ['Ё', 'Yo'], ['ё', 'yo'],
  ['Ю', 'Yu'], ['ю', 'yu'],
  ['Я', 'Ya'], ['я', 'ya'],
  ['Ч', 'Ch'], ['ч', 'ch'],
  ['Ш', 'Sh'], ['ш', 'sh'],
  ['Ъ', 'ʼ'],  ['ъ', 'ʼ'],
  ['Ь', ''],   ['ь', ''],
  ['Ё', 'Yo'], ['ё', 'yo'],
  ['Ў', 'Oʻ'], ['ў', 'oʻ'],
  ['Қ', 'Q'],  ['қ', 'q'],
  ['Ғ', 'Gʻ'], ['ғ', 'gʻ'],
  ['Ҳ', 'H'],  ['ҳ', 'h'],
  ['А', 'A'], ['а', 'a'],
  ['Б', 'B'], ['б', 'b'],
  ['В', 'V'], ['в', 'v'],
  ['Г', 'G'], ['г', 'g'],
  ['Д', 'D'], ['д', 'd'],
  ['Ж', 'J'], ['ж', 'j'],
  ['З', 'Z'], ['з', 'z'],
  ['И', 'I'], ['и', 'i'],
  ['Й', 'Y'], ['й', 'y'],
  ['К', 'K'], ['к', 'k'],
  ['Л', 'L'], ['л', 'l'],
  ['М', 'M'], ['м', 'm'],
  ['Н', 'N'], ['н', 'n'],
  ['О', 'O'], ['о', 'o'],
  ['П', 'P'], ['п', 'p'],
  ['Р', 'R'], ['р', 'r'],
  ['С', 'S'], ['с', 's'],
  ['Т', 'T'], ['т', 't'],
  ['У', 'U'], ['у', 'u'],
  ['Ф', 'F'], ['ф', 'f'],
  ['Х', 'X'], ['х', 'x'],
  ['Ц', 'S'], ['ц', 's'],
  ['Э', 'E'], ['э', 'e'],
  ['Ы', 'I'], ['ы', 'i'],
]

// Lotin → Kirill: longest-match avval
const LAT_TO_CYR_MULTI: [string, string][] = [
  ['Oʻ', 'Ў'], ['oʻ', 'ў'],
  ['Gʻ', 'Ғ'], ['gʻ', 'ғ'],
  ['Ch', 'Ч'], ['ch', 'ч'],
  ['Sh', 'Ш'], ['sh', 'ш'],
  ['Yo', 'Ё'], ['yo', 'ё'],
  ['Yu', 'Ю'], ['yu', 'ю'],
  ['Ya', 'Я'], ['ya', 'я'],
  ['Ye', 'Е'], ['ye', 'е'],
  ['ʼ', 'ъ'],
  ['ʻ', ''],  // oʻ/gʻ ni yuqorida qopladik, qolgan ʻ - olib tashlanadi
]

// Lotin → Kirill: yakka harflar
const LAT_TO_CYR_SINGLE: Record<string, string> = {
  'A': 'А', 'a': 'а',
  'B': 'Б', 'b': 'б',
  'D': 'Д', 'd': 'д',
  'F': 'Ф', 'f': 'ф',
  'G': 'Г', 'g': 'г',
  'H': 'Ҳ', 'h': 'ҳ',
  'I': 'И', 'i': 'и',
  'J': 'Ж', 'j': 'ж',
  'K': 'К', 'k': 'к',
  'L': 'Л', 'l': 'л',
  'M': 'М', 'm': 'м',
  'N': 'Н', 'n': 'н',
  'O': 'О', 'o': 'о',
  'P': 'П', 'p': 'п',
  'Q': 'Қ', 'q': 'қ',
  'R': 'Р', 'r': 'р',
  'S': 'С', 's': 'с',
  'T': 'Т', 't': 'т',
  'U': 'У', 'u': 'у',
  'V': 'В', 'v': 'в',
  'X': 'Х', 'x': 'х',
  'Y': 'Й', 'y': 'й',
  'Z': 'З', 'z': 'з',
  'E': 'Е', 'e': 'е',
}

// Apostrof normalizatsiya: barcha belgilarni kanonikka aylantirish
const APOSTROPHE_LIKE = ['’', '‘', '`', '´', 'ʹ']

function normalizeApostroph(text: string): string {
  let result = text
  for (const ch of APOSTROPHE_LIKE) {
    result = result.split(ch).join("'") // ASCII apostrophe ga
  }
  return result
}

// ASCII apostrof kontekstga qarab kanonikka aylantirish
function resolveApostrophe(text: string): string {
  let result = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === "'") {
      const prev = i > 0 ? text[i - 1].toLowerCase() : ''
      // oʻ / gʻ konteksti
      if (prev === 'o' || prev === 'g') {
        result += 'ʻ' // U+02BB
      } else {
        result += 'ʼ' // U+02BC
      }
    } else {
      result += ch
    }
  }
  return result
}

function normalizeApostrophes(text: string): string {
  return resolveApostrophe(normalizeApostroph(text))
}

// Kirill belgilarmi?
export function hasCyrillic(text: string): boolean {
  return /[Ѐ-ӿ]/.test(text)
}

// Lotin belgilarmi?
export function hasLatin(text: string): boolean {
  return /[a-zA-Z]/.test(text)
}

// Е → kontekstual: so'z boshi yoki unli harfdan keyin → ye, undoshdan keyin → e
const VOWELS_CYR = new Set(['а', 'е', 'ё', 'и', 'й', 'о', 'у', 'ю', 'я', 'ў', 'э', 'ы'])

function cyrillicToLatinChar(char: string, prevChar: string): string {
  const lower = char.toLowerCase()
  if (lower === 'е') {
    const prevLower = prevChar.toLowerCase()
    const isWordStart = !prevChar || prevChar === ' ' || prevChar === '\n' || prevChar === '-'
    const isPrevVowel = VOWELS_CYR.has(prevLower)
    if (isWordStart || isPrevVowel) {
      return char === char.toUpperCase() && char !== lower ? 'Ye' : 'ye'
    }
    return char === char.toUpperCase() && char !== lower ? 'E' : 'e'
  }
  return ''
}

/**
 * Kirill → Lotin
 */
export function cyrToLat(text: string): string {
  if (!text) return text

  let result = ''
  let i = 0

  while (i < text.length) {
    let matched = false

    // 2-belgili longest-match
    if (i + 1 < text.length) {
      const twoChar = text[i] + text[i + 1]
      const found = CYR_TO_LAT.find(([cyr]) => cyr === twoChar)
      if (found) {
        result += found[1]
        i += 2
        matched = true
      }
    }

    if (!matched) {
      const ch = text[i]
      const lower = ch.toLowerCase()

      // Контекстуал Е
      if (lower === 'е') {
        const prevChar = result.length > 0 ? text[i - 1] ?? '' : ''
        const yeOrE = cyrillicToLatinChar(ch, prevChar)
        result += yeOrE || 'e'
        i++
        continue
      }

      // Jadvaldan qidirish
      const found = CYR_TO_LAT.find(([cyr]) => cyr === ch)
      if (found) {
        result += found[1]
      } else {
        result += ch
      }
      i++
    }
  }

  return result
}

/**
 * Lotin → Kirill (longest-match)
 */
export function latToCyr(text: string): string {
  if (!text) return text

  const normalized = normalizeApostrophes(text)
  let result = ''
  let i = 0

  while (i < normalized.length) {
    let matched = false

    // 2+ belgili longest-match
    for (const [lat, cyr] of LAT_TO_CYR_MULTI) {
      if (normalized.startsWith(lat, i)) {
        result += cyr
        i += lat.length
        matched = true
        break
      }
    }

    if (!matched) {
      const ch = normalized[i]
      result += LAT_TO_CYR_SINGLE[ch] ?? ch
      i++
    }
  }

  return result
}

/**
 * Aralash matn → maqsad scriptga o'tkazish
 * targetScript: 'latin' | 'cyrillic'
 */
export function normalizeScript(text: string, targetScript: 'latin' | 'cyrillic'): string {
  if (!text) return text
  const normalized = normalizeApostrophes(text)

  if (targetScript === 'latin') {
    return cyrToLat(normalized)
  } else {
    return latToCyr(normalized)
  }
}

/**
 * Apostrof normalizatsiya (tashqaridan foydalanish uchun)
 */
export { normalizeApostrophes }
