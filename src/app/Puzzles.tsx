import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Color, type Square } from 'chess.js'
import {
  ArrowRight,
  Check,
  Flame,
  Lightbulb,
  RotateCcw,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react'
import { Board } from './Board'
import { Piece } from './Piece'

type Category = 'mate' | 'fork' | 'tactic'

type Puzzle = {
  id: string
  title: string
  theme: string
  category: Category
  rating: number
  fen: string
  side: Color
  line: string[]
  hint: string
}

// Every line is a list of UCI moves: the solver's move, the opponent's reply,
// and so on. Most are mate in one; the forks teach a two-move idea.
const PUZZLES: Puzzle[] = [
  {
    id: 'back-rank',
    title: 'Back-rank finish',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 650,
    side: 'w',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    line: ['e1e8'],
    hint: 'The black king is trapped behind its own pawns. Use the open file.',
  },
  {
    id: 'rook-eighth',
    title: 'Eighth-rank rook',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 640,
    side: 'w',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    line: ['d1d8'],
    hint: 'Every escape square is covered by Black’s own pawns.',
  },
  {
    id: 'c-file',
    title: 'Down the c-file',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 620,
    side: 'w',
    fen: '6k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1',
    line: ['c1c8'],
    hint: 'A rook on the eighth rank cuts the king off completely.',
  },
  {
    id: 'smothered',
    title: 'Smothered mate',
    theme: 'Knight mate',
    category: 'mate',
    rating: 800,
    side: 'w',
    fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
    line: ['g5f7'],
    hint: 'A knight can check a king without being attacked back.',
  },
  {
    id: 'scholars',
    title: 'The scholar',
    theme: 'Queen and bishop',
    category: 'mate',
    rating: 700,
    side: 'w',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    line: ['f3f7'],
    hint: 'The bishop on c4 is pointing straight at f7.',
  },
  {
    id: 'queen-e',
    title: 'Queen takes the rank',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 750,
    side: 'w',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1',
    line: ['e1e8'],
    hint: 'The queen can do what the rook did — and cover more escapes.',
  },
  {
    id: 'queen-d',
    title: 'Long-distance queen',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 800,
    side: 'w',
    fen: '7k/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
    line: ['d1d8'],
    hint: 'Find the rank the king cannot leave.',
  },
  {
    id: 'corner-queen',
    title: 'Corner lock',
    theme: 'Queen mate',
    category: 'mate',
    rating: 850,
    side: 'w',
    fen: '7k/6pp/8/8/8/8/5Q2/6K1 w - - 0 1',
    line: ['f2f8'],
    hint: 'The king is in the corner. Cut it off along the back rank.',
  },
  {
    id: 'queen-sac',
    title: 'Supported queen',
    theme: 'Queen sacrifice',
    category: 'mate',
    rating: 950,
    side: 'w',
    fen: '6k1/6pp/8/8/8/8/5Q2/5RK1 w - - 0 1',
    line: ['f2f8'],
    hint: 'The rook on f1 is defending the whole file.',
  },
  {
    id: 'ladder',
    title: 'Ladder mate',
    theme: 'Two rooks',
    category: 'mate',
    rating: 900,
    side: 'w',
    fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    line: ['b1b8'],
    hint: 'One rook guards the seventh rank. The other delivers the blow.',
  },
  {
    id: 'king-cover',
    title: 'King and queen',
    theme: 'Supported mate',
    category: 'mate',
    rating: 1000,
    side: 'w',
    fen: '7k/8/6K1/8/8/8/1Q6/8 w - - 0 1',
    line: ['b2g7'],
    hint: 'The king protects the queen on the mating square.',
  },
  {
    id: 'rook-corner',
    title: 'Corner rook',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 700,
    side: 'w',
    fen: '7k/6pp/8/8/8/8/6PP/5RK1 w - - 0 1',
    line: ['f1f8'],
    hint: 'The eighth rank is empty. That is all a rook needs.',
  },
  {
    id: 'black-back-rank',
    title: 'Black to finish',
    theme: 'Back-rank mate',
    category: 'mate',
    rating: 780,
    side: 'b',
    fen: '4r1k1/5ppp/8/8/8/8/5PPP/4R1K1 b - - 0 1',
    line: ['e8e1'],
    hint: 'White’s king is boxed in by its own pawns too.',
  },
  {
    id: 'black-queen',
    title: 'Black queen finish',
    theme: 'Queen mate',
    category: 'mate',
    rating: 820,
    side: 'b',
    fen: '6k1/5ppp/8/8/8/8/4qPPP/6K1 b - - 0 1',
    line: ['e2e1'],
    hint: 'Check along the first rank. Every exit is blocked.',
  },
  {
    id: 'knight-fork',
    title: 'Knight fork',
    theme: 'Fork',
    category: 'fork',
    rating: 950,
    side: 'w',
    fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
    line: ['b5c7', 'e8d7', 'c7a8'],
    hint: 'Find the square where the knight attacks the king and the rook.',
  },
  {
    id: 'knight-fork-queen',
    title: 'Fork the queen',
    theme: 'Fork',
    category: 'fork',
    rating: 1000,
    side: 'w',
    fen: '2q3k1/8/8/5N2/8/8/8/6K1 w - - 0 1',
    line: ['f5e7', 'g8f8', 'e7c8'],
    hint: 'The same square checks the king and attacks the queen on c8.',
  },
  {
    id: 'free-queen',
    title: 'Free queen',
    theme: 'Winning material',
    category: 'tactic',
    rating: 600,
    side: 'w',
    fen: '4k3/8/8/8/8/8/4q3/4R1K1 w - - 0 1',
    line: ['e1e2'],
    hint: 'Count the defenders before you count the material.',
  },
  {
    id: 'hanging-queen',
    title: 'Hanging queen',
    theme: 'Winning material',
    category: 'tactic',
    rating: 550,
    side: 'w',
    fen: '3q3k/8/8/8/8/8/8/3R2K1 w - - 0 1',
    line: ['d1d8'],
    hint: 'The queen is on an open file with nothing defending it.',
  },
]

const STORAGE_KEY = 'qchess-solved-puzzles'
export const PUZZLE_COUNT = PUZZLES.length
const CATEGORIES: { id: 'all' | Category; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mate', label: 'Mate' },
  { id: 'fork', label: 'Forks' },
  { id: 'tactic', label: 'Tactics' },
]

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

function applyUci(chess: Chess, uci: string) {
  try {
    return chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci[4],
    })
  } catch {
    return null
  }
}

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function Puzzles({
  solved: sharedSolved,
  bestRush,
  streak,
  onSolved,
  onRush,
}: {
  solved?: string[]
  bestRush?: number
  streak?: number
  onSolved?: (id: string, rating: number, solved: boolean) => void
  onRush?: (score: number) => void
}) {
  const [mode, setMode] = useState<'practice' | 'rush' | 'daily'>('practice')
  const [filter, setFilter] = useState<'all' | Category>('all')
  const [index, setIndex] = useState(0)
  const [fen, setFen] = useState(PUZZLES[0].fen)
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<'solving' | 'waiting' | 'wrong' | 'solved'>(
    'solving',
  )
  const [feedback, setFeedback] = useState('')
  const [hint, setHint] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [solved, setSolved] = useState<string[]>(sharedSolved ?? readSolved)
  const [rushPuzzle, setRushPuzzle] = useState<Puzzle | null>(null)
  const [rush, setRush] = useState<{
    score: number
    strikes: number
    end: number
    done: boolean
  } | null>(null)
  const [now, setNow] = useState(Date.now())
  const timers = useRef<number[]>([])

  const list = useMemo(
    () => PUZZLES.filter((puzzle) => filter === 'all' || puzzle.category === filter),
    [filter],
  )
  const daily = PUZZLES[Math.floor(Date.now() / 86_400_000) % PUZZLES.length]
  const puzzle =
    mode === 'daily'
      ? daily
      : mode === 'rush'
        ? (rushPuzzle ?? PUZZLES[0])
        : (list[Math.min(index, list.length - 1)] ?? PUZZLES[0])

  useEffect(() => {
    setFen(puzzle.fen)
    setStep(0)
    setStatus('solving')
    setFeedback('')
    setHint(false)
    setRevealed(false)
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [puzzle.id, puzzle.fen])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(solved))
    } catch {
      /* Progress is optional. */
    }
  }, [solved])

  useEffect(() => {
    if (mode !== 'rush' || !rush || rush.done) return
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [mode, rush])

  useEffect(() => {
    if (mode === 'rush' && rush && !rush.done && now >= rush.end)
      finishRush(rush.score)
  }, [now, mode, rush])

  const remember = (target: Puzzle) => {
    setSolved((current) =>
      current.includes(target.id) ? current : [...current, target.id],
    )
  }

  const succeed = (text: string) => {
    setStatus('solved')
    setFeedback(`${text} — solved.`)
    remember(puzzle)
    onSolved?.(puzzle.id, puzzle.rating, true)
    if (mode === 'rush' && rush) {
      setRush({ ...rush, score: rush.score + 1 })
      const timer = window.setTimeout(nextRush, 700)
      timers.current.push(timer)
    }
  }

  const fail = () => {
    setStatus('wrong')
    onSolved?.(puzzle.id, puzzle.rating, false)
    if (mode === 'rush' && rush) {
      const strikes = rush.strikes + 1
      if (strikes >= 3) {
        setFeedback('Three strikes. Rush over.')
        finishRush(rush.score)
      } else {
        setRush({ ...rush, strikes })
        setFeedback(
          `That is not it. ${3 - strikes} ${3 - strikes === 1 ? 'strike' : 'strikes'} left.`,
        )
        const timer = window.setTimeout(nextRush, 900)
        timers.current.push(timer)
      }
    } else {
      setFeedback('That move does not solve it. Try another idea.')
    }
  }

  const move = (from: Square, to: Square, promotion?: string) => {
    if (status !== 'solving') return
    const uci = `${from}${to}${promotion ?? ''}`
    if (uci !== puzzle.line[step]) {
      fail()
      return
    }
    const chess = new Chess(fen)
    const played = applyUci(chess, uci)
    if (!played) return
    setFen(chess.fen())
    const nextStep = step + 1
    if (nextStep >= puzzle.line.length) {
      succeed(played.san)
      return
    }
    setStatus('waiting')
    setStep(nextStep)
    setFeedback(`${played.san}…`)
    const reply = puzzle.line[nextStep]
    const timer = window.setTimeout(() => {
      const after = new Chess(chess.fen())
      const answered = applyUci(after, reply)
      setFen(after.fen())
      if (nextStep + 1 >= puzzle.line.length) {
        succeed(`${played.san} ${answered?.san ?? ''}`)
      } else {
        setStep(nextStep + 1)
        setStatus('solving')
        setFeedback('')
      }
    }, 520)
    timers.current.push(timer)
  }

  const reveal = () => {
    const chess = new Chess(fen)
    const played: string[] = []
    for (let i = step; i < puzzle.line.length; i++) {
      const move = applyUci(chess, puzzle.line[i])
      if (move) played.push(move.san)
    }
    setFen(chess.fen())
    setStatus('solved')
    setRevealed(true)
    setFeedback(`Solution: ${played.join(' ')}`)
  }

  const retry = () => {
    setFen(puzzle.fen)
    setStep(0)
    setStatus('solving')
    setFeedback('')
  }

  const nextPuzzle = (direction: number) => {
    if (mode === 'daily') {
      setMode('practice')
      return
    }
    setIndex((current) => {
      const size = list.length
      return (current + direction + size) % size
    })
    setStatus('solving')
  }

  function nextRush() {
    const pool = PUZZLES.filter((entry) => entry.id !== puzzle.id)
    setRushPuzzle(pool[Math.floor(Math.random() * pool.length)])
  }

  function startRush() {
    setRush({ score: 0, strikes: 0, end: Date.now() + 180_000, done: false })
    setNow(Date.now())
    setRushPuzzle(PUZZLES[Math.floor(Math.random() * PUZZLES.length)])
  }

  function finishRush(score: number) {
    setRush((current) => (current ? { ...current, done: true } : current))
    onRush?.(score)
  }

  const switchMode = (next: 'practice' | 'rush' | 'daily') => {
    if (rush && !rush.done) finishRush(rush.score)
    setMode(next)
    if (next === 'practice') setIndex(0)
  }

  const chess = useMemo(() => new Chess(fen), [fen])
  const orientation = puzzle.side
  const solvedCount = list.filter((entry) => solved.includes(entry.id)).length
  const rushLeft = rush ? Math.max(0, rush.end - now) : 180_000
  const rushActive = mode === 'rush' && rush !== null && !rush.done
  const canMove =
    status === 'solving' && (mode !== 'rush' || (rush !== null && !rush.done))

  return (
    <section className="puzzle-layout" aria-label="Chess puzzles">
      <div className="board-column puzzle-stage">
        <div className="puzzle-player">
          <span className="puzzle-avatar">
            <Piece type="k" color={puzzle.side} />
          </span>
          <div>
            <strong>
              {mode === 'rush'
                ? `Puzzle Rush · ${rush?.score ?? 0} solved`
                : mode === 'daily'
                  ? 'Daily puzzle'
                  : 'Puzzle practice'}
            </strong>
            <span>
              {status === 'solved'
                ? 'Solved'
                : puzzle.side === 'w'
                  ? 'White to move'
                  : 'Black to move'}
            </span>
          </div>
          <span className="puzzle-rating">{puzzle.rating}</span>
        </div>
        <Board
          fen={fen}
          pgn=""
          orientation={orientation}
          turn={chess.turn() as Color}
          enabled={canMove}
          onMove={move}
        />
        <div className="board-footer">
          <span className={status === 'solved' ? 'turn-status' : ''}>
            {status === 'solved' && <i />}
            {status === 'solved'
              ? 'Solved'
              : status === 'wrong'
                ? 'Try another move'
                : status === 'waiting'
                  ? 'Opponent replies…'
                  : puzzle.side === 'w'
                    ? 'White to move'
                    : 'Black to move'}
          </span>
          {mode === 'rush' ? (
            <span className={`rush-clock ${rushLeft < 30_000 ? 'low' : ''}`}>
              <Timer size={14} />
              {clock(rushLeft)}
            </span>
          ) : (
            <span className="puzzle-board-note">
              {puzzle.category === 'mate'
                ? 'Find the mate'
                : puzzle.category === 'fork'
                  ? 'Win material'
                  : 'Tactics'}
            </span>
          )}
        </div>
      </div>

      <aside className="puzzle-panel">
        <div className="puzzle-modes" role="tablist" aria-label="Puzzle mode">
          {(['practice', 'rush', 'daily'] as const).map((entry) => (
            <button
              key={entry}
              role="tab"
              aria-selected={mode === entry}
              className={mode === entry ? 'chosen' : ''}
              onClick={() => switchMode(entry)}
            >
              {entry === 'practice' ? 'Practice' : entry === 'rush' ? 'Rush' : 'Daily'}
            </button>
          ))}
        </div>

        {mode === 'practice' && (
          <>
            <div className="puzzle-filters">
              {CATEGORIES.map((entry) => (
                <button
                  key={entry.id}
                  className={filter === entry.id ? 'chosen' : ''}
                  onClick={() => {
                    setFilter(entry.id)
                    setIndex(0)
                  }}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <div className="puzzle-kicker">
              Puzzle {Math.min(index + 1, list.length)} of {list.length}
            </div>
            <h2 className="puzzle-title">{puzzle.title}</h2>
            <p className="puzzle-prompt">
              {status === 'solved' && !revealed
                ? 'Clean finish. Take the next one.'
                : revealed
                  ? 'Solution shown. Try the next puzzle.'
                  : `${puzzle.side === 'w' ? 'White' : 'Black'} to move. ${puzzle.theme}.`}
            </p>
            <div
              className={`puzzle-feedback ${status} ${hint ? 'hinted' : ''}`}
              role="status"
            >
              {feedback ||
                (hint
                  ? puzzle.hint
                  : 'Look for forcing moves first: checks, captures and threats.')}
            </div>
            <div className="puzzle-stats">
              <div>
                <strong>{solvedCount}</strong>
                <span>Solved</span>
              </div>
              <div>
                <strong>{puzzle.rating}</strong>
                <span>Rating</span>
              </div>
              <div>
                <strong>{streak ?? 0}</strong>
                <span>Streak</span>
              </div>
            </div>
            <div className="puzzle-progress" aria-hidden="true">
              <i style={{ width: `${(solvedCount / Math.max(1, list.length)) * 100}%` }} />
            </div>
            <div className="puzzle-actions">
              {status === 'solving' || status === 'waiting' ? (
                <>
                  <button className="secondary" onClick={() => setHint(true)} disabled={hint}>
                    <Lightbulb size={16} />
                    {hint ? 'Hint shown' : 'Hint'}
                  </button>
                  <button className="text-button" onClick={reveal}>
                    Show solution
                  </button>
                </>
              ) : status === 'wrong' ? (
                <>
                  <button className="primary" onClick={retry}>
                    <RotateCcw size={16} />
                    Try again
                  </button>
                  <button className="text-button" onClick={reveal}>
                    Show solution
                  </button>
                </>
              ) : (
                <button className="primary" onClick={() => nextPuzzle(1)}>
                  <Check size={17} />
                  Next puzzle
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
            <div className="puzzle-nav">
              <button className="text-button" onClick={() => nextPuzzle(-1)}>
                Previous
              </button>
              <button className="text-button" onClick={() => nextPuzzle(1)}>
                Skip
              </button>
            </div>
          </>
        )}

        {mode === 'rush' && (
          <>
            <div className="puzzle-kicker">Three minutes. Three strikes.</div>
            <h2 className="puzzle-title">Puzzle Rush</h2>
            <p className="puzzle-prompt">
              Solve as many puzzles as you can. A wrong move costs a strike and moves you to the
              next puzzle.
            </p>
            <div className="rush-scoreboard">
              <div>
                <strong>{rush?.score ?? 0}</strong>
                <span>Score</span>
              </div>
              <div>
                <strong className={rushLeft < 30_000 ? 'low' : ''}>{clock(rushLeft)}</strong>
                <span>Time left</span>
              </div>
              <div>
                <strong>{rush?.strikes ?? 0}/3</strong>
                <span>Strikes</span>
              </div>
            </div>
            <div className="rush-best">
              <Trophy size={15} /> Best score: {Math.max(bestRush ?? 0, rush?.score ?? 0)}
            </div>
            {rush?.done ? (
              <>
                <div className="rush-result">
                  <Flame size={26} />
                  <strong>{rush.score}</strong>
                  <span>puzzles solved</span>
                </div>
                <button className="primary" onClick={startRush}>
                  <Zap size={16} />
                  Play again
                </button>
              </>
            ) : rushActive ? (
              <button className="secondary" onClick={() => finishRush(rush.score)}>
                End rush
              </button>
            ) : (
              <button className="primary" onClick={startRush}>
                <Zap size={16} />
                Start rush
              </button>
            )}
            <div className="puzzle-feedback" role="status">
              {rushActive
                ? feedback || 'Find the best move.'
                : rush?.done
                  ? 'Rush complete.'
                  : 'Ready when you are.'}
            </div>
          </>
        )}

        {mode === 'daily' && (
          <>
            <div className="puzzle-kicker">
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </div>
            <h2 className="puzzle-title">{puzzle.title}</h2>
            <p className="puzzle-prompt">
              One puzzle a day, the same for every QChess player. {puzzle.theme}.
            </p>
            <div className={`puzzle-feedback ${status} ${hint ? 'hinted' : ''}`}>
              {feedback || (hint ? puzzle.hint : 'Take your time. It will still be here tomorrow.')}
            </div>
            <div className="puzzle-actions">
              {status === 'solved' ? (
                <button className="primary" onClick={() => switchMode('practice')}>
                  <Check size={16} />
                  Try more puzzles
                  <ArrowRight size={16} />
                </button>
              ) : (
                <>
                  <button className="secondary" onClick={() => setHint(true)} disabled={hint}>
                    <Lightbulb size={16} />
                    Hint
                  </button>
                  <button className="text-button" onClick={reveal}>
                    Show solution
                  </button>
                </>
              )}
            </div>
            <div className="puzzle-stats">
              <div>
                <strong>{daily.rating}</strong>
                <span>Rating</span>
              </div>
              <div>
                <strong>{daily.side === 'w' ? 'White' : 'Black'}</strong>
                <span>To move</span>
              </div>
              <div>
                <strong>{solved.includes(daily.id) ? 'Done' : 'Open'}</strong>
                <span>Today</span>
              </div>
            </div>
          </>
        )}
      </aside>
    </section>
  )
}
