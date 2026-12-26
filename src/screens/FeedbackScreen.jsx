import { useState } from 'react'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { sfx } from '../lib/sfx.js'
import { sendFeedback } from '../lib/api.js'
import { Icon } from '../components/Icon.jsx'

/**
 * Feedback — le canal le plus court possible entre l'utilisateur et nous.
 *
 * Conçu pour un public dont une partie n'est pas à l'aise à l'écrit en
 * français : L'EMOJI SEUL SUFFIT À ENVOYER. La catégorie et le texte sont
 * des bonus, jamais des conditions. Pas de compte requis (le serveur
 * accepte l'anonyme), et hors-ligne le retour part à la file d'attente —
 * l'utilisateur n'a pas à savoir ce qu'est le réseau.
 */
/**
 * L'échelle d'humeur est un dégradé MÉTÉO — règle maison : aucun visage,
 * aucun œil, aucun être. Le ciel dit l'humeur aussi bien qu'une figure,
 * et se lit dans toutes les langues.
 */
const HUMEURS = [
  { id: 'love', icone: 'sun', label: 'Excellent' },
  { id: 'good', icone: 'cloudSun', label: 'Ça va' },
  { id: 'meh', icone: 'cloudRain', label: 'Bof' },
  { id: 'bad', icone: 'cloudBolt', label: 'Ça coince' },
]

const CATEGORIES = [
  { id: 'idee', icone: 'bulb', label: 'Une idée' },
  { id: 'bug', icone: 'wrench', label: 'Un problème' },
  { id: 'contenu', icone: 'book', label: 'Le contenu' },
  // Le parcours raconté a sa propre case : sans elle, ses retours se
  // dilueraient dans « le contenu » et on ne saurait pas s'il plaît.
  { id: 'beta', icone: 'compass', label: 'Le voyage (bêta)' },
  { id: 'autre', icone: 'chat', label: 'Autre chose' },
]

export function FeedbackScreen({ lang, onBack }) {
  const [mood, setMood] = useState(null)
  const [category, setCategory] = useState(null)
  const [message, setMessage] = useState('')
  const [statut, setStatut] = useState(null) // null | 'envoi' | 'sent' | 'queued' | 'unavailable'

  async function envoyer() {
    if (!mood || statut === 'envoi') return
    setStatut('envoi')
    sfx.click()
    const r = await sendFeedback({ mood, category, message: message.trim() || undefined, lang })
    setStatut(r)
    if (r === 'sent' || r === 'queued') sfx.correct()
  }

  // Après envoi : un merci, pas un formulaire vide qui invite à douter.
  if (statut === 'sent' || statut === 'queued') {
    return (
      <div className="animate-enter flex min-h-0 flex-1 flex-col items-center justify-center bg-cream px-8 text-center">
        <Akermus height={110} state="celebrate" float />
        <h2 className="mt-4 text-title font-extrabold">Tanemmirt !</h2>
        <p className="mt-2 text-small leading-snug text-ink-soft">
          {statut === 'sent'
            ? 'Ton retour est bien arrivé. On lit tout — vraiment.'
            : 'Ton retour est gardé au chaud : il partira tout seul au retour du réseau.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 w-full rounded-2xl bg-action py-3 text-body font-extrabold text-white shadow-[0_4px_0_var(--color-action-dark)] transition-transform duration-75 active:translate-y-[2px]"
        >
          Retour
        </button>
      </div>
    )
  }

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <div className="flex items-center gap-3 px-4 pt-8 pb-1">
        <button type="button" onClick={onBack} aria-label="Retour" className="-my-2 -ml-3 -mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-ink-soft">
          <Icon name="back" size={24} stroke={2.4} />
        </button>
        <h2 className="text-subtitle font-extrabold">Ton avis</h2>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 court:pb-1 cote:grid cote:grid-cols-2 cote:items-start cote:gap-x-8">
        <div className="min-w-0">
        <p className="mt-1 text-caption leading-snug text-ink-soft">
          Un emoji suffit. Le reste, c’est si tu as envie d’en dire plus.
        </p>

        {/* L'humeur — la seule chose requise */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {HUMEURS.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                setMood(h.id)
                sfx.click()
              }}
              aria-pressed={mood === h.id}
              className={`flex flex-col items-center rounded-2xl border-2 py-3 transition-transform duration-75 active:translate-y-[2px] ${
                mood === h.id ? 'border-turquoise bg-turquoise/10' : 'border-line bg-white'
              }`}
            >
              <Icon name={h.icone} size={30} className={mood === h.id ? 'text-turquoise-deep' : 'text-ink-soft'} />
              <span className="mt-1 text-caption font-extrabold text-ink-soft">{h.label}</span>
            </button>
          ))}
        </div>

        {/* La catégorie — facultative */}
        <div className="mt-5 mb-1.5 court:mt-3 text-caption font-extrabold uppercase tracking-wide text-ink-soft">
          Ça parle de quoi ? <span className="font-bold normal-case">(facultatif)</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(category === c.id ? null : c.id)
                sfx.click()
              }}
              aria-pressed={category === c.id}
              className={`rounded-xl border-2 py-2 text-caption font-extrabold transition-transform duration-75 active:translate-y-[1px] ${
                category === c.id ? 'border-turquoise bg-turquoise/10 text-turquoise-deep' : 'border-line bg-white text-ink'
              }`}
            >
              <Icon name={c.icone} size={16} className="mr-1.5 align-[-3px]" />
              {c.label}
            </button>
          ))}
        </div>

        </div>

        <div className="min-w-0">
        {/* Le texte — facultatif */}
        <div className="mt-5 mb-1.5 court:mt-3 text-caption font-extrabold uppercase tracking-wide text-ink-soft">
          Raconte <span className="font-bold normal-case">(facultatif — français, amazigh, comme tu veux)</span>
        </div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
          rows={3}
          placeholder="Dis-nous ce qui t’a plu, manqué, ou étonné…"
          className="block w-full resize-none rounded-xl court:h-16 border-2 border-line bg-white px-3 py-2.5 text-small leading-snug outline-none focus:border-turquoise"
        />

        {statut === 'unavailable' && (
          <p className="mt-2 rounded-xl border border-coral/40 bg-coral/10 px-3 py-2 text-caption leading-snug">
            Le serveur de feedback n’est pas encore ouvert sur cette version — réessaie plus tard.
          </p>
        )}

        <button
          type="button"
          onClick={envoyer}
          disabled={!mood || statut === 'envoi'}
          className="mt-4 w-full rounded-2xl bg-action court:mt-2.5 py-3 text-body font-extrabold text-white shadow-[0_4px_0_var(--color-action-dark)] transition-[transform,box-shadow] duration-75 active:translate-y-[2px] active:shadow-none disabled:bg-sand-2 disabled:text-ink-soft disabled:shadow-none"
        >
          {statut === 'envoi' ? 'Envoi…' : 'Envoyer'}
        </button>

        <p className="mt-3 text-center text-caption leading-snug text-ink-soft">
          Ton retour part sans ton nom, sauf si tu es connecté. Hors-ligne, il attend le réseau
          tout seul.
        </p>
        </div>
      </div>
    </div>
  )
}
