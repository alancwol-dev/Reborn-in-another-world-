<img src="play/icon-512.png" width="160" align="right" alt="Game logo">

# Reborn in Another World

An isekai action RPG that runs in your web browser — five classes, a large open world, dungeons with 100 floors, raids, crafting, homes and online co-op.

- **▶ Play:** https://alancwol-dev.github.io/Reborn-in-another-world-/play/
- **📚 Wiki:** https://alancwol-dev.github.io/Reborn-in-another-world-/
- **What's new:** [CHANGELOG.md](CHANGELOG.md)

Current version: **v1.20**

## Saves

Saves are kept in your browser. A save made on another website (for example the original claude.ai link) doesn't carry over by itself: use **Load Game → Export** there, then **Load Game → Import** here.

## Repository layout

| Path | What it is |
|---|---|
| `play/index.html` | The built game (one file) |
| `index.html` | The wiki (one file, data built in) |
| `source/game/src/` | Game source, one file per system, combined in filename order |
| `source/game/build.py` | Builds the game into `source/game/dist/index.html` |
| `source/wiki/` | Wiki page and the scripts that pull its data from the game |
| `source/release.sh` | Builds a new version of both: `sh source/release.sh 1.1` |
| `versions/vX.Y/` | A frozen copy of every released version, playable at `…/versions/vX.Y/` |

Every release is also kept in `versions/` — for example v1.0 stays playable at https://alancwol-dev.github.io/Reborn-in-another-world-/versions/v1.0/ — and the full history is in the commits.
