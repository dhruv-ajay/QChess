import { Chess, type Move, type PieceSymbol } from 'chess.js'

// A small, self-contained alpha-beta engine. It runs inside a Web Worker so
// the board never blocks, and the same search powers bots, analysis and the
// post-game review.

export type EngineStyle =
  | 'balanced'
  | 'aggressive'
  | 'defensive'
  | 'positional'
  | 'tricky'

export type BotEngine = {
  depth: number
  timeMs: number
  noise: number
  blunder: number
  style: EngineStyle
}

export type Analysis = {
  move: string | null
  san: string | null
  uci: string | null
  score: number
  mate: number | null
  line: string[]
  depth: number
  nodes: number
}

const MATE = 100_000
const VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
}

// Piece-square tables, written from White's point of view with index 0 = a8.
const PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30,
  20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10,
  0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
]
const KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30,
  0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20,
  20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20,
  -40, -50, -40, -30, -30, -30, -30, -40, -50,
]
const BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0,
  5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10,
  0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20,
  -10, -10, -10, -10, -10, -10, -20,
]
const ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0,
  -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0,
  0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
]
const QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5,
  5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5,
  5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10,
  -10, -20,
]
const KING_MID = [
  -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40,
  -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40,
  -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20,
  -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
]
const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30,
  -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30,
  0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50,
]

const TABLES: Record<PieceSymbol, number[]> = {
  p: PAWN,
  n: KNIGHT,
  b: BISHOP,
  r: ROOK,
  q: QUEEN,
  k: KING_MID,
}

class Timeout extends Error {}

let nodes = 0
let deadline = Infinity

/** Static evaluation in centipawns, returned from the side to move. */
export function evaluate(chess: Chess) {
  const board = chess.board()
  let nonPawn = 0
  let whiteBishops = 0
  let blackBishops = 0
  for (let rank = 0; rank < 8; rank++) {
    const row = board[rank]
    for (let file = 0; file < 8; file++) {
      const piece = row[file]
      if (!piece) continue
      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops++
        else blackBishops++
      }
      if (piece.type !== 'p' && piece.type !== 'k') nonPawn += VALUE[piece.type]
    }
  }
  const endgame = nonPawn < 1300
  const whiteKing = endgame ? KING_END : KING_MID
  let score = 0
  for (let rank = 0; rank < 8; rank++) {
    const row = board[rank]
    for (let file = 0; file < 8; file++) {
      const piece = row[file]
      if (!piece) continue
      const white = piece.color === 'w'
      const index = white ? rank * 8 + file : (7 - rank) * 8 + file
      const table = piece.type === 'k' ? whiteKing : TABLES[piece.type]
      score += (white ? 1 : -1) * (VALUE[piece.type] + table[index])
    }
  }
  if (whiteBishops >= 2) score += 25
  if (blackBishops >= 2) score -= 25
  return chess.turn() === 'w' ? score : -score
}

function order(moves: Move[]) {
  return moves
    .map((move) => ({
      move,
      value:
        (move.captured ? 10 * VALUE[move.captured] - VALUE[move.piece] : 0) +
        (move.promotion ? VALUE[move.promotion] : 0) +
        (move.san.includes('#') ? 9000 : move.san.includes('+') ? 60 : 0),
    }))
    .sort((a, b) => b.value - a.value)
    .map((item) => item.move)
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
): number {
  if ((nodes++ & 1023) === 0 && Date.now() > deadline) throw new Timeout()
  if (chess.isCheckmate()) return -MATE + ply
  if (chess.isDraw()) return 0
  if (depth <= 0) return quiesce(chess, alpha, beta, 0)
  const moves = order(chess.moves({ verbose: true }))
  if (!moves.length) return 0
  for (const move of moves) {
    chess.move(move)
    let score: number
    try {
      score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1)
    } finally {
      chess.undo()
    }
    if (score >= beta) return beta
    if (score > alpha) alpha = score
  }
  return alpha
}

function quiesce(chess: Chess, alpha: number, beta: number, depth: number) {
  if ((nodes++ & 1023) === 0 && Date.now() > deadline) throw new Timeout()
  if (chess.isCheckmate()) return -MATE
  if (chess.isDraw()) return 0
  const inCheck = chess.inCheck()
  let current = alpha
  if (!inCheck) {
    const stand = evaluate(chess)
    if (stand >= beta) return beta
    if (stand > current) current = stand
    if (depth >= 3) return current
  }
  const all = chess.moves({ verbose: true })
  const moves = order(
    inCheck ? all : all.filter((move) => move.captured || move.promotion),
  )
  if (inCheck && depth >= 2) return current
  for (const move of moves) {
    chess.move(move)
    let score: number
    try {
      score = -quiesce(chess, -beta, -current, depth + 1)
    } finally {
      chess.undo()
    }
    if (score >= beta) return beta
    if (score > current) current = score
  }
  return current
}

type RootScore = { move: Move; score: number }

function rootScores(chess: Chess, depth: number): RootScore[] {
  const moves = order(chess.moves({ verbose: true }))
  const scores: RootScore[] = []
  for (const move of moves) {
    chess.move(move)
    let score: number
    try {
      score = -negamax(chess, Math.max(0, depth - 1), -Infinity, Infinity, 1)
    } finally {
      chess.undo()
    }
    scores.push({ move, score })
  }
  return scores.sort((a, b) => b.score - a.score)
}

function styleBonus(move: Move, style: EngineStyle) {
  if (style === 'aggressive')
    return (
      (move.captured ? VALUE[move.captured] * 0.18 : 0) +
      (move.san.includes('+') ? 30 : 0)
    )
  if (style === 'defensive')
    return (move.captured ? -8 : 0) - (move.san.includes('+') ? 15 : 0)
  if (style === 'tricky')
    return (
      (move.piece === 'n' ? 14 : 0) +
      (move.captured && VALUE[move.piece] > VALUE[move.captured] ? 30 : 0)
    )
  if (style === 'positional')
    return (
      (move.piece === 'p' ? 8 : 0) +
      (move.san.includes('O-O') ? 18 : 0) +
      (move.piece === 'b' && !move.captured ? 6 : 0)
    )
  return 0
}

/** Choose a move for a bot, honouring its depth, time and personality. */
export function pickMove(fen: string, config: BotEngine) {
  const chess = new Chess(fen)
  const legal = chess.moves({ verbose: true })
  if (!legal.length) return { move: null, san: null, uci: null, score: 0 }
  nodes = 0
  deadline = Date.now() + config.timeMs
  let scores: RootScore[] = order(legal).map((move) => ({ move, score: 0 }))
  for (let depth = 1; depth <= config.depth; depth++) {
    try {
      scores = rootScores(chess, depth)
      if (Math.abs(scores[0].score) > MATE - 1000) break
    } catch (error) {
      if (!(error instanceof Timeout)) throw error
      break
    }
  }
  const ranked = scores
    .map((entry) => ({
      ...entry,
      value: entry.score + styleBonus(entry.move, config.style),
    }))
    .sort((a, b) => b.value - a.value)
  const best = ranked[0].value
  let pool = ranked.filter((entry) => entry.value >= best - config.noise)
  if (pool.length > 1 && Math.random() < config.blunder) {
    const loose = ranked.filter(
      (entry) => entry.value < best - 30 && entry.value > best - 450,
    )
    if (loose.length) pool = loose
  }
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? ranked[0]
  const score = chess.turn() === 'w' ? chosen.score : -chosen.score
  return {
    move: chosen.move.san,
    san: chosen.move.san,
    uci: `${chosen.move.from}${chosen.move.to}${chosen.move.promotion ?? ''}`,
    score,
  }
}

/** Full analysis of a position, in White's point of view. */
export function analyse(
  fen: string,
  options: { depth?: number; timeMs?: number } = {},
): Analysis {
  const chess = new Chess(fen)
  const maxDepth = options.depth ?? 3
  const timeMs = options.timeMs ?? 900
  nodes = 0
  deadline = Date.now() + timeMs
  const legal = chess.moves({ verbose: true })
  if (!legal.length) {
    const mate = chess.isCheckmate()
    return {
      move: null,
      san: null,
      uci: null,
      score: mate ? (chess.turn() === 'w' ? -MATE : MATE) : 0,
      mate: mate ? 0 : null,
      line: [],
      depth: 0,
      nodes: 0,
    }
  }
  let scores: RootScore[] = order(legal).map((move) => ({ move, score: 0 }))
  let completed = 0
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      scores = rootScores(chess, depth)
      completed = depth
      if (Math.abs(scores[0].score) > MATE - 1000) break
    } catch (error) {
      if (!(error instanceof Timeout)) throw error
      break
    }
  }
  const best = scores[0]
  const white = chess.turn() === 'w' ? best.score : -best.score
  const line = [best.move.san]
  try {
    const next = new Chess(fen)
    next.move(best.move)
    if (next.moves().length && Date.now() < deadline) {
      const reply = rootScores(next, 1)[0]
      if (reply) line.push(reply.move.san)
    }
  } catch {
    /* A short line is optional. */
  }
  const mate =
    Math.abs(white) > MATE - 1100
      ? Math.sign(white) * Math.ceil((MATE - Math.abs(white)) / 2)
      : null
  return {
    move: best.move.san,
    san: best.move.san,
    uci: `${best.move.from}${best.move.to}${best.move.promotion ?? ''}`,
    score: Math.round(white),
    mate,
    line,
    depth: completed,
    nodes,
  }
}

/** Score every legal move from the mover's point of view (used by review). */
export function rankMoves(
  fen: string,
  options: { depth?: number; timeMs?: number } = {},
) {
  const chess = new Chess(fen)
  const depth = options.depth ?? 2
  nodes = 0
  deadline = Date.now() + (options.timeMs ?? 700)
  const moves = order(chess.moves({ verbose: true }))
  const scored: { move: Move; score: number }[] = []
  for (const move of moves) {
    chess.move(move)
    let score: number
    try {
      score = -negamax(chess, Math.max(0, depth - 1), -Infinity, Infinity, 1)
    } finally {
      chess.undo()
    }
    scored.push({ move, score })
  }
  return scored.sort((a, b) => b.score - a.score)
}
