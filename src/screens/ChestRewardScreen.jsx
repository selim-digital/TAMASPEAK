import { useEffect, useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Volet, VOLETS } from '../components/Volets.jsx'
import { Confetti } from '../components/Confetti.jsx'
import { Tabzimt } from '../components/jewels/Tabzimt.jsx'
import { GemIcon } from '../components/jewels/StatIcons.jsx'
import { treasureForChest } from '../components/treasures/treasures.js'
import { sfx } from '../lib/sfx.js'

/**
 * Écran d'ouverture de coffre : le médaillon tabzimt s'ouvre sur un trésor
 * — plat, objet du quotidien ou monument — plus des gemmes. Plusieurs
 * trésors sont des mots du vocabulaire : la récompense devient une
 * mini-leçon.
 */
export function ChestRewardScreen({ gems = 15, chest, course, onContinue }) {
  const [open, setOpen] = useState(false)
  const dish = treasureForChest(course, chest?.id)
  const Art = dish.Art

  useEffect(() => {
    const t = setTimeout(() => {
      setOpen(true)
      sfx.chest()
    }, 600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className={`animate-enter relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 pb-6 pt-10 text-center court:pt-6 bg-[radial-gradient(120%_70%_at_50%_16%,rgba(240,180,41,0.2),var(--color-cream)_64%)] ${VOLETS}`}>
      {open && <Confetti count={30} />}

      <Volet>
      {open ? (
        <div className="animate-pop" aria-hidden="true">
          <Art width={190} />
        </div>
      ) : (
        <div className="animate-bob" aria-hidden="true">
          <Tabzimt size={150} />
        </div>
      )}

      </Volet>

      <Volet>
      <h2 className="mt-4 text-display font-extrabold">{open ? `${dish.name} !` : 'Un cadeau !'}</h2>

      {open ? (
        <>
          <p className="animate-rise mt-1 text-small font-semibold text-ink-soft">
            {dish.name} — {dish.fr}. {dish.note}
          </p>
          <div className="animate-pop-in mt-4 flex items-center gap-2 rounded-2xl border border-line bg-cream px-5 py-3 text-title font-extrabold text-gold-deep">
            <GemIcon size={26} /> +{gems} gemmes
          </div>
        </>
      ) : (
        <p className="mt-2 text-small text-ink-soft">Le médaillon s'ouvre…</p>
      )}

      <div className="min-h-3 flex-1 couche:flex-none" />

      <Button variant="primary" onClick={onContinue} disabled={!open}>
        Super !
      </Button>
      </Volet>
    </div>
  )
}
