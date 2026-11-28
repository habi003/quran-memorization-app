import { useState } from 'react'
import { StickyNote } from 'lucide-react'
import { playTap } from '../../lib/sounds'

interface AyahNoteBadgeProps {
  note?: string
}

// A small tappable reveal for a parent-left note on the current ayah —
// shown during both the memorization flow and revision, wherever an ayah is
// on screen. Renders nothing when there's no note, so it never adds visual
// clutter to the common case.
export function AyahNoteBadge({ note }: AyahNoteBadgeProps) {
  const [open, setOpen] = useState(false)

  if (!note) return null

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          playTap()
          setOpen((o) => !o)
        }}
        className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 transition active:scale-95"
      >
        <StickyNote className="h-3.5 w-3.5" />
        {open ? 'Hide note' : 'A note from your parent'}
      </button>
      {open && (
        <p className="animate-fade-in-up max-w-xs rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{note}</p>
      )}
    </div>
  )
}
