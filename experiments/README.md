# Ascent engine comparison

Two standalone, Vercel-compatible Vite prototypes implement the same premium anime-fantasy brief with original procedural geometry.

## React Three Fiber

```bash
cd experiments/ascent-r3f
npm install
npm run dev
```

Open <http://127.0.0.1:5176/>.

Strengths: React-native state/UI composition, declarative scene graph, Drei ecosystem, compact source, straightforward post-processing and future GLB component generation.

## PlayCanvas

```bash
cd experiments/ascent-playcanvas
npm install
npm run dev
```

Open <http://127.0.0.1:5177/>.

Strengths: game-engine style APIs, direct runtime control, smaller dependency surface for this prototype, strong web-first rendering foundation.

## Shared controls

- `WASD`: move
- arrow keys: move
- on-screen `W/A/S/D` pad: click/tap or hold to move
- `Shift`: sprint
- `Space`: jump
- drag: orbit camera
- scroll: zoom
- `E`: interact at the glowing sanctuary

If the page has just opened, click the 3D world once to give it keyboard focus. Both prototypes also capture WASD at the window level and preserve very short key taps, so movement remains reliable inside embedded browsers.

Both demos provide quality switching, quest UI, minimap, controls help, landmark interaction, responsive layout, visible keyboard focus, and reduced-motion handling. No third-party art assets are bundled.
