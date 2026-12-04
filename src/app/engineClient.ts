// Thin promise wrapper around engine.worker.ts, shared by the bots, the
// analysis board and game review.

export type AnalysedPosition = {
  move: string | null
  san: string | null
  uci: string | null
  score: number
  mate: number | null
  line: string[]
  depth: number
  nodes: number
}

export type ReviewedMove = {
  ply: number
  san: string
  color: 'w' | 'b'
  best: string | null
  loss: number
  grade:
    | 'best'
    | 'excellent'
    | 'good'
    | 'inaccuracy'
    | 'mistake'
    | 'blunder'
    | 'book'
}

export type GameReview = {
  moves: ReviewedMove[]
  accuracy: { w: number; b: number }
  counts: Record<
    'w' | 'b',
    Record<ReviewedMove['grade'], number>
  >
}

type Pending = {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  onProgress?: (done: number, total: number) => void
}

export class EngineClient {
  private worker: Worker
  private sequence = 0
  private pending = new Map<number, Pending>()

  constructor() {
    this.worker = new Worker(new URL('./engine.worker.ts', import.meta.url), {
      type: 'module',
    })
    this.worker.onmessage = (event: MessageEvent<Record<string, unknown>>) => {
      const id = event.data.id as number
      const entry = this.pending.get(id)
      if (!entry) return
      if (event.data.type === 'progress') {
        entry.onProgress?.(
          event.data.done as number,
          event.data.total as number,
        )
        return
      }
      this.pending.delete(id)
      if (event.data.type === 'error')
        entry.reject(new Error(String(event.data.message)))
      else entry.resolve(event.data)
    }
    this.worker.onerror = () => {
      for (const entry of this.pending.values())
        entry.reject(new Error('The chess engine stopped responding.'))
      this.pending.clear()
    }
  }

  private request<T>(
    payload: Record<string, unknown>,
    onProgress?: (done: number, total: number) => void,
  ) {
    const id = ++this.sequence
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        onProgress,
      })
      this.worker.postMessage({ id, ...payload })
    })
  }

  move(fen: string, botId: string) {
    return this.request<{
      move: string | null
      san: string | null
      uci: string | null
      score: number
    }>({ type: 'move', fen, botId })
  }

  analyse(fen: string, depth = 3) {
    return this.request<AnalysedPosition>({ type: 'analyse', fen, depth })
  }

  review(pgn: string, depth = 2, onProgress?: (done: number, total: number) => void) {
    return this.request<GameReview>({ type: 'review', pgn, depth }, onProgress)
  }

  close() {
    this.worker.terminate()
    this.pending.clear()
  }
}
