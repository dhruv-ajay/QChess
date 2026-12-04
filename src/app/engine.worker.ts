import { Chess } from 'chess.js'
import { analyse, pickMove, rankMoves } from './engine'
import { botById } from './bots'
import { isBookMove } from './openings'

type Request =
  | { id: number; type: 'move'; fen: string; botId: string }
  | { id: number; type: 'analyse'; fen: string; depth?: number }
  | { id: number; type: 'review'; pgn: string; depth?: number }

type Grade =
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'book'

type ReviewedMove = {
  ply: number
  san: string
  color: 'w' | 'b'
  best: string | null
  loss: number
  grade: Grade
}

function configFor(botId: string) {
  const bot = botById(botId)
  return {
    depth: bot.depth,
    timeMs: bot.timeMs,
    noise: bot.noise,
    blunder: bot.blunder,
    style: bot.style,
  }
}

function grade(loss: number, inBook: boolean, isBest: boolean): Grade {
  if (isBest) return 'best'
  if (inBook) return 'book'
  if (loss < 50) return 'excellent'
  if (loss < 100) return 'good'
  if (loss < 180) return 'inaccuracy'
  if (loss < 320) return 'mistake'
  return 'blunder'
}

// Mirrors the familiar per-move accuracy curve.
function moveAccuracy(loss: number) {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669))
}

function reviewGame(pgn: string, depth: number, id: number) {
  const game = new Chess()
  if (pgn) game.loadPgn(pgn)
  const history = game.history({ verbose: true })
  const replay = new Chess()
  const reviewed: ReviewedMove[] = []
  const seen: string[] = []
  const accuracy = { w: [] as number[], b: [] as number[] }
  const counts: Record<string, Record<Grade, number>> = {
    w: { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, book: 0 },
    b: { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, book: 0 },
  }

  for (let index = 0; index < history.length; index++) {
    const move = history[index]
    const fen = replay.fen()
    const ranked = rankMoves(fen, { depth, timeMs: 900 })
    const best = ranked[0]
    const played = ranked.find(
      (entry) =>
        entry.move.from === move.from &&
        entry.move.to === move.to &&
        entry.move.promotion === move.promotion,
    )
    const loss = Math.max(0, (best?.score ?? 0) - (played?.score ?? 0))
    seen.push(move.san)
    const inBook = isBookMove(seen)
    const isBest = !!best && !!played && best.move.san === played.move.san
    const resultGrade = grade(loss, inBook, isBest)
    counts[move.color][resultGrade] += 1
    accuracy[move.color].push(moveAccuracy(loss))
    reviewed.push({
      ply: index,
      san: move.san,
      color: move.color,
      best: best?.move.san ?? null,
      loss: Math.round(loss),
      grade: resultGrade,
    })
    replay.move({ from: move.from, to: move.to, promotion: move.promotion })
    if (index % 4 === 0 || index === history.length - 1)
      self.postMessage({ id, type: 'progress', done: index + 1, total: history.length })
  }

  const average = (list: number[]) =>
    list.length ? Math.round(list.reduce((sum, value) => sum + value, 0) / list.length) : 0

  return {
    moves: reviewed,
    accuracy: { w: average(accuracy.w), b: average(accuracy.b) },
    counts,
  }
}


self.onmessage = (event: MessageEvent<Request>) => {
  const request = event.data
  try {
    if (request.type === 'move') {
      const result = pickMove(request.fen, configFor(request.botId))
      self.postMessage({ id: request.id, type: 'move', ...result })
    } else if (request.type === 'analyse') {
      const result = analyse(request.fen, { depth: request.depth ?? 3 })
      self.postMessage({ id: request.id, type: 'analyse', ...result })
    } else {
      const result = reviewGame(request.pgn, request.depth ?? 2, request.id)
      self.postMessage({ id: request.id, type: 'review', ...result })
    }
  } catch (error) {
    self.postMessage({
      id: request.id,
      type: 'error',
      message: error instanceof Error ? error.message : 'Analysis failed.',
    })
  }
}
