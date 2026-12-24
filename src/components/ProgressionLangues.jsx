import { useState } from 'react'
import { globalStats } from '../lib/progress.js'
import { COURSES } from '../data/courses.js'
import { Tabzimt } from './jewels/Tabzimt.jsx'
import { sfx } from '../lib/sfx.js'

/**
 * The learner's progress, language by language: bar, XP, lessons done, medallions, and the way
 * to start a language over. It lived on the profile screen; it now opens the "Mes langues"
 * screen, where the languages are — the profile keeps one row that leads here.
 */
export function ProgressionLangues({ store, onResetLang }) {
  const [resetEnCours, setResetEnCours] = useState(null) // langId awaiting confirmation
  const { perLang } = globalStats(store, COURSES)
  if (perLang.length === 0) return <p className="text-caption text-ink-soft">Commence une langue pour voir ta progression ici.</p>
  return (
    <div className="flex flex-col gap-2">
      {perLang.map((l) => (
        <div key={l.course.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-cream px-3 py-2.5">
          <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: l.course.accent }} />
          <div className="flex-1">
            <div className="text-small font-extrabold">{l.course.name}</div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-2">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.round((l.done / l.total) * 100)}%`, background: l.course.accent }}
              />
            </div>
          </div>
          <div className="flex-none text-right">
            <div className="text-caption font-extrabold tabular-nums">{l.xp} XP</div>
            <div className="text-caption font-bold text-ink-soft tabular-nums">
              {l.done}/{l.total} leçons
            </div>
          </div>
          {l.medals > 0 && (
            <span className="flex flex-none items-center gap-0.5">
              <Tabzimt size={22} className="block" />
              <span className="text-caption font-extrabold text-ink-soft">×{l.medals}</span>
            </span>
          )}
          {/* Recommencer la langue — en deux temps, et c'est un vrai zéro : la remise est aussi
              poussée au serveur, sinon la fusion ressusciterait tout à la prochaine connexion. */}
          {resetEnCours === l.course.id ? (
            <span className="flex flex-none gap-1">
              <button
                type="button"
                onClick={() => setResetEnCours(null)}
                className="min-h-11 rounded-lg border border-line bg-cream px-2 text-caption font-extrabold text-ink-soft"
              >
                Garder
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetLang(l.course.id)
                  setResetEnCours(null)
                  sfx.click()
                }}
                className="min-h-11 rounded-lg bg-coral-action px-2 text-caption font-extrabold text-white"
              >
                À zéro
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setResetEnCours(l.course.id)}
              aria-label={`Recommencer ${l.course.name} depuis le début`}
              className="cible-44 flex-none text-small text-ink-soft"
            >
              ↺
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
