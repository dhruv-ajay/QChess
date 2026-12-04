// Everything QChess remembers about a player lives in localStorage: a rating,
// results against each bot, puzzle history and completed lessons.

export type Outcome = 'win' | 'loss' | 'draw'

export type GameRecord = {
  id: string
  botId: string | null
  botName: string
  botRating: number
  result: Outcome
  moves: number
  control: string
  at: number
}

export type Profile = {
  ratings: { bots: number; puzzles: number }
  games: GameRecord[]
  solvedPuzzles: string[]
  puzzleStreak: number
  bestPuzzleStreak: number
  rushBest: number
  lessons: string[]
}

const KEY = 'qchess-profile'

export const EMPTY_PROFILE: Profile = {
  ratings: { bots: 800, puzzles: 800 },
  games: [],
  solvedPuzzles: [],
  puzzleStreak: 0,
  bestPuzzleStreak: 0,
  rushBest: 0,
  lessons: [],
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function expectedScore(rating: number, opponent: number) {
  return 1 / (1 + 10 ** ((opponent - rating) / 400))
}

export function nextRating(
  rating: number,
  opponent: number,
  score: number,
  k = 28,
) {
  return Math.round(
    clamp(rating + k * (score - expectedScore(rating, opponent)), 100, 3200),
  )
}

export function loadProfile(): Profile {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Profile>
    return {
      ...EMPTY_PROFILE,
      ...stored,
      ratings: { ...EMPTY_PROFILE.ratings, ...stored.ratings },
      games: Array.isArray(stored.games) ? stored.games.slice(0, 60) : [],
      solvedPuzzles: Array.isArray(stored.solvedPuzzles)
        ? stored.solvedPuzzles.filter((id): id is string => typeof id === 'string')
        : [],
      lessons: Array.isArray(stored.lessons)
        ? stored.lessons.filter((id): id is string => typeof id === 'string')
        : [],
    }
  } catch {
    return { ...EMPTY_PROFILE }
  }
}

export function saveProfile(profile: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile))
  } catch {
    /* Storage is optional (private mode). */
  }
}

export function recordGame(profile: Profile, record: GameRecord): Profile {
  const score = record.result === 'win' ? 1 : record.result === 'draw' ? 0.5 : 0
  return {
    ...profile,
    ratings: {
      ...profile.ratings,
      bots: record.botId
        ? nextRating(profile.ratings.bots, record.botRating, score)
        : profile.ratings.bots,
    },
    games: [record, ...profile.games].slice(0, 60),
  }
}

export function recordPuzzle(
  profile: Profile,
  id: string,
  rating: number,
  solved: boolean,
): Profile {
  if (!solved) return { ...profile, puzzleStreak: 0 }
  const streak = profile.puzzleStreak + 1
  return {
    ...profile,
    ratings: {
      ...profile.ratings,
      puzzles: nextRating(profile.ratings.puzzles, rating, 1, 18),
    },
    solvedPuzzles: profile.solvedPuzzles.includes(id)
      ? profile.solvedPuzzles
      : [...profile.solvedPuzzles, id],
    puzzleStreak: streak,
    bestPuzzleStreak: Math.max(profile.bestPuzzleStreak, streak),
  }
}

export function completeLesson(profile: Profile, id: string): Profile {
  if (profile.lessons.includes(id)) return profile
  return { ...profile, lessons: [...profile.lessons, id] }
}

export function winRate(profile: Profile) {
  if (!profile.games.length) return 0
  const score = profile.games.reduce(
    (total, game) =>
      total + (game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0),
    0,
  )
  return Math.round((score / profile.games.length) * 100)
}

export function recordFor(profile: Profile, botId: string) {
  return profile.games
    .filter((game) => game.botId === botId)
    .reduce(
      (record, game) => {
        record[game.result] += 1
        return record
      },
      { win: 0, loss: 0, draw: 0 },
    )
}
