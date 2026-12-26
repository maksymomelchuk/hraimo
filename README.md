# Граймо!

An app with games for children and adults, to be installed on the phone as a PWA. First game: Tic-Tac-Toe, for two on one phone or against a bot.

The design is a bakery kitchen («Піч»): one room, and the camera moves from the shelf to the oven, the tray and the cake stand.

```sh
pnpm install
pnpm start   # build and serve on port 4790, also for phones on the same Wi-Fi
pnpm test    # rules, bot, score
pnpm dev     # while working on the code
```

- `src/engine` – rules, bot and score, no UI
- `src/shell` – state of the app, sounds, base styles, asking before a game is left, "turn the phone"
- `src/kitchen` – the design: screens, styles, pictures, sounds. All positions come from the numbers at the top of `kitchen.css`; the layouts for tablets and wide screens change only those
- `src/texts.ts` – every word, in Ukrainian
- `src/games.ts` – the list of games on the shelf
- `public/icons` – the app icon; `tools/icon/make.mjs` draws it
- `tools/pastry` – the 3D models of the sweets and the renderer that makes the pictures
- `tools/measure-layout.mjs` – plays the game at 19 screen sizes and fails when something is off centre, overlaps, is cut off or scrolls. Run it after every change of the layout

The tools need a folder with Playwright and a browser: `PLAYWRIGHT=<folder> node tools/measure-layout.mjs chromium`, or `webkit`.

Font: Rubik, under the SIL Open Font License, served by the app itself. The first designs are in the git history (`f533fa1` and before).
