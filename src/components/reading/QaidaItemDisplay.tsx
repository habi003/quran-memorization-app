import type { QaidaItem } from '../../types/database'
import { QAIDA_ICONS } from '../../lib/qaidaIcons'
import type { TextSizeScale } from '../../lib/textSize'

// The Arabic text to synthesize for the "hear it" step — one field per
// item_type, matching PROJECT_SPEC.md §4.3's content shape reference.
export function getReadAloudText(item: Pick<QaidaItem, 'item_type' | 'content'>): string {
  const c = item.content
  switch (item.item_type) {
    case 'letter_isolated':
      return String(c.tile ?? '')
    case 'letter_word_pair':
      return String(c.word ?? c.tile ?? '')
    case 'letter_grid_drill':
      return Array.isArray(c.tiles) ? c.tiles.join(' ') : ''
    case 'position_forms':
      return Array.isArray(c.forms) ? c.forms.join(' ') : String(c.letter ?? '')
    case 'similar_letters':
      return Array.isArray(c.group) ? c.group.join(' ') : ''
    case 'syllable_build':
      return String(c.result ?? '')
    case 'word_reading':
      return String(c.word ?? '')
    case 'phrase_reading':
      return String(c.phrase ?? '')
    case 'sentence_reading':
      return String(c.text ?? '')
    case 'paragraph_reading':
      return String(c.text ?? '')
    case 'quranic_example':
      return String(c.text ?? '')
    case 'rule_comparison':
      return String(c.quranic_rasm ?? '')
    default:
      return ''
  }
}

interface QaidaItemDisplayProps {
  item: Pick<QaidaItem, 'item_type' | 'content'>
  textSize: TextSizeScale
}

// Renders whichever item_type is current — one component covering all 12
// shapes from the book, rather than a component per type, since Kid Mode
// only ever shows one at a time and the parent entry form previews the same
// way. Deliberately plain: big centered Arabic is the point, not elaborate
// per-type chrome.
export function QaidaItemDisplay({ item, textSize }: QaidaItemDisplayProps) {
  const c = item.content
  const arabicClass = `text-center leading-relaxed text-slate-800 ${textSize.arabic}`

  switch (item.item_type) {
    case 'letter_isolated':
      return <p dir="rtl" className={arabicClass}>{String(c.tile ?? '')}</p>

    case 'letter_word_pair': {
      const Icon = typeof c.icon_key === 'string' ? QAIDA_ICONS[c.icon_key] : undefined
      return (
        <div className="flex flex-col items-center gap-3">
          <p dir="rtl" className={arabicClass}>{String(c.tile ?? '')}</p>
          <div className="flex flex-col items-center gap-2">
            {Icon ? (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Icon className="h-7 w-7" />
              </div>
            ) : null}
            <p dir="rtl" className="text-center text-2xl text-slate-700">{String(c.word ?? '')}</p>
            {c.meaning_en && <p className="text-sm italic text-slate-400">{String(c.meaning_en)}</p>}
          </div>
        </div>
      )
    }

    case 'letter_grid_drill':
      return (
        <div dir="rtl" className="flex flex-wrap items-center justify-center gap-3">
          {(Array.isArray(c.tiles) ? c.tiles : []).map((tile, i) => (
            <span
              key={i}
              className={`flex h-16 w-16 items-center justify-center rounded-xl bg-white text-3xl text-slate-800 shadow-sm`}
            >
              {tile}
            </span>
          ))}
        </div>
      )

    case 'position_forms':
      return (
        <div className="flex flex-col items-center gap-3">
          <p dir="rtl" className="text-sm text-slate-400">{String(c.letter ?? '')}</p>
          <div dir="rtl" className="flex flex-wrap items-center justify-center gap-4">
            {(Array.isArray(c.forms) ? c.forms : []).map((form, i) => (
              <span key={i} className={arabicClass}>{form}</span>
            ))}
          </div>
        </div>
      )

    case 'similar_letters':
      return (
        <div dir="rtl" className="flex flex-wrap items-center justify-center gap-5">
          {(Array.isArray(c.group) ? c.group : []).map((letter, i) => (
            <span key={i} className={arabicClass}>{letter}</span>
          ))}
        </div>
      )

    case 'syllable_build':
      return (
        <div className="flex flex-col items-center gap-2">
          <div dir="rtl" className="flex items-center gap-2 text-2xl text-slate-500">
            {(Array.isArray(c.parts) ? c.parts : []).map((part, i) => (
              <span key={i}>{part}</span>
            ))}
          </div>
          <p dir="rtl" className={arabicClass}>{String(c.result ?? '')}</p>
        </div>
      )

    case 'word_reading':
      return <p dir="rtl" className={arabicClass}>{String(c.word ?? '')}</p>

    case 'phrase_reading':
      return <p dir="rtl" className={arabicClass}>{String(c.phrase ?? '')}</p>

    case 'sentence_reading':
      return <p dir="rtl" className={arabicClass}>{String(c.text ?? '')}</p>

    case 'paragraph_reading':
      return (
        <div className="flex flex-col items-center gap-3">
          {c.title && <p dir="rtl" className="text-lg font-semibold text-slate-600">{String(c.title)}</p>}
          <p dir="rtl" className={`${arabicClass} text-left`}>{String(c.text ?? '')}</p>
        </div>
      )

    case 'quranic_example':
      return (
        <div className="flex flex-col items-center gap-2">
          <p dir="rtl" className={arabicClass}>{String(c.text ?? '')}</p>
          {c.surah_ref && <p className="text-xs text-slate-400">{String(c.surah_ref)}</p>}
        </div>
      )

    case 'rule_comparison':
      return (
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-1">
            <p className="text-xs text-slate-400">Qur'anic script</p>
            <p dir="rtl" className={arabicClass}>{String(c.quranic_rasm ?? '')}</p>
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-xs text-slate-400">Standard script</p>
            <p dir="rtl" className={arabicClass}>{String(c.imlai_rasm ?? '')}</p>
          </div>
        </div>
      )

    default:
      return null
  }
}
