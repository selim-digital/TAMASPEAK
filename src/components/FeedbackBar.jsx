import { Icon } from './Icon.jsx'
/**
 * Feedback banner shown after checking an answer.
 * IMPORTANT: rendered in normal flow ABOVE the action button (never
 * absolutely positioned), so it can't overlap the button.
 */
export function FeedbackBar({ correct, word, answer, reformule }) {
  const showPair = word && word !== answer // évite « X » = X sur les questions sans mot source
  return (
    <div
      className={`animate-rise rounded-2xl px-4 py-3 court:py-2 ${correct ? 'bg-turquoise/15' : 'bg-coral/15'}`}
      role="status"
    >
      <div className={`flex items-center gap-2 text-body font-extrabold ${correct ? 'text-turquoise-deep' : 'text-danger-text'}`}>
        <Icon name={correct ? 'check' : 'close'} size={18} stroke={2.8} />
        {correct ? 'Igerrez ! (Excellent !)' : 'Presque !'}
      </div>
      <div className="mt-0.5 text-small text-ink-soft">
        {correct ? (
          showPair ? (
            <>
              « {word} » = <b className="text-ink">{answer}</b>
            </>
          ) : (
            <b className="text-ink">{answer}</b>
          )
        ) : (
          <>
            La bonne réponse : <b className="text-ink">{answer}</b>
          </>
        )}
      </div>
      {/* Quand un personnage portait l'énoncé, c'est lui qui reprend la main.
          Il REFORMULE — il ne juge pas : l'exercice a déjà dit que c'était
          raté, et on n'ajoute pas de la honte à un adulte qui apprend. */}
      {!correct && reformule && (
        <div className="mt-1.5 text-caption font-semibold italic text-ink-soft">{reformule}</div>
      )}
    </div>
  )
}
