# Spherical Planet FPS

A WebGL 3D first-person game with spherical planet gravity mechanics similar to Super Mario Galaxy.

## Features

- First-person perspective on a spherical planet
- Gravity-based movement system
- WASD movement controls
- Mouse aiming
- Crosshair reticle
- Compass UI
- Gold collectible boxes scattered on planet surface

## Configuration

Game attributes are stored in JSON configuration files:

- `config/planetConfig.json` - Planet properties (radius, color, gravity, gold boxes)
- `config/playerConfig.json` - Player properties (speed, camera settings, sensitivity)

## Running the Game

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Open browser and click to start playing

## Controls

- **Click** - Capture mouse (pointer lock)
- **WASD** - Move around planet surface
- **Mouse** - Look around
- **ESC** - Release mouse

## Project Structure

```
/config
  planetConfig.json - Planet attributes
  playerConfig.json - Player attributes
/src
  Planet.js - Planet class with sphere geometry and gold boxes
  Player.js - Player class with first-person controls
  main.js - Game initialization and loop
index.html - Entry point
```
