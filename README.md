# YORU MATSURI 3D — The Japanese Festival of Lights (`夜祭り`)

A stylized low-poly **3D Japanese summer festival adventure game** built with **Three.js**, **JavaScript**, **HTML5/CSS3**, and **Vite**, specifically optimized to run smoothly at **60 FPS** on an **Apple M1 MacBook Air (8 GB unified memory)**.

> Explore an interconnected seaside festival village beneath a bluish-green starry sky, play three 3D festival mini-games, talk to villagers, hang a custom wish on the seaside Tanabata bamboo tree, collect all **5 Magical Festival Charms**, and unlock the **Grand Fireworks Finale** over the ocean!

---

## Features

### 1. Animated Main Menu & Seamless Flow
- Live 3D animated background drifting along the lantern-lit Torii avenue toward the Grand Shrine.
- **Play Festival**, **Continue** (auto-enabled with `localStorage` save summary), **Settings** (Master SFX, Music toggle, Camera Sensitivity, Delete Save), and **Credits**.

### 2. Interconnected Multi-Street 3D Seaside Village
- **Main Avenue & Central Plaza** — entrance Torii gate, glowing cobblestones, central lighting hub, and Grand Shrine.
- **West Game Street** — **Goldfish Catching (`Kingyo Sukui`)** and **Shooting Gallery (`Shateki`)** booths.
- **East Yatai Street** — **Food Stall (`Yatai`)** leading directly out to the **Seaside Boardwalk**.
- **North Cross-Loop Alley & West Connector** — full scenic exploration loop with zero dead ends.
- **Eastern Ocean Bay & Fireworks Pier** — drifting wave reflections, full moon, distant island silhouettes, **Seaside Torii Gate**, and **Tanabata Wish Tree** right beside the water.
- **Atmosphere** — bluish-green gradient sky dome, 450 twinkling stars, flickering red paper lanterns, warm stone *tōrō* lanterns, drifting cherry blossom petals, and **14 collectible spinning 3D coins**.

### 3. Three Playable 3D Mini-Games
| Mini-Game | Location | Objective | Reward |
| --- | --- | --- | --- |
| **Goldfish Catching (`金魚すくい`)** | West Street | Move mouse over the 3D water basin & left-click to scoop fish before your paper *poi* tears | **Koi Charm (`鯉`)** at `40+` pts |
| **Shooting Gallery (`射的屋`)** | West Street | Aim with mouse & fire 10 flying 3D corks at sliding Lantern (`10`), Daruma (`20`), and Gold Fox (`35`) targets | **Yumi Charm (`弓`)** at `60+` pts |
| **Yatai Food Challenge (`屋台料理`)** | East Street | Click the matching 3D dish on the counter (or press `1–6`) before the timer runs out | **Nori Charm (`味`)** at `4+` orders |

### 4. Five Magical Festival Charms & Saving
1. **Koi Charm (`鯉`)** — Score `40+` at the Goldfish Catching booth.
2. **Yumi Charm (`弓`)** — Score `60+` at the Shooting Gallery.
3. **Nori Charm (`味`)** — Serve `4+` correct orders at the Food Stall.
4. **Hoshi Charm (`星`)** — Write and hang a custom colored *tanzaku* wish on the **Seaside Tanabata Wish Tree**.
5. **Kagura Charm (`神`)** — Offer `50` festival coins at the **Grand Shrine** offering box and ring the golden *suzu* bell.

Progress (coins, score, charms, collected coins, wishes, high scores, position, and settings) saves automatically to `localStorage`.

### 5. Interactive NPCs & Portrait Dialogue
Six low-poly festival NPCs populate the village with cycling hints and portrait dialogue boxes:
- **Hana (Guide)** — Entrance Torii gate
- **Miko (Shrine)** — Grand Shrine steps
- **Yuki** — Seaside Wish Tree overlook
- **Kenji, Aoi & Ren** — Strolling along Central Plaza, West Game Street, and East Yatai Street

### 6. Grand Fireworks Finale
Once all `5/5` charms are collected, visit the **Seaside Wish Tree** (final ceremony wish), walk out through the **Seaside Torii Gate** onto the pier, or press **`F`** to trigger a cinematic camera sweep with colorful 3D fireworks and ocean reflections over the bay!

---

## Controls

| Action | Control |
| --- | --- |
| Move (camera-relative) | `W` `A` `S` `D` or Arrow Keys (`Shift` to sprint) |
| Orbit Camera (360°) | **Right-Mouse Drag** / macOS `Ctrl + Click Drag` / Touch Drag |
| Zoom Camera | Mouse Wheel / Trackpad Scroll / Two-Finger Pinch |
| Reset Camera | `R` (or **Reset [R]** button) |
| Optional Pointer Lock | `C` (`Esc` to unlock) |
| Interact / Play Stall / Talk | `E` |
| Festival Bag & Charm Tracker | `I` |
| Pause / Resume | `Esc` |
| Launch Fireworks (after 5/5) | `F` |
| Toggle Performance Monitor | `P` |
| Serve Dish (Food Stall) | Left-click 3D dish or keys `1`–`6` |

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Build production bundle
npm run build

# 4. Preview production build
npm run preview
```

Open **`http://127.0.0.1:5173/`** in your browser.

---

## Apple M1 (8 GB) Performance Optimizations
- Internal WebGL rendering capped to **`1280×720`** with capped pixel ratio (`≤ 1.5`).
- `InstancedMesh` used for overhead paper lanterns, glow halos, support posts, stone lanterns, sakura/pine trees, and drifting cherry blossom petals.
- Grounded contact-shadow textures instead of expensive real-time shadow maps (`shadowMap.enabled = false`).
- Single `WebGLRenderer` shared across the village and all 3D mini-games; zero post-processing passes.
- Only **3 lightweight lights** in the main village (`HemisphereLight`, moon `DirectionalLight`, plaza `PointLight`).
- Live **`M1 Perf Monitor [P]`** displaying real-time FPS, Render Resolution, Draw Calls, Triangles, and Geometries/Textures.

---

## Project Structure

```
game-development/
├── index.html                      # App shell & HUD containers
├── vite.config.js                  # Chunked Three.js Vite build config
├── package.json
├── backups/phaser-2d/              # Original 2D Phaser prototype backup
├── src/                            # Original 2D Phaser files (preserved)
└── src3d/                          # Complete 3D Three.js game
    ├── main.js                     # Renderer, loop, mode switching, menu & finale
    ├── style.css                   # Festival glass UI, menu, HUD, mini-games & modals
    ├── config.js                   # Render budgets, palette, charms & food menu
    ├── core/
    │   ├── gameState.js            # Reactive state + localStorage save/load
    │   ├── sound.js                # Web Audio pentatonic festival synth & SFX
    │   ├── collisions.js           # Circle-vs-AABB XZ collision resolver
    │   └── perfMonitor.js          # Live FPS / draw calls / triangles overlay
    ├── entities/
    │   ├── Player.js               # Low-poly yukata character & walk cycle
    │   ├── Npc3D.js                # Patrolling/stationary NPCs with dialogue
    │   └── FollowCamera.js         # Native-mouse 360° orbit camera + pullback
    ├── world/
    │   ├── textures.js             # Procedural CanvasTextures
    │   ├── props3d.js              # 3D booths, Wish Tree, coins & dish meshes
    │   └── festivalWorld.js        # Multi-street village, ocean bay, pier, shrine
    ├── minigames/
    │   ├── GoldfishGame3D.js       # 3D Kingyo Sukui
    │   ├── ShootingGame3D.js       # 3D Shateki
    │   ├── FoodGame3D.js           # 3D Yatai Food Challenge
    │   └── FireworksShow3D.js      # 3D Ocean Fireworks & water reflections
    └── ui/
        ├── mainMenu.js             # Animated title screen, Settings & Credits
        ├── hud3d.js                # HUD, charm bar, dialogue, wish, pause, finale
        └── miniMap.js              # Live 2D Canvas mini-map
```

## Screenshots
Capture screenshots during your demo run or inspect live views in the browser:
- Main Menu & Lantern Avenue (`1280×720`)
- West Game Street (`Goldfish` & `Shooting` booths)
- Seaside Boardwalk (`Tanabata Wish Tree` & `Ocean Bay`)
- Grand Fireworks Finale over the Sea

## License
Original hackathon project built with **Three.js** and **Vite**. All 3D geometry, textures, and synthesized audio are generated procedurally.
