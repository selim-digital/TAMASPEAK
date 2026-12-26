import { useEffect, useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Volet, VOLETS } from '../components/Volets.jsx'
import { Confetti } from '../components/Confetti.jsx'
import { Tabzimt } from '../components/jewels/Tabzimt.jsx'
import { GemIcon } from '../components/jewels/StatIcons.jsx'
import { TiticheEtTomatiche } from '../components/mascots/TiticheTomatiche.jsx'
import { sfx } from '../lib/sfx.js'
import { shareText, unitShare } from '../lib/share.js'
import { rem } from '../lib/rem.js'

/**
 * Écran « Unité terminée » (v3) : le médaillon tabzimt — la fibule émaillée
 * d'Ath Yenni — surgit avec un effet ressort. Un bijou d'artisanat en trophée.
 */
export function UnitCompleteScreen({
  unit,
  gems = 25,
  hasNext = true,
  courseName = '',
  onContinue,
  // Les histoires de Titiche et Tomatiche que cette unité vient de débloquer.
  histoires = [],
  onHistoire,
}) {
  const [flash, setFlash] = useState(null)

  async function share() {
    sfx.click()
    const res = await shareText(
      unitShare({ courseName, unitLabel: unit?.unitLabel || 'Unité', unitTitle: unit?.title || '' }),
    )
    setFlash(res === 'copied' ? 'Copié !' : res === 'failed' ? 'Partage indisponible' : null)
    setTimeout(() => setFlash(null), 2000)
  }

  useEffect(() => {
    sfx.chest()
    const t = setTimeout(() => sfx.complete(), 350)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className={`animate-enter relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 pb-6 pt-12 text-center court:pt-6 bg-[radial-gradient(120%_70%_at_50%_10%,rgba(16,196,168,0.22),var(--color-cream)_64%)] ${VOLETS}`}>
      <Confetti count={40} />

      <Volet>
      <Tabzimt size={168} animate rays />

      <h2 className="mt-3 text-display font-extrabold">
        Unité terminée ! <span className="text-turquoise-deep">Igerrez !</span>
      </h2>
      <p className="mt-1.5 text-small leading-snug text-ink-soft">
        Tu as terminé <b className="text-ink">{unit?.title}</b>.
        <br />
        Le médaillon <b className="text-ink">« {unit?.unitLabel} »</b> rejoint ta collection.
      </p>
      </Volet>

      <Volet>

      <div className="animate-pop-in mt-5 flex items-center gap-2 rounded-2xl border border-line bg-cream px-5 py-3 text-subtitle font-extrabold text-gold-deep" style={{ animationDelay: '380ms' }}>
        <GemIcon size={24} /> +{gems} gemmes bonus
      </div>

      {histoires.length > 0 && (
        <button
          type="button"
          onClick={() => {
            sfx.click()
            onHistoire?.(histoires[0])
          }}
          className="animate-pop-in mt-4 flex w-full items-end gap-2.5 rounded-2xl border-2 border-turquoise bg-white px-3 pt-2.5 text-left transition active:scale-[.99]"
          style={{ animationDelay: '520ms' }}
        >
          <TiticheEtTomatiche height={62} className="flex-none" />
          <span className="min-w-0 flex-1 pb-2.5">
            <span className="block text-caption font-extrabold uppercase tracking-wide text-turquoise-deep">
              {histoires.length > 1 ? `${histoires.length} histoires débloquées` : 'Histoire débloquée'}
            </span>
            <span className="block text-small font-extrabold leading-snug">« {histoires[0].titre} »</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Une histoire de Titiche et Tomatiche à raconter à vos enfants. Lire →
            </span>
          </span>
        </button>
      )}

      <div className="min-h-3 flex-1 couche:flex-none" />

      {flash && <p className="animate-rise mb-2 text-caption font-bold text-turquoise-deep">{flash}</p>}

      <div className="flex w-full items-center gap-2">
        <Button variant="primary" className="flex-1" onClick={onContinue}>
          {hasNext ? 'Unité suivante' : 'Retour au chemin'}
        </Button>
        <button
          type="button"
          onClick={share}
          aria-label="Partager mon médaillon"
          className="grid h-[50px] w-[50px] flex-none place-items-center rounded-2xl border-2 border-line bg-cream text-turquoise-deep transition active:scale-95"
        >
          <svg width="20" height="20" style={{ width: rem(20), height: rem(20) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
          </svg>
        </button>
      </div>
      </Volet>
    </div>
  )
}
