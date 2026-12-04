import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Color } from 'chess.js'
import {
  ArrowDownUp,
  ChevronLeft,
  Clipboard,
  Cpu,
  RotateCcw,
  Swords,
} from 'lucide-react'
import { Board } from './Board'
import { EngineClient, type AnalysedPosition } from './engineClient'

function evalLabel(score: number, mate: number | null) {
  if (mate !== null) return `${mate > 0 ? 'M' : '-M'}${Math.abs(mate)}`
  return `${score >= 0 ? '+' : ''}${(score / 100).toFixed(1)}`
}

function whiteShare(score: number, mate: number | null) {
  if (mate !== null) return mate > 0 ? 1 : 0
  return Math.min(0.97, Math.max(0.03, 1 / (1 + 10 ** (-score / 400))))
}

function clone(game: Chess) {
  const next = new Chess()
  if (game.pgn()) next.loadPgn(game.pgn())
  return next
}

export function Analysis() {
  const engine = useMemo(() => new EngineClient(), [])
  const [game, setGame] = useState(() => new Chess())
  const [orientation, setOrientation] = useState<Color>('w')
  const [depth, setDepth] = useState(3)
  const [analysis, setAnalysis] = useState<AnalysedPosition | null>(null)
  const [thinking, setThinking] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [pgnText, setPgnText] = useState('')
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState('')
  const fen = game.fen()
  const fresh = useRef(true)

  useEffect(() => () => engine.close(), [engine])

  useEffect(() => {
    let live = true
    setThinking(true)
    const timer = setTimeout(() => {
      engine
        .analyse(fen, depth)
        .then((result) => {
          if (!live) return
          setAnalysis(result)
          setThinking(false)
        })
        .catch(() => {
          if (live) setThinking(false)
        })
    }, fresh.current ? 0 : 240)
    fresh.current = false
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [engine, fen, depth])

  const play = (from: string, to: string, promotion?: string) => {
    const next = clone(game)
    try {
      const move = next.move({ from, to, promotion } as never)
      if (!move) return
    } catch {
      return
    }
    setGame(next)
    setMessage('')
  }

  const undo = () => {
    const next = clone(game)
    next.undo()
    setGame(next)
  }

  const reset = () => {
    setGame(new Chess())
    setMessage('')
  }

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(''), 1800)
    } catch {
      setMessage('Clipboard access was blocked by the browser.')
    }
  }

  const loadPgn = () => {
    const next = new Chess()
    try {
      next.loadPgn(pgnText)
      if (!next.history().length) throw new Error('empty')
      setGame(next)
      setImportOpen(false)
      setPgnText('')
      setMessage('')
    } catch {
      setMessage('That PGN could not be read. Check the moves and try again.')
    }
  }

  const share = whiteShare(analysis?.score ?? 0, analysis?.mate ?? null)
  const history = game.history()
  const turn = game.turn() as Color

  return (
    <section className="analysis-layout" aria-label="Analysis board">
      <div className="board-column">
        <div className="puzzle-player">
          <span className="puzzle-avatar engine-avatar">
            <Cpu size={22} />
          </span>
          <div>
            <strong>Analysis board</strong>
            <span>
              {thinking ? 'Thinking…' : analysis ? `Depth ${analysis.depth} · ${analysis.nodes.toLocaleString()} nodes` : 'Play both sides freely'}
            </span>
          </div>
          <span className={`analysis-score ${(analysis?.score ?? 0) >= 0 ? 'white' : 'black'}`}>
            {analysis ? evalLabel(analysis.score, analysis.mate) : '0.0'}
          </span>
        </div>
        <div className="analysis-board-wrap">
          <div className="eval-bar" aria-label="Evaluation">
            <i style={{ height: `${share * 100}%` }} />
          </div>
          <Board
            fen={fen}
            pgn={game.pgn()}
            orientation={orientation}
            turn={turn}
            enabled
            onMove={play}
          />
        </div>
        <div className="board-footer">
          <span>{history.length ? `${history.length} moves played` : 'Set up any position'}</span>
          <div>
            <button
              className="icon-button"
              title="Undo move"
              aria-label="Undo move"
              onClick={undo}
              disabled={!history.length}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              className="icon-button"
              title="Flip board"
              aria-label="Flip board"
              onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}
            >
              <ArrowDownUp size={17} />
            </button>
            <button className="icon-button" title="Reset board" aria-label="Reset board" onClick={reset}>
              <RotateCcw size={17} />
            </button>
          </div>
        </div>
      </div>

      <aside className="game-panel analysis-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Engine room</span>
            <h2>Analysis</h2>
          </div>
          <span className="panel-emblem">
            <Swords size={19} />
          </span>
        </div>

        <div className="engine-card">
          <span className="engine-label">{thinking ? 'Searching' : 'Best move'}</span>
          <strong className="engine-move">{analysis?.move ?? '—'}</strong>
          <span className="engine-eval">{analysis ? evalLabel(analysis.score, analysis.mate) : '—'}</span>
        </div>
        {analysis?.line.length ? (
          <p className="engine-line">Line: {analysis.line.join(' ')}</p>
        ) : null}

        <div className="depth-row" role="group" aria-label="Engine depth">
          {[1, 2, 3, 4].map((value) => (
            <button
              key={value}
              className={depth === value ? 'chosen' : ''}
              onClick={() => setDepth(value)}
            >
              {['Fast', 'Quick', 'Balanced', 'Deep'][value - 1]}
            </button>
          ))}
        </div>

        <div className="analysis-moves">
          <span className="moves-heading">Moves</span>
          {history.length ? (
            <div className="move-list tall">
              {Array.from({ length: Math.ceil(history.length / 2) }, (_, row) => (
                <div className="move-row" key={row}>
                  <span>{row + 1}.</span>
                  <button onClick={() => playAgain(row * 2)}>{history[row * 2]}</button>
                  <button onClick={() => playAgain(row * 2 + 1)}>
                    {history[row * 2 + 1] ?? ''}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="analysis-hint">
              Drag any piece to explore an opening, a position from a book, or your own game.
            </p>
          )}
        </div>

        <div className="analysis-actions">
          <button className="secondary" onClick={() => copy(fen, 'fen')}>
            <Clipboard size={15} />
            {copied === 'fen' ? 'FEN copied' : 'Copy FEN'}
          </button>
          <button className="secondary" onClick={() => copy(game.pgn(), 'pgn')}>
            <Clipboard size={15} />
            {copied === 'pgn' ? 'PGN copied' : 'Copy PGN'}
          </button>
          <button className="text-button" onClick={() => setImportOpen(!importOpen)}>
            Load a PGN
          </button>
        </div>
        {importOpen && (
          <div className="pgn-import">
            <textarea
              value={pgnText}
              onChange={(event) => setPgnText(event.target.value)}
              placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 …"
              aria-label="PGN to load"
            />
            <button className="primary" onClick={loadPgn} disabled={!pgnText.trim()}>
              Load PGN
            </button>
          </div>
        )}
        {message && <p className="analysis-message">{message}</p>}
      </aside>
    </section>
  )

  function playAgain(ply: number) {
    const replay = new Chess()
    for (const move of history.slice(0, ply + 1)) replay.move(move)
    setGame(replay)
  }
}
