# GENESIS

GENESIS is a browser-based town simulation. In God Mode, you can watch a settlement grow, inspect residents, and change the terrain. In Descent Mode, you can visit the town as a human or a duck. The game uses HTML, CSS, JavaScript, Canvas 2D, and IndexedDB.

[Play GENESIS](https://genesis.catbluestar0416.workers.dev/)

## Play

- Move in Descent Mode with WASD or the arrow keys. Press E to interact.
- As a human, use the town guide to choose a destination. The guide updates the route as you walk. At a shop entrance, press E to enter.
- As a duck, swim, pick up a ripe crop with E, and press Space to call to nearby residents.
- In the save manager, choose a slot to save or load. Select a saved slot to export its JSON backup, or use the current-world export for the world on screen.

## Run locally

Start a static file server from the project directory and open the game in your browser.

```sh
python3 -m http.server 8000
```

Open [the local game](http://localhost:8000/).

## Source and test data

This snapshot runs GENESIS v0.31.2. The browser entry point is `index.html`. The source is in `js/`, the layout is in `styles/`, and the image files are in `assets/`.

- [Saved-slot export test](validation/saved-slot-export-v0312-targeted.json)
- [Seeded population run](validation/town-life-v031-natural-woodland-12.json)
- [120-game-day browser run](validation/town-life-v031-browser120days.json)
- [43-resident saved world used for testing](tests/fixtures/normal-village-v024-woodland12.json)

Run the save and backup checks from the project directory.

```sh
node tests/storage.test.js
node tests/storage-backup.test.js
node tests/storage-recovery.test.js
```

## Release history

[Version log](VERSION_LOG.md)
