# Граймо!

An app with games for children and adults, to be installed on the phone as a PWA. The games are for two on one phone or against a bot; `src/games/index.ts` lists them.

The design is a bakery kitchen («Піч»): one room, and the camera moves from the shelf to the oven, the tray and the cake stand.

```sh
pnpm install
pnpm start   # build and serve on port 4790, also for phones on the same Wi-Fi
pnpm test    # rules, bot, score, deploy script
pnpm dev     # while working on the code
```

- `src/games` – one folder for each game: its entry for the shelf, rules, hook, board, texts, sounds, pictures, tests. `index.ts` is the shelf, `game.ts` says what a game has to bring
- `src/shell` – what all games share: state of the app (`useApp.ts`), heroes and score, sounds, base styles, asking before a game is left, "turn the phone"
- `src/kitchen` – the design: screens, styles, pictures, sounds. All positions come from the numbers at the top of `kitchen.css`; the layouts for tablets and wide screens change only those. `arrange.ts` sizes the shelves
- `src/texts.ts` – every word outside the games, in Ukrainian
- `public/icons` – the app icon; `tools/icon/make.mjs` draws it
- `tools/pastry` – the 3D models of the sweets and the renderer that makes the pictures
- `tools/measure-layout.mjs` – plays every game at 21 screen sizes (the shelf at one more), and at 7 more as an Android phone or tablet with its own row of buttons, and fails when something is off centre, overlaps, is cut off, scrolls or lies under those buttons, or when twelve games are not all in view on the shelf. Run it after every change of the layout
- `tools/more-games.mjs` – a build with 2 to 20 games on the shelf, only for these two tools
- `tools/check-app.mjs` – plays through what can happen to an installed app: no internet, a new version during a game, a broken or interrupted download, files that disappear, refused storage, no service worker, trouble with sound; also "back", double taps, the keyboard and what a screen reader says

```sh
pnpm exec playwright install chromium webkit   # once
pnpm build
node tools/check-app.mjs chromium              # or webkit
pnpm exec vite preview --port 4791 &           # measure-layout.mjs needs a server
node tools/measure-layout.mjs chromium         # or webkit
```

Before a release, with the build that is live now in a folder: `OLD=<folder> node tools/check-app.mjs webkit dist` also updates that version to the new one.

One game alone: `node tools/check-app.mjs chromium dist pairs`, `node tools/measure-layout.mjs chromium pairs`, or with a few sizes `node tools/measure-layout.mjs chromium 320x568,1180x820 pairs`. The part without games is called `app`.

## Adding a game

1. A folder in `src/games`, and one line in `src/games/index.ts`. The name of the folder is the `id` of the game.
2. `entry.ts` – name, toy for the shelf, and `load: () => import('./game')`. Until there is a `load`, the toy stands small among the others under the sign "soon"; with it the game moves up to the ones that can be played, in the order of `index.ts`. Only this file is part of the start, so it imports nothing but the picture. `toy.foot` is the lowest point of the drawing as a part of the height of the picture. `src/kitchen/arrange.ts` finds the room for any number of games. On narrow places the name takes two lines, broken only at a space or after a hyphen, so no word may be much longer than ten letters.
3. `game.tsx` – `export default defineGame({ ... })`. Every field is explained in `src/games/game.ts`; `src/games/tic-tac-toe` is the short example, `src/games/pairs` one with a choice of sizes and a score of its own, `src/games/sea-battle` one with a phone that is passed on, `src/games/same` one in which both play at the same moment. It loads in the background once the shelf stands, together with its styles.
4. The hook `useRound(table)` is one round. A new round starts it afresh, and no other game runs meanwhile. Start values come from `table` (`starter`, `level`, `setting`); clocks and robots stop while `table.paused` is set. Whatever changes many times a second, like a line that is being drawn, belongs in the board and not in the hook, because the whole kitchen looks at what the hook returns.
   - Two people, against the robot, alone: `modes`. Whoever plays alone is `X`; if `O` wins, the round went wrong. `src/games/jars` is the example: levels, and `scoreIsNothingToLose`.
   - A phone that is passed on: set `covered` in the round and draw `Cover`. It hides everything at once, and nothing behind it can be reached, not even by a screen reader. The question before leaving still comes on top.
   - What a screen reader hears: `news`. Without it, whose turn it is and who has won.
5. The board spreads `frame` over its outer element and lies on the table by the numbers of `kitchen.css`. A game changes them for itself under `.o-root[data-game='<id>']`. Its classes get a prefix of their own, because the styles of all games stay on the page. Double taps on the button before are held back by `src/shell/doubleTaps.ts`, for clicks and for `pointerdown`; a board that tells them from a quick line itself has `data-knows-double-taps`. A board that listens to the pointer knows by `src/shell/resting.ts` which finger only rests, so that a thumb at the edge does not stop the others.
6. Words in `texts.ts`, sounds as notes in `sounds.ts` (`table.play(NOTES)`), pictures in `img`. All pictures come from `tools/pastry`; its paths start at `src`.
7. `check.mjs` – scenarios for `check-app.mjs`, a function that gets the tools and returns them by name. At least: a whole round online and offline, a new version during a round, leaving, the keyboard and the spoken words.
8. `layout.mjs` – for `measure-layout.mjs`: `plays` go through all screens, `measure` runs in the page and adds what is on the board, `turned` is a game in the middle for turning a tablet. Every button has to be at least 44 px. Only inside an element with `data-aimed` 28 px are enough: on squares that small the first tap only aims, a second one in a frame of at least 44 px counts, and the game's own `layout.mjs` has to check that frame. These functions go into the page as text, so they use only what they are given.

## Installed app, updates and server

- `src/service-worker.js` – keeps the app working without internet. A new version is stored completely, next to the old one, before it is used, and only at the next start. `build/service-worker.ts` fills in the list of files
- `src/shell/updates.ts` – looks for a new version, also in an app that is never closed
- `src/shell/install.ts`, `InstallHelp.tsx` – help with installing on the shelf
- `build/start-pictures.ts` – what an iPhone shows while an installed app starts. New screen sizes are added there
- `build/licences.ts` – publishes the licences of everything that ends up in the app as `/licenses.txt`, taken from the installed packages; the build fails when one is missing
- `server/` – Caddyfile, `deploy.sh`, cron; [docs/server.md](docs/server.md) – setting up the server, everyday work and how to switch the service worker off

The app lives at https://hraimo.seacode.dev and updates itself from `main`. GitHub runs two checks for every change, "Types, tests and build" and "App in Chromium and WebKit".

Font: Rubik, under the SIL Open Font License, served by the app itself. The first designs are in the git history (`f533fa1` and before).
