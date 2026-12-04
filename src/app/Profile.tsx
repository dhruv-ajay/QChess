import { ArrowRight, Flame, Puzzle, Swords, Trophy, UserRound } from 'lucide-react'
import { BOTS } from './bots'
import { LESSONS } from './Lessons'
import { recordFor, winRate, type Profile } from './profile'

export function ProfilePanel({
  profile,
  name,
  puzzleTotal,
  onPlay,
  onPuzzles,
}: {
  profile: Profile
  name: string
  puzzleTotal: number
  onPlay: () => void
  onPuzzles: () => void
}) {
  const wins = profile.games.filter((game) => game.result === 'win').length
  const draws = profile.games.filter((game) => game.result === 'draw').length
  const playedBots = BOTS.filter((bot) => profile.games.some((game) => game.botId === bot.id))
  const form = profile.games.slice(0, 16).reverse()
  const badges = [
    {
      id: 'first',
      emoji: '🏅',
      label: 'First win',
      earned: wins >= 1,
    },
    {
      id: 'slayer',
      emoji: '⚔️',
      label: 'Beat three bots',
      earned:
        new Set(profile.games.filter((game) => game.result === 'win').map((game) => game.botId))
          .size >= 3,
    },
    {
      id: 'scholar',
      emoji: '📚',
      label: 'Lesson complete',
      earned: profile.lessons.length >= 1,
    },
    {
      id: 'professor',
      emoji: '🎓',
      label: 'All lessons',
      earned: profile.lessons.length >= LESSONS.length,
    },
    {
      id: 'puzzle',
      emoji: '🧩',
      label: 'Puzzle 1000',
      earned: profile.ratings.puzzles >= 1000,
    },
    {
      id: 'rush',
      emoji: '⚡',
      label: 'Rush 10',
      earned: profile.rushBest >= 10,
    },
    {
      id: 'veteran',
      emoji: '🗡️',
      label: 'Ten games',
      earned: profile.games.length >= 10,
    },
    {
      id: 'streak',
      emoji: '🔥',
      label: 'Five-streak',
      earned: profile.bestPuzzleStreak >= 5,
    },
  ]

  return (
    <section className="profile-layout" aria-label="Your profile">
      <div className="profile-hero">
        <div className="profile-avatar">
          <UserRound size={40} strokeWidth={1.4} />
        </div>
        <div className="profile-identity">
          <span className="eyebrow">Your profile</span>
          <h2>{name}</h2>
          <p>
            {profile.games.length
              ? `${profile.games.length} bot games · ${wins}W ${draws}D ${profile.games.length - wins - draws}L`
              : 'Play your first bot game to start a record.'}
          </p>
        </div>
        <div className="profile-ratings">
          <div>
            <strong>{profile.ratings.bots}</strong>
            <span>Bot rating</span>
          </div>
          <div>
            <strong>{profile.ratings.puzzles}</strong>
            <span>Puzzle rating</span>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <article className="profile-card">
          <h3>
            <Swords size={16} /> Record
          </h3>
          <div className="profile-stats">
            <div>
              <strong>{profile.games.length}</strong>
              <span>Played</span>
            </div>
            <div>
              <strong>{wins}</strong>
              <span>Won</span>
            </div>
            <div>
              <strong>{draws}</strong>
              <span>Drawn</span>
            </div>
            <div>
              <strong>{winRate(profile)}%</strong>
              <span>Win rate</span>
            </div>
          </div>
          <div className="form-row" aria-label="Recent results">
            {form.length ? (
              form.map((game) => (
                <i
                  key={game.id}
                  className={game.result}
                  title={`${game.result} vs ${game.botName}`}
                >
                  {game.result === 'win' ? 'W' : game.result === 'draw' ? 'D' : 'L'}
                </i>
              ))
            ) : (
              <span className="profile-empty">No games yet.</span>
            )}
          </div>
          <button className="primary" onClick={onPlay}>
            Play a bot <ArrowRight size={16} />
          </button>
        </article>

        <article className="profile-card">
          <h3>
            <Puzzle size={16} /> Puzzles
          </h3>
          <div className="profile-stats">
            <div>
              <strong>{profile.solvedPuzzles.length}</strong>
              <span>Solved</span>
            </div>
            <div>
              <strong>{profile.puzzleStreak}</strong>
              <span>Streak</span>
            </div>
            <div>
              <strong>{profile.bestPuzzleStreak}</strong>
              <span>Best streak</span>
            </div>
            <div>
              <strong>{profile.rushBest}</strong>
              <span>Rush best</span>
            </div>
          </div>
          <div className="puzzle-progress" aria-hidden="true">
            <i
              style={{
                width: `${(profile.solvedPuzzles.length / Math.max(1, puzzleTotal)) * 100}%`,
              }}
            />
          </div>
          <button className="secondary" onClick={onPuzzles}>
            <Flame size={15} />
            Solve puzzles
          </button>
        </article>
      </div>

      <div className="profile-grid">
        <article className="profile-card">
          <h3>
            <Trophy size={16} /> Bot records
          </h3>
          {playedBots.length ? (
            <div className="record-list">
              {playedBots.map((bot) => {
                const record = recordFor(profile, bot.id)
                return (
                  <div key={bot.id} className="record-row">
                    <span className="bot-face small" style={{ background: bot.gradient }}>
                      {bot.emoji}
                    </span>
                    <strong>{bot.name}</strong>
                    <span className="record-rating">{bot.rating}</span>
                    <span className="record-score">
                      <b>{record.win}</b>W <b>{record.draw}</b>D <b>{record.loss}</b>L
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="profile-empty">Beat a bot to put it on the board.</p>
          )}
        </article>

        <article className="profile-card">
          <h3>
            <Trophy size={16} /> Badges
          </h3>
          <div className="badge-grid">
            {badges.map((badge) => (
              <div key={badge.id} className={`badge ${badge.earned ? 'earned' : ''}`}>
                <span>{badge.emoji}</span>
                <small>{badge.label}</small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}
