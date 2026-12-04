import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { EngineClient, type GameReview as ReviewData, type ReviewedMove } from './engineClient'

const LABELS: Record<ReviewedMove['grade'], string> = {
  best: 'Best',
  excellent: 'Excellent',
  good: 'Good',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
  book: 'Book',
}

const COLORS: Record<ReviewedMove['grade'], string> = {
  best: '#81b64c',
  excellent: '#9bd05c',
  good: '#b7c9a4',
  inaccuracy: '#f7c631',
  mistake: '#f7a631',
  blunder: '#fa412d',
  book: '#a08fd8',
}

export function Review({
  pgn,
  whiteName,
  blackName,
  onJump,
  onClose,
}: {
  pgn: string
  whiteName: string
  blackName: string
  onJump: (ply: number) => void
  onClose: () => void
}) {
  const engine = useMemo(() => new EngineClient(), [])
  const [review, setReview] = useState<ReviewData | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    engine
      .review(pgn, 2, (done, total) => {
        if (live) setProgress(total ? done / total : 0)
      })
      .then((result) => {
        if (live) {
          setReview(result)
          setProgress(1)
        }
      })
      .catch((issue: Error) => {
        if (live) setError(issue.message)
      })
    return () => {
      live = false
      engine.close()
    }
  }, [engine, pgn])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal review-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Game review"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close icon-button" aria-label="Close" onClick={onClose}>
          <X size={19} />
        </button>
        <header className="review-header">
          <div>
            <span className="eyebrow">Game review</span>
            <h2>How did you play?</h2>
          </div>
          {review && (
            <div className="review-accuracies">
              <span>
                <small>White</small>
                <strong>{review.accuracy.w}%</strong>
              </span>
              <span>
                <small>Black</small>
                <strong>{review.accuracy.b}%</strong>
              </span>
            </div>
          )}
        </header>

        {!review && !error && (
          <div className="review-loading">
            <div className="analysis-progress">
              <i style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <span>Analysing every move… {Math.round(progress * 100)}%</span>
          </div>
        )}
        {error && <p className="modal-error">{error}</p>}

        {review && (
          <>
            <div className="review-summary">
              {(['w', 'b'] as const).map((color) => (
                <div key={color} className="review-side">
                  <h3>{color === 'w' ? whiteName : blackName}</h3>
                  <div className="review-bars">
                    {(['best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder', 'book'] as const)
                      .filter((grade) => review.counts[color][grade] > 0)
                      .map((grade) => (
                        <span key={grade} className={`grade-pill ${grade}`}>
                          <b>{review.counts[color][grade]}</b>
                          {LABELS[grade]}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="review-moves">
              {review.moves.map((move, index) =>
                index % 2 === 0 ? (
                  <div className="review-row" key={move.ply}>
                    <span className="review-number">{index / 2 + 1}.</span>
                    <ReviewMove move={move} onJump={onJump} />
                    {review.moves[index + 1] ? (
                      <ReviewMove move={review.moves[index + 1]} onJump={onJump} />
                    ) : (
                      <span />
                    )}
                  </div>
                ) : null,
              )}
            </div>
            <p className="review-footnote">
              Click any move to jump to that position. Grades use a fast 2-ply search, so treat
              them as a coach, not a verdict.
            </p>
          </>
        )}
      </section>
    </div>
  )
}

function ReviewMove({
  move,
  onJump,
}: {
  move: ReviewedMove
  onJump: (ply: number) => void
}) {
  return (
    <button
      className={`review-move ${move.grade}`}
      onClick={() => onJump(move.ply + 1)}
      title={
        move.best && move.grade !== 'best'
          ? `Best was ${move.best} (${move.loss >= 0 ? '−' : ''}${move.loss / 100} pawns)`
          : 'Best move'
      }
    >
      <i style={{ background: COLORS[move.grade] }} />
      <strong>{move.san}</strong>
      <small>{LABELS[move.grade]}</small>
    </button>
  )
}
