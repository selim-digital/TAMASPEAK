import { useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Icon } from '../components/Icon.jsx'
import { YazMark } from '../components/Logo.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { installer, noterFait, useInstallation } from '../lib/installation.js'
import { sfx } from '../lib/sfx.js'

/**
 * "Install the app": shown on its own at the second opening, and from "Moi" at any time.
 *
 * One screen, four faces, according to what the device allows (lib/installation.js). Browsers
 * word and place their menus differently and change them often: the steps name what to look for,
 * and only give a position when it helps.
 *
 * It promises only what installing really brings: an icon, and an app that opens full screen.
 */
const ETAPES = {
  ios: [
    { icone: 'shareUp', texte: <>Touche <b>Partager</b>, en bas de l’écran ou près de l’adresse. Tu ne le vois pas ? Il est dans le menu <b>•••</b>.</> },
    { icone: 'plusSquare', texte: <>Fais défiler la liste et choisis <b>Sur l’écran d’accueil</b>.</> },
    { icone: 'check', texte: <>Touche <b>Ajouter</b>. C’est tout.</> },
  ],
  android: [
    { icone: 'dots', texte: <>Ouvre le menu de ton navigateur : <b>⋮</b> en haut, ou <b>≡</b> en bas.</> },
    { icone: 'plusSquare', texte: <>Choisis <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</> },
    { icone: 'check', texte: <>Confirme. C’est tout.</> },
  ],
  navigateur: [
    { icone: 'dots', texte: <>Tama Speak est ouvert à l’intérieur d’une autre application. Ouvre son menu : <b>•••</b> ou <b>⋮</b>.</> },
    { icone: 'globe', texte: <>Choisis <b>Ouvrir dans le navigateur</b>, ou copie l’adresse ci-dessous.</> },
    { icone: 'download', texte: <>Une fois dans ton navigateur, connecte-toi : tu pourras installer l’app depuis l’onglet <b>Moi</b>.</> },
  ],
}

function Etapes({ mode }) {
  return (
    <ol className="mt-4 w-full overflow-hidden rounded-2xl border border-line bg-white text-left">
      {ETAPES[mode].map((e, i) => (
        <li key={e.icone} className={`flex items-center gap-3 px-3.5 py-3 ${i ? 'border-t border-line' : ''}`}>
          <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-turquoise-deep text-white" aria-hidden="true">
            <Icon name={e.icone} size={21} />
          </span>
          <span className="min-w-0 flex-1 text-small leading-snug text-ink">
            <span className="sr-only">Étape {i + 1}. </span>
            {e.texte}
          </span>
        </li>
      ))}
    </ol>
  )
}

export function InstallerScreen({ connecte, onDone }) {
  const { mode } = useInstallation()
  const [acceptee, setAcceptee] = useState(false)
  const [copie, setCopie] = useState(null) // null | 'ok' | 'non'

  async function lancer() {
    sfx.click()
    // Refused in the browser's own dialog: that is a "later", we do not ask a second time.
    if (await installer()) setAcceptee(true)
    else onDone()
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setCopie('ok')
    } catch {
      setCopie('non')
    }
  }

  const parEtapes = !acceptee && !!ETAPES[mode]
  // Installed from elsewhere while the screen was open (the browser's own menu, for instance).
  const finie = acceptee || !mode

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col text-center bg-[radial-gradient(130%_80%_at_50%_6%,rgba(16,196,168,0.18),var(--color-cream)_60%)]">
      {/* The steps scroll on a small phone; the buttons below never leave the screen. */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-10 pb-4">
        {/* The icon as it will appear on the phone, with its name under it. */}
        <div className="flex items-end justify-center gap-4">
          <div className="flex flex-col items-center gap-1.5">
            <span className="grid h-20 w-20 place-items-center rounded-[22px] bg-gradient-to-br from-turquoise to-turquoise-dark text-white shadow-lg shadow-turquoise/30">
              <YazMark size={44} />
            </span>
            <span className="text-caption font-bold">Tama Speak</span>
          </div>
          {/* With steps to read, a small phone needs the room. */}
          <Akermus height={parEtapes ? 76 : 120} state={finie ? 'celebrate' : 'idle'} float />
        </div>

        <h2 className="mt-5 text-title font-extrabold leading-tight">
          {finie ? 'C’est parti !' : 'Garde Tama Speak sous la main'}
        </h2>
        <p className="mx-auto mt-2 max-w-[19rem] text-small leading-snug text-ink-soft" role="status">
          {finie
            ? 'L’icône arrive sur ton écran d’accueil dans quelques instants. La prochaine fois, ouvre l’app depuis elle.'
            : 'Une icône sur ton écran d’accueil, et tes leçons s’ouvrent en un geste, en plein écran.'}
        </p>

        {parEtapes && <Etapes mode={mode} />}

        {parEtapes && mode === 'ios' && (
          <p className="mt-3 text-caption leading-snug text-ink-soft">
            {connecte
              ? 'La première fois, l’app peut te demander de te reconnecter : ta progression t’attend dans ton compte.'
              : 'Crée d’abord ton compte : c’est lui qui apporte ta progression dans l’app installée.'}
          </p>
        )}
        {parEtapes && mode === 'navigateur' && (
          <p className="mt-3 text-center text-small font-extrabold">
            {copie === 'non' ? `À recopier : ${window.location.host}` : window.location.host}
          </p>
        )}
      </div>

      <div className="flex flex-none flex-col items-center px-6 pt-2 pb-5">
        {finie ? (
          <Button onClick={onDone}>Continuer</Button>
        ) : mode === 'direct' ? (
          <Button onClick={lancer}>Installer l’app</Button>
        ) : mode === 'navigateur' ? (
          // The answer is written on the button: the address above may be scrolled out of sight.
          <Button onClick={copier}>{copie === 'ok' ? 'Adresse copiée' : 'Copier l’adresse'}</Button>
        ) : (
          <Button
            onClick={() => {
              sfx.click()
              noterFait()
              onDone()
            }}
          >
            C’est fait
          </Button>
        )}
        {!finie && (
          <button type="button" onClick={onDone} className="mt-1.5 min-h-11 px-6 text-small font-bold text-ink-soft underline">
            Plus tard
          </button>
        )}
      </div>
    </div>
  )
}
