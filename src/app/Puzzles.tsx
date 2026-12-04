import { useEffect, useMemo, useState } from 'react'
import { Chess, type Color, type Square } from 'chess.js'
import { ArrowRight, Check, Lightbulb, RotateCcw } from 'lucide-react'
import { Board } from './Board'
import { Piece } from './Piece'

type Puzzle = {
  id: string
  title: string
  theme: string
  rating: number
  fen: string
  solution: string
  hint: string
}

const PUZZLES: Puzzle[] = [
  {
    id: 'back-rank',
    title: 'Back-rank finish',
    theme: 'Back-rank mate',
    rating: 650,
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: 'e1e8',
    hint: 'The black king is trapped behind its own pawns. Use the open file.',
  },
  {
    id: 'smothered',
    title: 'Smothered mate',
    theme: 'Knight mate',
    rating: 800,
    fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
    solution: 'g5f7',
    hint: 'A knight can check a king without being attacked back.',
  },
  {
    id: 'scholars',
    title: 'The scholar',
    theme: 'Queen and bishop',
    rating: 700,
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: 'f3f7',
    hint: 'The bishop on c4 is pointing straight at f7.',
  },
  {
    id: 'queen-e',
    title: 'Queen takes the rank',
    theme: 'Back-rank mate',
    rating: 750,
    fen: '6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1',
    solution: 'e1e8',
    hint: 'The queen can do what the rook did — and cover more escapes.',
  },
  {
    id: 'queen-d',
    title: 'Long-distance queen',
    theme: 'Back-rank mate',
    rating: 800,
    fen: '7k/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
    solution: 'd1d8',
    hint: 'Find the rank the king cannot leave.',
  },
  {
    id: 'ladder',
    title: 'Ladder mate',
    theme: 'Two rooks',
    rating: 900,
    fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    solution: 'b1b8',
    hint: 'One rook guards the seventh rank. The other delivers the blow.',
  },
  {
    id: 'queen-sac',
    title: 'Supported queen',
    theme: 'Queen sacrifice',
    rating: 950,
    fen: '6k1/6pp/8/8/8/8/5Q2/5RK1 w - - 0 1',
    solution: 'f2f8',
    hint: 'The rook on f1 is defending the whole file.',
  },
  {
    id: 'corner-queen',
    title: 'Corner lock',
    theme: 'Queen mate',
    rating: 850,
    fen: '7k/6pp/8/8/8/8/5Q2/6K1 w - - 0 1',
    solution: 'f2f8',
    hint: 'The king is in the corner. Cut it off along the back rank.',
  },
]

const STORAGE_KEY = 'qchess-solved-puzzles'

function readSolved() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === 'string')
      : []
  } catch {
    return []
  }
}

export function Puzzles() {
  const [index, setIndex] = useState(0)
  const [fen, setFen] = useState(PUZZLES[0].fen)
  const [status, setStatus] = useState<'solving' | 'wrong' | 'solved'>('solving')
  const [feedback, setFeedback] = useState('')
  const [hint, setHint] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [solved, setSolved] = useState<string[]>(readSolved)
  const puzzle = PUZZLES[index]
  const chess = useMemo(() => new Chess(fen), [fen])
  const turn = chess.turn() as Color
  const side = useMemo(() => new Chess(puzzle.fen).turn() as Color, [puzzle])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(solved))
    } catch {
      /* Progress is optional. */
    }
  }, [solved])

  const load = (next: number) => {
    const target = (next + PUZZLES.length) % PUZZLES.length
    setIndex(target)
    setFen(PUZZLES[target].fen)
    setStatus('solving')
    setFeedback('')
    setHint(false)
    setRevealed(false)
  }

  const move = (from: Square, to: Square, promotion?: string) => {
    if (status !== 'solving') return
    if (`${from}${to}${promotion ?? ''}` !== puzzle.solution) {
      setStatus('wrong')
      setFeedback('That move does not finish the king. Try again.')
      return
    }
    const game = new Chess(fen)
    const played = game.move({ from, to, promotion })
    if (!played) return
    setFen(game.fen())
    setStatus('solved')
    setFeedback(`${played.san} — checkmate.`)
    setSolved((current) =>
      current.includes(puzzle.id) ? current : [...current, puzzle.id],
    )
  }

  const reveal = () => {
    const game = new Chess(puzzle.fen)
    const from = puzzle.solution.slice(0, 2) as Square
    const to = puzzle.solution.slice(2, 4) as Square
    const played = game.move({ from, to, promotion: puzzle.solution[4] })
    if (!played) return
    setFen(game.fen())
    setStatus('solved')
    setRevealed(true)
    setFeedback(`Solution: ${played.san}`)
  }

  return (
    <section className="puzzle-layout" aria-label="Chess puzzles">
      <div className="board-column puzzle-stage">
        <div className="puzzle-player">
          <span className="puzzle-avatar">
            <Piece type="k" color="w" />
          </span>
          <div>
            <strong>Puzzle practice</strong>
            <span>
              {status === 'solved' ? 'Puzzle solved' : 'Find the checkmate'}
            </span>
          </div>
          <span className="puzzle-rating">{puzzle.rating}</span>
        </div>
        <Board
          fen={fen}
          pgn=""
          orientation={side}
          turn={turn}
          enabled={status === 'solving'}
          onMove={move}
        />
        <div className="board-footer">
          <span className={status === 'solved' ? 'turn-status' : ''}>
            {status === 'solved' && <i />}
            {status === 'solved'
              ? 'Mate found'
              : status === 'wrong'
                ? 'Try another move'
                : 'White to move'}
          </span>
          <span className="puzzle-board-note">Mate in one</span>
        </div>
      </div>

      <aside className="puzzle-panel">
        <div className="puzzle-kicker">
          Puzzle {index + 1} of {PUZZLES.length}
        </div>
        <h2 className="puzzle-title">{puzzle.title}</h2>
        <p className="puzzle-prompt">
          {status === 'solved' && !revealed
            ? 'Clean finish. Take the next one.'
            : revealed
              ? 'Solution shown. Try the next puzzle.'
              : 'White to move. Find the move that checkmates Black.'}
        </p>

        <div
          className={`puzzle-feedback ${status} ${hint ? 'hinted' : ''}`}
          role="status"
        >
          {feedback ||
            (hint
              ? puzzle.hint
              : 'Every puzzle in this set is mate in one. Look for forcing checks.')}
        </div>

        <div className="puzzle-stats">
          <div>
            <strong>{Math.min(solved.length, PUZZLES.length)}</strong>
            <span>Solved</span>
          </div>
          <div>
            <strong>{puzzle.rating}</strong>
            <span>Rating</span>
          </div>
          <div>
            <strong>{puzzle.theme}</strong>
            <span>Theme</span>
          </div>
        </div>
        <div className="puzzle-progress" aria-hidden="true">
          <i
            style={{
              width: `${(Math.min(solved.length, PUZZLES.length) / PUZZLES.length) * 100}%`,
            }}
          />
        </div>

        <div className="puzzle-actions">
          {status === 'solving' && (
            <>
              <button
                className="secondary"
                onClick={() => setHint(true)}
                disabled={hint}
              >
                <Lightbulb size={16} />
                {hint ? 'Hint shown' : 'Hint'}
              </button>
              <button className="text-button" onClick={reveal}>
                Show solution
              </button>
            </>
          )}
          {status === 'wrong' && (
            <>
              <button
                className="primary"
                onClick={() => {
                  setStatus('solving')
                  setFeedback('')
                }}
              >
                <RotateCcw size={16} />
                Try again
              </button>
              <button className="text-button" onClick={reveal}>
                Show solution
              </button>
            </>
          )}
          {status === 'solved' && (
            <button className="primary" onClick={() => load(index + 1)}>
              <Check size={17} />
              Next puzzle
              <ArrowRight size={16} />
            </button>
          )}
        </div>

        <button className="text-button puzzle-skip" onClick={() => load(index + 1)}>
          Skip this puzzle
        </button>
      </aside>
    </section>
  )
}
