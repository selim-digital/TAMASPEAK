import { rem } from '../lib/rem.js'
/**
 * A single answer choice in an exercise.
 * state: 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'
 *
 * Full width on purpose: the button used to shrink to its text ("Non" was 76px wide), which made
 * a small, ragged tap target. Once corrected, right and wrong carry an icon as well as a colour,
 * so the result does not rest on telling turquoise from coral.
 */
const STATES = {
  idle: 'border-line bg-white text-ink',
  selected: 'border-action bg-turquoise/10 text-turquoise-deep',
  correct: 'border-action bg-turquoise/15 text-turquoise-deep',
  wrong: 'border-coral-action bg-coral/12 text-danger-text',
  dim: 'border-line bg-white text-ink-soft',
}

const KEY_STATES = {
  idle: 'bg-sand-2 text-ink-soft',
  selected: 'bg-action text-white',
  correct: 'bg-action text-white',
  wrong: 'bg-coral-action text-white',
  dim: 'bg-sand-2 text-ink-soft',
}

function Mark({ ok }) {
  return (
    <svg width="22" height="22" style={{ width: rem(22), height: rem(22) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
      {ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6L6 18" />}
    </svg>
  )
}

export function ExerciseChoice({ letter, text, state = 'idle', disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={state === 'selected'}
      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-body court:min-h-11 court:py-1.5 font-bold transition-transform active:translate-y-px disabled:cursor-default ${STATES[state]}`}
    >
      <span className={`grid h-6 w-6 flex-none place-items-center rounded-md text-caption font-extrabold ${KEY_STATES[state]}`}>
        {letter}
      </span>
      <span className="min-w-0 flex-1">{text}</span>
      {state === 'correct' && <Mark ok />}
      {state === 'wrong' && <Mark />}
      {state === 'correct' && <span className="sr-only"> — bonne réponse</span>}
      {state === 'wrong' && <span className="sr-only"> — ta réponse</span>}
    </button>
  )
}
