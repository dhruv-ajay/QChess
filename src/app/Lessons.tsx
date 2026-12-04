import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react'
import { Board } from './Board'

type LessonStep = {
  fen: string
  prompt: string
  move: string
  note: string
}

type Lesson = {
  id: string
  title: string
  blurb: string
  emoji: string
  steps: LessonStep[]
}

export const LESSONS: Lesson[] = [
  {
    id: 'rook',
    title: 'Rooks own open lines',
    blurb: 'Straight lines, long range.',
    emoji: '🏰',
    steps: [
      {
        fen: '4k3/8/8/8/8/8/4r3/4R1K1 w - - 0 1',
        prompt: 'Capture the black rook with your rook.',
        move: 'e1e2',
        note: 'Rooks move any distance along a rank or file, and capture the same way.',
      },
      {
        fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1',
        prompt: 'Slide your rook to the eighth rank to give check.',
        move: 'a1a8',
        note: 'An open file is a highway. The eighth rank is where rooks do damage.',
      },
    ],
  },
  {
    id: 'bishop',
    title: 'Bishops and diagonals',
    blurb: 'One colour, all the way across.',
    emoji: '♝',
    steps: [
      {
        fen: '7k/8/8/6p1/8/8/8/2B1K3 w - - 0 1',
        prompt: 'Capture the pawn on the long diagonal.',
        move: 'c1g5',
        note: 'A bishop born on a light square stays on light squares forever.',
      },
      {
        fen: '7k/8/8/6q1/8/8/8/2B1K3 w - - 0 1',
        prompt: 'Win the queen with the same diagonal.',
        move: 'c1g5',
        note: 'Long diagonals are dangerous: pieces on them can be hit from far away.',
      },
    ],
  },
  {
    id: 'knight',
    title: 'Knight forks',
    blurb: 'The only piece that jumps.',
    emoji: '♞',
    steps: [
      {
        fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
        prompt: 'Check the king and attack the rook at the same time.',
        move: 'b5c7',
        note: 'That is a fork: two targets, one move. The knight lands on c7 and hits both.',
      },
      {
        fen: '4k3/8/8/8/2N5/8/8/4K3 w - - 0 1',
        prompt: 'Give check with the knight.',
        move: 'c4d6',
        note: 'Knights love central squares: eight moves from the middle, two from a corner.',
      },
    ],
  },
  {
    id: 'castle',
    title: 'Castle early',
    blurb: 'King safe, rook active.',
    emoji: '🏯',
    steps: [
      {
        fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
        prompt: 'Castle kingside.',
        move: 'e1g1',
        note: 'The king steps two squares and the rook jumps over. Move your king first in real games.',
      },
      {
        fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
        prompt: 'Castle queenside.',
        move: 'e1c1',
        note: 'Queenside castling puts the rook on d1, ready for the d-file.',
      },
    ],
  },
  {
    id: 'en-passant',
    title: 'En passant',
    blurb: 'The move nobody expects.',
    emoji: '👻',
    steps: [
      {
        fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
        prompt: 'Capture the pawn that just ran past you.',
        move: 'e5d6',
        note: 'En passant is only legal on the very next move after the pawn jumps two squares.',
      },
    ],
  },
  {
    id: 'promotion',
    title: 'Promote to win',
    blurb: 'A pawn becomes a queen.',
    emoji: '👑',
    steps: [
      {
        fen: '8/4P3/8/8/8/8/8/4K2k w - - 0 1',
        prompt: 'Push the pawn to the last rank and promote to a queen.',
        move: 'e7e8q',
        note: 'Every pawn is a queen that has not arrived yet.',
      },
      {
        fen: '8/1P6/8/8/8/8/8/4K2k w - - 0 1',
        prompt: 'Promote to a knight instead.',
        move: 'b7b8n',
        note: 'Underpromotion is rare, but a knight can do things a queen cannot.',
      },
    ],
  },
  {
    id: 'mate',
    title: 'Checkmate patterns',
    blurb: 'Finish the job.',
    emoji: '♛',
    steps: [
      {
        fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
        prompt: 'Deliver the back-rank mate.',
        move: 'e1e8',
        note: 'The king is walled in by its own pawns. That is the back-rank mate.',
      },
      {
        fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
        prompt: 'Mate again, this time with the queen.',
        move: 'd1d8',
        note: 'Same idea, bigger piece. Notice how the escape squares are all covered.',
      },
    ],
  },
]

export function Lessons({
  completed,
  onComplete,
}: {
  completed: string[]
  onComplete: (id: string) => void
}) {
  const [index, setIndex] = useState(0)
  const [stepIndex, setStepIndex] = useState(0)
  const [fen, setFen] = useState(LESSONS[0].steps[0].fen)
  const [feedback, setFeedback] = useState('')
  const [solved, setSolved] = useState(false)
  const lesson = LESSONS[index]
  const step = lesson.steps[stepIndex]
  const view = useMemo(() => new Chess(fen), [fen])
  const finished = completed.includes(lesson.id)

  const open = (next: number, step = 0) => {
    setIndex(next)
    setStepIndex(step)
    setFen(LESSONS[next].steps[step].fen)
    setFeedback('')
    setSolved(false)
  }

  const move = (from: string, to: string, promotion?: string) => {
    if (solved) return
    if (`${from}${to}${promotion ?? ''}` !== step.move) {
      setFeedback('Not quite. Read the task again and try another move.')
      return
    }
    const chess = new Chess(fen)
    const played = chess.move({ from, to, promotion } as never)
    if (!played) return
    setFen(chess.fen())
    setSolved(true)
    setFeedback(`${played.san} — ${step.note}`)
  }

  const next = () => {
    if (stepIndex + 1 < lesson.steps.length) {
      open(index, stepIndex + 1)
      return
    }
    onComplete(lesson.id)
    open((index + 1) % LESSONS.length)
  }

  return (
    <section className="lesson-layout" aria-label="Lessons">
      <div className="board-column">
        <div className="puzzle-player">
          <span className="puzzle-avatar">{lesson.emoji}</span>
          <div>
            <strong>{lesson.title}</strong>
            <span>
              Step {stepIndex + 1} of {lesson.steps.length} · {lesson.blurb}
            </span>
          </div>
          {finished && <span className="lesson-done">Completed</span>}
        </div>
        <Board
          fen={fen}
          pgn=""
          orientation="w"
          turn={view.turn()}
          enabled={!solved}
          onMove={move}
        />
        <div className="board-footer">
          <span className={solved ? 'turn-status' : ''}>
            {solved && <i />}
            {solved ? 'Correct' : 'Your move'}
          </span>
          <span className="puzzle-board-note">White to move</span>
        </div>
      </div>

      <aside className="puzzle-panel lesson-panel">
        <div className="puzzle-kicker">
          Lesson {index + 1} of {LESSONS.length}
        </div>
        <h2 className="puzzle-title">{lesson.title}</h2>
        <p className="puzzle-prompt">{step.prompt}</p>
        <div className={`puzzle-feedback ${solved ? 'solved' : feedback ? 'wrong' : ''}`}>
          {feedback || 'Take your time. Every lesson is one small idea.'}
        </div>

        <div className="lesson-actions">
          {solved ? (
            <button className="primary" onClick={next}>
              <Check size={16} />
              {stepIndex + 1 < lesson.steps.length ? 'Next step' : 'Next lesson'}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button className="secondary" onClick={() => open(index, stepIndex)}>
              <RotateCcw size={16} />
              Reset this step
            </button>
          )}
          <div className="lesson-nav">
            <button
              className="icon-button"
              aria-label="Previous lesson"
              onClick={() => open((index - 1 + LESSONS.length) % LESSONS.length)}
            >
              <ArrowLeft size={17} />
            </button>
            <button
              className="icon-button"
              aria-label="Next lesson"
              onClick={() => open((index + 1) % LESSONS.length)}
            >
              <ArrowRight size={17} />
            </button>
          </div>
        </div>

        <div className="lesson-list">
          {LESSONS.map((entry, position) => (
            <button
              key={entry.id}
              className={`lesson-item ${position === index ? 'chosen' : ''}`}
              onClick={() => open(position)}
            >
              <span className="lesson-emoji">{entry.emoji}</span>
              <span>
                <strong>{entry.title}</strong>
                <small>{entry.blurb}</small>
              </span>
              {completed.includes(entry.id) && <Check size={15} className="lesson-check" />}
            </button>
          ))}
        </div>
      </aside>
    </section>
  )
}
