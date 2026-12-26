import { useEffect, useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Volet, VOLETS } from '../components/Volets.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { cheerFor } from '../components/mascots/Family.jsx'
import { Confetti } from '../components/Confetti.jsx'
import { sfx } from '../lib/sfx.js'
import { shareText, lessonShare } from '../lib/share.js'
import { Icon } from '../components/Icon.jsx'
import { rem } from '../lib/rem.js'

/** Anime un nombre de 0 → target. */
function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return
    }
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // Filet de sécurité : garantit la valeur finale même si rAF est
    // suspendu (onglet non peint / arrière-plan).
    const fallback = setTimeout(() => setValue(target), duration + 120)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(fallback)
    }
  }, [target, duration])
  return value
}

function Reward({ value, label, tone = 'turquoise', delay = 0 }) {
  const toneCls = tone === 'coral' ? 'text-coral' : 'text-turquoise-deep'
  return (
    <div
      className="animate-pop-in flex-1 rounded-2xl border border-line bg-cream px-2 py-3.5 text-center"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`text-title font-extrabold ${toneCls}`}>{value}</div>
      <div className="mt-1 text-caption font-extrabold uppercase tracking-wide text-ink-soft">{label}</div>
    </div>
  )
}

/**
 * Screen 4 — Fin de leçon (réussite) : confettis, XP qui grimpe,
 * récompenses en cascade, mascotte qui surgit.
 */
export function LessonCompleteScreen({
  correct = 0,
  total = 0,
  xp = 20,
  streak = 4,
  cheerCount = 0,
  courseName = '',
  onContinue,
  // Ce qu'il reste avant la prochaine histoire de Titiche et Tomatiche.
  teaser = null,
}) {
  const xpShown = useCountUp(xp)
  const { member, message } = cheerFor(cheerCount)
  const [flash, setFlash] = useState(null)

  async function share() {
    sfx.click()
    const res = await shareText(lessonShare({ courseName, correct, total, streak }))
    setFlash(res === 'copied' ? 'Copié !' : res === 'failed' ? 'Partage indisponible' : null)
    setTimeout(() => setFlash(null), 2000)
  }
  useEffect(() => {
    sfx.complete()
    sfx.pop(0.5) // atterrissage du saut d'Akermus
  }, [])

  return (
    <div className={`animate-enter relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 pb-6 pt-10 text-center court:pt-4 court:pb-4 bg-[radial-gradient(120%_70%_at_50%_10%,rgba(16,196,168,0.2),var(--color-cream)_62%)] ${VOLETS}`}>
      <Confetti count={34} />

      <Volet>
      <div className="animate-pop">
        <Akermus height={150} state="celebrate" />
      </div>

      <h2 className="mt-3 text-display font-extrabold">
        Igerrez ! <span className="text-turquoise-deep">Bravo !</span>
      </h2>
      <p className="mt-1.5 text-small leading-snug text-ink-soft">
        Tu as terminé ta leçon.
        <br />« Igerrez » veut dire « c'est excellent » en kabyle.
      </p>

      </Volet>

      <Volet>
      <div className="mt-5 flex w-full gap-3 court:mt-3 couche:mt-0">
        <Reward value={`+${xpShown}`} label="XP gagnés" delay={80} />
        <Reward value={streak} label="Série de jours" tone="coral" delay={200} />
        <Reward value={`${correct}/${total}`} label="Bonnes réponses" delay={320} />
      </div>

      {/* Un membre de la famille vient féliciter l'élève. */}
      <div className="animate-rise mt-4 flex w-full items-end gap-2 text-left" style={{ animationDelay: '450ms' }}>
        <div className="fam-anim flex-none">
          <member.Comp height={58} />
        </div>
        <div className="mb-1.5 flex-1 rounded-2xl rounded-bl-md border border-line bg-cream p-2.5 text-caption font-semibold leading-snug">
          <b className="text-turquoise-deep">{member.name}</b> — {message}
        </div>
      </div>

      {teaser && (
        <p
          className="animate-rise mt-3 w-full rounded-2xl border border-gold/50 bg-gold/10 px-3 py-2 text-caption font-bold leading-snug text-ink"
          style={{ animationDelay: '600ms' }}
        >
          <Icon name="book" size={16} className="mr-1.5 align-[-3px]" />{teaser}
        </p>
      )}

      <div className="min-h-3 flex-1 couche:flex-none" />

      {flash && <p className="animate-rise mb-2 text-caption font-bold text-turquoise-deep">{flash}</p>}

      <div className="flex w-full items-center gap-2">
        <Button variant="primary" className="flex-1" onClick={onContinue}>
          Continuer
        </Button>
        <button
          type="button"
          onClick={share}
          aria-label="Partager mon résultat"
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
