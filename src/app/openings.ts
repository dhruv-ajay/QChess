// A compact opening book used to label games while they are in progress.
const BOOK: [string, string][] = [
  ['e4', 'King’s Pawn Opening'],
  ['e4 e5', 'Open Game'],
  ['e4 e5 Nf3', 'King’s Knight Opening'],
  ['e4 e5 Nf3 Nc6', 'King’s Knight Opening'],
  ['e4 e5 Nf3 Nc6 Bb5', 'Ruy López'],
  ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game'],
  ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'Italian Game: Giuoco Piano'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6', 'Italian Game: Two Knights Defence'],
  ['e4 e5 Nf3 Nc6 d4', 'Scotch Game'],
  ['e4 e5 Nf3 Nf6', 'Petrov Defence'],
  ['e4 e5 Nf3 d6', 'Philidor Defence'],
  ['e4 e5 Nf3 f5', 'Latvian Gambit'],
  ['e4 e5 Nc3', 'Vienna Game'],
  ['e4 e5 f4', 'King’s Gambit'],
  ['e4 e5 Bc4', 'Bishop’s Opening'],
  ['e4 c5', 'Sicilian Defence'],
  ['e4 c5 Nf3', 'Sicilian Defence'],
  ['e4 c5 Nf3 d6', 'Sicilian Defence: Old Sicilian'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6', 'Sicilian Defence: Open'],
  ['e4 c5 Nf3 Nc6', 'Sicilian Defence: Old Sicilian'],
  ['e4 c5 Nf3 e6', 'Sicilian Defence: Kan'],
  ['e4 c5 Nc3', 'Sicilian Defence: Closed'],
  ['e4 c5 c3', 'Sicilian Defence: Alapin'],
  ['e4 c6', 'Caro-Kann Defence'],
  ['e4 c6 d4 d5', 'Caro-Kann Defence'],
  ['e4 e6', 'French Defence'],
  ['e4 e6 d4 d5', 'French Defence'],
  ['e4 e6 d4 d5 Nc3', 'French Defence: Main Line'],
  ['e4 d5', 'Scandinavian Defence'],
  ['e4 d5 exd5 Qxd5', 'Scandinavian Defence'],
  ['e4 Nf6', 'Alekhine Defence'],
  ['e4 d6', 'Pirc Defence'],
  ['e4 g6', 'Modern Defence'],
  ['d4', 'Queen’s Pawn Opening'],
  ['d4 d5', 'Closed Game'],
  ['d4 d5 c4', 'Queen’s Gambit'],
  ['d4 d5 c4 dxc4', 'Queen’s Gambit Accepted'],
  ['d4 d5 c4 e6', 'Queen’s Gambit Declined'],
  ['d4 d5 c4 c6', 'Slav Defence'],
  ['d4 Nf6', 'Indian Defence'],
  ['d4 Nf6 c4 e6', 'Indian Defence'],
  ['d4 Nf6 c4 g6', 'King’s Indian Defence'],
  ['d4 Nf6 c4 e6 Nc3 Bb4', 'Nimzo-Indian Defence'],
  ['d4 Nf6 c4 e6 Nf3 b6', 'Queen’s Indian Defence'],
  ['d4 f5', 'Dutch Defence'],
  ['d4 g6', 'Modern Defence'],
  ['d4 d6', 'Rat Defence'],
  ['c4', 'English Opening'],
  ['c4 e5', 'English Opening: Reversed Sicilian'],
  ['c4 c5', 'English Opening: Symmetrical'],
  ['Nf3', 'Réti Opening'],
  ['Nf3 d5 c4', 'Réti Opening'],
  ['Nf3 Nf6 g3', 'King’s Indian Attack'],
  ['g3', 'Benko Opening'],
  ['b3', 'Nimzo-Larsen Attack'],
  ['f4', 'Bird’s Opening'],
  ['b4', 'Polish Opening'],
  ['e3', 'Van ’t Kruijs Opening'],
  ['d3', 'Mieses Opening'],
  ['Nc3', 'Dunst Opening'],
]

/** Longest book line matching the played moves. */
export function openingName(moves: string[]) {
  const line = moves.join(' ')
  let name: string | null = null
  let length = 0
  for (const [sequence, opening] of BOOK) {
    if (
      (line === sequence || line.startsWith(`${sequence} `)) &&
      sequence.length > length
    ) {
      name = opening
      length = sequence.length
    }
  }
  return name
}

/** True when the played line exactly matches a known opening line. */
export function isBookMove(moves: string[]) {
  if (!moves.length || moves.length > 12) return false
  return BOOK.some(([sequence]) => moves.join(' ') === sequence)
}
