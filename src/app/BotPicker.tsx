import { useEffect, useMemo, useState } from 'react'
import type { Color } from 'chess.js'
import { ArrowRight, Bot, Search, Shuffle, X } from 'lucide-react'
import { BOTS, TIERS, type Bot as BotProfile, type BotTier } from './bots'
import { Piece } from './Piece'
import { CONTROLS } from '../shared/game'

export function BotPicker({
  open,
  initial,
  control,
  onControl,
  onStart,
  onClose,
}: {
  open: boolean
  initial?: string
  control: number
  onControl: (index: number) => void
  onStart: (bot: BotProfile, color: Color | 'random') => void
  onClose: () => void
}) {
  const [tier, setTier] = useState<BotTier | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(initial ?? 'rook')
  const [color, setColor] = useState<Color | 'random'>('w')
  useEffect(() => {
    if (open && initial) setSelected(initial)
  }, [open, initial])
  const bot = BOTS.find((item) => item.id === selected) ?? BOTS[0]
  const list = useMemo(
    () =>
      BOTS.filter(
        (item) =>
          (tier === 'all' || item.tier === tier) &&
          `${item.name} ${item.rating} ${item.blurb}`
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      ),
    [tier, query],
  )
  if (!open) return null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal bot-picker"
        role="dialog"
        aria-modal="true"
        aria-label="Choose a bot"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close icon-button" aria-label="Close" onClick={onClose}>
          <X size={19} />
        </button>
        <header className="picker-header">
          <div>
            <span className="eyebrow">Play a bot</span>
            <h2>Choose your opponent</h2>
          </div>
          <span className="picker-count">{BOTS.length} bots</span>
        </header>

        <div className="picker-body">
          <div className="picker-list-column">
            <label className="picker-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search bots"
                aria-label="Search bots"
              />
            </label>
            <div className="picker-tiers" role="tablist" aria-label="Bot difficulty">
              {TIERS.map((entry) => (
                <button
                  key={entry.id}
                  role="tab"
                  aria-selected={tier === entry.id}
                  className={tier === entry.id ? 'chosen' : ''}
                  onClick={() => setTier(entry.id)}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <div className="bot-list">
              {list.map((item) => (
                <button
                  key={item.id}
                  className={`bot-list-item ${item.id === selected ? 'chosen' : ''}`}
                  onClick={() => setSelected(item.id)}
                >
                  <span className="bot-face" style={{ background: item.gradient }}>
                    {item.emoji}
                  </span>
                  <span className="bot-meta">
                    <strong>{item.name}</strong>
                    <small>{item.blurb}</small>
                  </span>
                  <span className="bot-rating">{item.rating}</span>
                </button>
              ))}
              {!list.length && <p className="picker-empty">No bots match that search.</p>}
            </div>
          </div>

          <div className="picker-preview">
            <div className="preview-bot">
              <span className="bot-face xl" style={{ background: bot.gradient }}>
                {bot.emoji}
              </span>
              <div>
                <h3>{bot.name}</h3>
                <span className="preview-rating">{bot.rating} rating</span>
              </div>
              <span className="tier-tag">{bot.tier}</span>
            </div>
            <p className="preview-blurb">{bot.personality}</p>
            <div className="difficulty-meter" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <i
                  key={index}
                  className={
                    index <
                    ['beginner', 'casual', 'intermediate', 'advanced', 'master'].indexOf(
                      bot.tier,
                    ) +
                      1
                      ? 'on'
                      : ''
                  }
                />
              ))}
            </div>

            <div className="preview-setting">
              <span>Time control</span>
              <div className="picker-controls">
                {CONTROLS.map((entry, index) => (
                  <button
                    key={entry.minutes}
                    className={control === index ? 'chosen' : ''}
                    onClick={() => onControl(index)}
                  >
                    <strong>
                      {entry.minutes}
                      <span>+{entry.increment}</span>
                    </strong>
                    <small>{entry.minutes < 10 ? 'Blitz' : 'Rapid'}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="preview-setting">
              <span>Play as</span>
              <div className="side-row" role="group" aria-label="Your pieces">
                <button
                  className={color === 'w' ? 'chosen' : ''}
                  onClick={() => setColor('w')}
                  aria-pressed={color === 'w'}
                >
                  <Piece type="k" color="w" />
                  White
                </button>
                <button
                  className={color === 'random' ? 'chosen' : ''}
                  onClick={() => setColor('random')}
                  aria-pressed={color === 'random'}
                >
                  <Shuffle size={16} />
                  Random
                </button>
                <button
                  className={color === 'b' ? 'chosen' : ''}
                  onClick={() => setColor('b')}
                  aria-pressed={color === 'b'}
                >
                  <Piece type="k" color="b" />
                  Black
                </button>
              </div>
            </div>

            <button className="primary play-bot" onClick={() => onStart(bot, color)}>
              <Bot size={18} />
              Play {bot.name}
              <ArrowRight size={17} />
            </button>
            <p className="picker-footnote">
              Games are played in your browser. Results count toward your bot rating.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
