# QChess

QChess is a small, quiet chess room for the browser. It has original SVG pieces,
a responsive board with drag or click moves, four time controls, public games,
private invite links and codes, three bot levels, eight mate-in-one puzzles, move
replay, PGN export, board themes and optional Sign in with Freebuff. No account
is needed to play another person.

## Run locally

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5184. Vite starts the React app and the Cloudflare Worker;
the local D1 schema is created on the first API request.

Use two different browser profiles to play both sides. Two tabs in one profile
are the same guest. The computer is available without a second player; it runs
in a browser Worker so its search does not block board interaction.

```sh
npm run typecheck
npm run build
```

The unit tests use `bun:test`, so they need Bun installed:

```sh
bun test tests
```

Online games refresh every four seconds. The optional local realtime helper in
`freebuff-realtime/` is included, but the checked-in `wrangler.jsonc` leaves out
its binding; add the `durable_objects` binding back and run
`npm run dev:realtime` in a second terminal if you want to work on live
WebSocket updates locally.

## Hosting on GitHub Pages

`npm run build:pages` creates a static browser edition for a GitHub Pages project
named `QChess`. It keeps the board, three bots, puzzles and board themes. Online
rooms, invite codes, accounts and history need the Cloudflare Worker and are
hidden from this build.

The workflow in `.github/workflows/pages.yml` builds and deploys `dist/client` on
pushes to `main` or `master`. In the repository, open **Settings → Pages** and
choose **GitHub Actions** as the source if it is not enabled automatically. The
site will be at `https://<username>.github.io/QChess/`.

The base path is set in `package.json` (`--base=/QChess/`). If the repository is
not named exactly `QChess`, change that value to match the repository name.

To run the full online app, deploy it to a Worker host such as Freebuff Sites
(the included `deploy.json` is set up for it), attach a D1 database as `DB`, and
keep the source on GitHub. The platform injects `APP_ORIGIN`; local
`wrangler.jsonc` values are not deployed. `deploy.json` also enables managed
realtime for hosted games. `npm run build` remains the full app build.

No API key, session secret or external chess service is required. The generated
`freebuff-realtime/worker.js` is for local development only; never upload it as
the app Worker.

## Where things live

- `src/styles.css`: colors, typography, responsive layout and board animation.
- `src/app/Piece.tsx`: the original, consistently shaded Staunton vector set.
- `src/app/Board.tsx`: stable piece identities, castling/capture animations,
  pointer handling, legal destinations, keyboard buttons and promotion.
- `src/shared/game.ts`: chess.js validation, history, game outcomes and clocks.
- `src/worker/index.ts`: guest sessions, Freebuff auth, D1, lobby and game APIs.
- `src/app/Puzzles.tsx`: eight validated mate-in-one puzzles with hints and progress.
- `src/app/computer.ts`: three practice levels (random, one-ply, two-ply), not an engine rating.

## State and identity

The server validates every online move. A compare-and-set on the game's revision
commits the entire state, clock and outcome atomically. Concurrent joins or moves
cannot overwrite each other. Published events contain only a revision; clients
fetch authoritative state, ignore older revisions and resync after reconnect.
A four-second snapshot fallback repairs a missed publication and resolves clocks
even if realtime is unavailable. Clocks use server time; an expired clock is
settled when the game is next read or changed. Guests cannot publish game events.

D1 stores the site's games and a SHA-256 hash of each random guest credential.
The credential lives only in an HttpOnly, SameSite cookie (Secure on hosted
origins). Invites identify a game, never authorize a player's moves. Games and
stats are casual, with no matchmaking rating or anti-cheat claim.

Signing in before creating or joining a game associates that seat with the
server-verified Freebuff `sub`. That account can resume on another device and its
wins, losses and draws persist. Guest history remains in that browser; signing in
does not retroactively claim guest results. Signing out does not permit the guest
cookie to control the account's seats.

The lobby shows up to 20 public waiting games created in the last 30 minutes.
Game history shows the latest 50; signed-in stats aggregate completed account
games. Game creation has a per-session cooldown and active-game cap. Hosted
realtime limits still apply; this is a small casual chess room, not a tournament
service.

All visible copy uses sentence case. Fonts are bundled locally. No tracking,
remote image requests or purchased chess artwork are required.
