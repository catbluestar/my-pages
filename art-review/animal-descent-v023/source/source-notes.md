# GENESIS v0.23 Duck descent art source

The complete source is `source/draw_duck_v023.py.gz` (lossless gzip of the original editable Python script). The script performs manually specified **pixel-level animation edits** to exact original `assets/animals/duck.png`, main branch Git blob `036de2ec33b61a5c69395c828b07b29c5384996f`; a byte-identical copy is in `source/duck-original-source.png`.

All sixteen frames reuse the authentic duck; pixel-authored new bill poses, individual wing pixels, loaf cels, swim wakes and feet removal create the five new actions. No geometric duck substitute or automated scaling. The native RGBA sources for six delivered images reuse the *exact same PNG blobs* as the deliverables and are **not** claimed to be higher resolution separate paintings.

Animation order: down / left / right / up rows; four phases columns; 32×32 sprite; intended 7 FPS; anchor 16,30; transparent safe inset ≥2px. The loose bread is 32×32 single frame. The carry mouth anchor and each phase's action are in delivery.json.

The full reproducible code is local-environment-specific (`/mnt/data/genesis-v023`) and should not be executed in engineering to regenerate accepted final PNGs; engineering integrates the **original PNG bytes** and reviews animation/rendering independently.