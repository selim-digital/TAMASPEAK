import { makeBadges } from '../data/badges.js'
import { isUnitComplete } from '../data/courses.js'
import { landOf } from '../data/journey.js'
import { lessonsDone } from '../lib/progress.js'
import { Tabzimt } from '../components/jewels/Tabzimt.jsx'
import { treasureCollection } from '../components/treasures/treasures.js'
import { FlameIcon, StarIcon, GemIcon } from '../components/jewels/StatIcons.jsx'
import { Icon } from '../components/Icon.jsx'

function Stat({ icon, value, label }) {
  return (
    <div className="flex-1 rounded-2xl border border-line bg-cream px-2 py-3 text-center">
      <div className="flex items-center justify-center gap-1 text-subtitle font-extrabold text-turquoise-deep tabular-nums">
        {icon} {value}
      </div>
      <div className="mt-0.5 text-caption font-extrabold uppercase tracking-wide text-ink-soft">{label}</div>
    </div>
  )
}

/** Petite coche « leçons » assortie aux icônes bijoux. */
function CheckIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="25" fill="url(#jw-silver)" />
      <circle cx="28" cy="28" r="20.5" fill="var(--color-cream)" />
      <circle cx="28" cy="28" r="15" fill="url(#jw-turq)" />
      <path d="M21.5 28.5l4.5 4.5 8.5-9" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Écran Trophées (v3) : statistiques bijoux, collection de médaillons du
 * voyage (une tabzimt par unité, révélée quand l'unité est terminée),
 * puis badges dérivés de la progression.
 */
/**
 * A badge's emblem. What was earned over time is a jewel (flame, gem, unit medallion); the rest is
 * a line icon. The keys come from data/badges.js.
 */
function Insigne({ nom }) {
  if (nom === 'flame') return <FlameIcon size={38} />
  if (nom === 'gem') return <GemIcon size={38} />
  if (nom === 'medaillon') return <Tabzimt size={40} />
  return <Icon name={nom} size={30} className="text-turquoise-deep" />
}

export function TrophiesScreen({ course, progress, onBack }) {
  const badges = makeBadges(course)
  const { units } = course
  const tresors = treasureCollection(course, progress.statuses)
  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <div className="flex items-center gap-3 px-4 pt-8 pb-2">
        <button type="button" onClick={onBack} aria-label="Retour" className="-my-2 -ml-3 -mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-ink-soft">
          <Icon name="back" size={24} stroke={2.4} />
        </button>
        <h2 className="text-subtitle font-extrabold">
          Trophées <span className="text-caption font-bold text-ink-soft">· {course.name}</span>
        </h2>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8">
        <div className="mt-1 flex gap-2.5">
          <Stat icon={<GemIcon size={20} />} value={progress.gems} label="Gemmes" />
          <Stat icon={<StarIcon size={20} />} value={progress.xp} label="XP" />
          <Stat icon={<FlameIcon size={20} />} value={progress.streak} label="Série" />
          <Stat icon={<CheckIcon size={20} />} value={lessonsDone(course, progress)} label="Leçons" />
        </div>

        <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
          Médaillons du voyage
        </div>
        <div className="grid grid-cols-2 gap-3 couche:grid-cols-4 ample:grid-cols-5">
          {units.map((unit, i) => {
            const land = landOf(i, course.land)
            const done = isUnitComplete(progress.statuses, unit)
            return (
              <div
                key={unit.id}
                className={`relative overflow-hidden rounded-2xl border ${
                  done ? 'border-turquoise/40 bg-cream' : 'border-line bg-sand'
                }`}
              >
                <img
                  src={land.img}
                  alt=""
                  className={`h-16 w-full object-cover transition-[filter,opacity] duration-700 ${done ? '' : 'opacity-55 grayscale'}`}
                />
                <div className="absolute right-1.5 top-1.5 drop-shadow-sm">
                  <Tabzimt size={32} className={`block transition-[filter,opacity] duration-700 ${done ? '' : 'opacity-70 grayscale'}`} />
                </div>
                <div className="px-2.5 py-1.5">
                  <div className="text-caption font-extrabold leading-tight">
                    {unit.unitLabel}
                    {done && <span className="ml-1 text-turquoise-deep">✓</span>}
                  </div>
                  <div className="mt-0.5 text-caption leading-tight text-ink-soft">{land.region}</div>
                </div>
              </div>
            )
          })}
        </div>

        {/* La collection des trésors : ce que les coffres ont déjà offert,
            et tout ce qu'il reste à découvrir. Les trésors non atteignables
            dans CE cours (moins de coffres que de trésors) restent visibles :
            c'est une invitation à ouvrir une autre langue. */}
        <div className="mt-6 mb-2 flex items-baseline gap-2">
          <span className="text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">Trésors</span>
          <span className="text-caption font-extrabold tabular-nums text-ink-soft">
            {tresors.filter((t) => t.earned).length}/{tresors.length}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 couche:grid-cols-5 ample:grid-cols-6">
          {tresors.map((t) => {
            const TArt = t.Art
            return (
              <div
                key={t.id}
                className={`flex flex-col items-center rounded-2xl border p-2 text-center ${
                  t.earned ? 'border-turquoise/40 bg-cream' : 'border-line bg-sand'
                }`}
              >
                <div className={t.earned ? '' : 'opacity-45 grayscale'} aria-hidden="true">
                  <TArt width={64} />
                </div>
                <div className="mt-1 text-caption font-extrabold leading-tight">
                  {t.earned ? t.name : '· · ·'}
                </div>
                <div className="mt-0.5 text-caption leading-tight text-ink-soft">
                  {t.earned ? t.fr : 'dans un coffre'}
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">Badges</div>
        <div className="grid grid-cols-3 gap-3 couche:grid-cols-5 ample:grid-cols-6">
          {badges.map((b) => {
            const earned = b.earned(progress)
            return (
              <div
                key={b.id}
                className={`flex flex-col items-center rounded-2xl border p-3 text-center ${earned ? 'border-turquoise/40 bg-turquoise/10' : 'border-line bg-sand opacity-60'}`}
              >
                <div className="grid h-10 place-items-center" aria-hidden="true">
                  {earned ? <Insigne nom={b.icon} /> : <Icon name="lock" size={26} className="text-ink-soft" />}
                </div>
                <div className="mt-1.5 text-caption font-extrabold leading-tight">{b.title}</div>
                <div className="mt-0.5 text-caption leading-tight text-ink-soft">{b.desc}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
