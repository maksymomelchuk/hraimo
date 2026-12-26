# Граймо!

An app with games for children and adults, to be installed on the phone as a PWA. First game: Tic-Tac-Toe, for two on one phone or against a bot.

Now: four clickable versions of the chosen bakery design, next to the first one («Було»). The bar at the very bottom switches between them and keeps the game going.

```sh
pnpm install
pnpm start   # build and serve on port 4790, also for phones on the same Wi-Fi
pnpm test    # rules, bot, score
pnpm dev     # while working on the code
```

- `src/engine` – rules, bot and score, no UI
- `src/shell` – state of the app, sounds, shared behaviour of a square and of leaving a game
- `src/directions` – the designs, each with its own components, pictures, styles and sounds
- `src/preview` – the switching bar; not part of the real app
- `tools/pastry` – the 3D models of the sweets and the renderer that makes the `.webp` pictures of versions Б, В and Г (needs Playwright and headless Chromium)
- `src/texts.ts` – every word, in Ukrainian
- `src/games.ts` – the list of games on the shelf

Fonts: Nunito, Geologica, M PLUS Rounded 1c, Rubik and Yeseva One, all under the SIL Open Font License, served by the app itself.
