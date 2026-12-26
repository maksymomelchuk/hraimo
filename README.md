# Граймо!

An app with games for children and adults, to be installed on the phone as a PWA. Two games: Tic-Tac-Toe and Find the pair, each for two on one phone or against a bot.

The design is a bakery kitchen («Піч»): one room, and the camera moves from the shelf to the oven, the tray and the cake stand.

```sh
pnpm install
pnpm start   # build and serve on port 4790, also for phones on the same Wi-Fi
pnpm test    # rules, bot, score, deploy script
pnpm dev     # while working on the code
```

- `src/engine` – rules, bot and score, no UI
- `src/shell` – state of the app (`useApp.ts`; one round of each game in `useTicTacToe.ts` and `usePairs.ts`), sounds, base styles, asking before a game is left, "turn the phone"
- `src/kitchen` – the design: screens, styles, pictures, sounds. All positions come from the numbers at the top of `kitchen.css`; the layouts for tablets and wide screens change only those
- `src/texts.ts` – every word, in Ukrainian
- `src/games.ts` – the list of games on the shelf
- `public/icons` – the app icon; `tools/icon/make.mjs` draws it
- `tools/pastry` – the 3D models of the sweets and the renderer that makes the pictures
- `tools/measure-layout.mjs` – plays the game at 20 screen sizes, and at 6 more as an Android phone or tablet with its own row of buttons, and fails when something is off centre, overlaps, is cut off, scrolls or lies under those buttons. Run it after every change of the layout
- `tools/check-app.mjs` – plays through what can happen to an installed app: no internet, a new version during a game, a broken or interrupted download, files that disappear, refused storage, no service worker, trouble with sound; also double taps, the keyboard and what a screen reader says

```sh
pnpm exec playwright install chromium webkit   # once
pnpm build
node tools/check-app.mjs chromium              # or webkit
pnpm exec vite preview --port 4791 &           # measure-layout.mjs needs a server
node tools/measure-layout.mjs chromium         # or webkit
```

## Installed app, updates and server

- `src/service-worker.js` – keeps the app working without internet. A new version is stored completely, next to the old one, before it is used, and only at the next start. `build/service-worker.ts` fills in the list of files
- `src/shell/updates.ts` – looks for a new version, also in an app that is never closed
- `src/shell/install.ts`, `InstallHelp.tsx` – help with installing on the shelf
- `build/start-pictures.ts` – what an iPhone shows while an installed app starts. New screen sizes are added there
- `build/licences.ts` – publishes the licences of everything that ends up in the app as `/licenses.txt`, taken from the installed packages; the build fails when one is missing
- `server/` – Caddyfile, `deploy.sh`, cron; [docs/server.md](docs/server.md) – setting up the server, everyday work and how to switch the service worker off

The app lives at https://hraimo.seacode.dev and updates itself from `main`. GitHub runs two checks for every change, "Types, tests and build" and "App in Chromium and WebKit".

Font: Rubik, under the SIL Open Font License, served by the app itself. The first designs are in the git history (`f533fa1` and before).
