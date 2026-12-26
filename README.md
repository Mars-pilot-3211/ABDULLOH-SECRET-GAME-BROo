# CITY LIFE — 3D Open-World Game

A playable 3D open-world city game built with **HTML**, **CSS**, **JavaScript**, **Three.js**, and **Vite**.

## Features

- **Large 3D City**: 6×6 block metropolis with textured asphalt roads, zebra crosswalks, sidewalks, skyscrapers with lit night windows, rooftop details, 4 parks with fountains and trees, streetlamps, and animated traffic lights.
- **Playable Third-Person Character**: Articulated character with smooth walk, run, jump, and idle animations, gravity, and building collision detection.
- **Vehicles & Garage**: 5 unlockable cars (`Civic Pulse`, `V8 Dominator`, `Atlas GT`, `Apex GT-R`, `Nova Hyperion`) with custom paint swatches, spinning/steering wheels, headlights, brake lights, horn, and drift/handbrake physics.
- **AI Traffic & Police Chases**: Autonomous lane-following traffic that stops at red lights, plus police cruisers with flashing lightbars, sirens, and a 5-star wanted/escape/busted system.
- **Missions & Money System**: Rotating city missions with 3D golden beacon markers, countdown timers, distance tracker, and cash rewards (`$`) saved to your wallet to buy new cars.
- **Day & Night Cycle**: Dynamic sky dome, sun/moon orbit, stars, fog, glowing streetlamps, building windows, and car headlights, plus quick time presets in Settings.
- **Minimap & Modern UI**: Circular radar minimap showing roads, parks, garage, traffic, police, and mission beacons, paired with a live 3D flyover main menu (`PLAY`, `SETTINGS`, `ABOUT`), HUD, and Pause menu.
- **Procedural Audio**: Web Audio API sound effects (engine, horn, footsteps, jump, car door, collisions, police siren, cash/mission chimes) and toggleable synthwave background music.

## Controls

| Key | Action |
| --- | --- |
| `W`, `A`, `S`, `D` | Move / Drive |
| `SHIFT` | Run (on foot) |
| `SPACE` | Jump (on foot) / Handbrake drift (in car) |
| `E` | Enter or exit your car |
| `G` | Open City Garage |
| `H` | Honk horn (in car) |
| `M` | Toggle background music |
| `Mouse` | Camera look (click canvas or drag) |
| `ESC` | Pause menu |

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## Project Structure

```
├── index.html            # UI screens, HUD, garage, settings, about
├── package.json          # Dependencies & scripts
├── vite.config.js        # Vite configuration
└── src/
    ├── main.js           # UI event wiring & app bootstrap
    ├── style.css         # Modern glassmorphic GTA-style UI styling
    └── game/
        ├── constants.js  # Grid layout, car catalog, palettes
        ├── textures.js   # Procedural canvas textures (roads, facades, grass)
        ├── audio.js      # Web Audio API SFX & music synthesizer
        ├── sky.js        # Day/night cycle & dynamic lighting
        ├── city.js       # 3D city, parks, garage, traffic lights, collisions
        ├── character.js  # Articulated third-person character
        ├── vehicle.js    # Procedural 3D cars & driving physics
        ├── traffic.js    # AI traffic & police chase system
        ├── missions.js   # City missions & 3D beacons
        ├── minimap.js    # 2D canvas radar minimap
        └── engine.js     # Core game loop, camera, input & state manager
```
