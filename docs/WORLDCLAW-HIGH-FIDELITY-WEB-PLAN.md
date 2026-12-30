# WorldClaw → high-fidelity web world plan

## Decision

Build a **browser-native, stylised vertical slice** first. Keep the existing site and legacy worlds intact; migrate only `/worlds/ascent` into a React Three Fiber runtime with an asset pipeline built for streamed GLB scenes.

Use Unreal Pixel Streaming only if the product requires near-console rendering across ordinary client hardware and can support per-session GPU infrastructure.

## WorldClaw audit — 25 August 2026

The public [WorldClaw project page](https://tencent-hunyuan.github.io/Hunyuan3D-WorldClaw/#results) and its [source repository](https://github.com/Tencent-Hunyuan/Hunyuan3D-WorldClaw) currently expose the project-page application and rendered result media. Scraping the deployed bundle found:

- seasonal world renders: `worldclaw-spring.webp`, `summer`, `autumn`, `winter`;
- result plates under `assets/cases`, plus layout and view image paths;
- no public `.glb`, `.gltf`, `.fbx`, or `.obj` world exports;
- no public runtime/weights in that repository and no `LICENSE` file in its root.

The WorldClaw paper describes editable instance-level assets, but the public page media is not a web-game asset pack. Treat those images as reference-only until Tencent publishes explicit output rights and mesh exports.

## What “Genshin-level” can mean on the web

### Browser-native target — recommended

This can deliver a premium, anime-styled explorable world at 60 FPS on capable desktop hardware and a quality-adaptive 30 FPS mobile mode. It will not equal the full scale, content volume, or rendering budget of a multi-year native game.

Stack:

- **React + React Three Fiber** for a maintainable scene/UI boundary.
- **Three.js WebGPU renderer**, with its WebGL 2 fallback, as a progressive enhancement path.
- **Rapier** for character physics, terrain collision, triggers, and traversal.
- **HTML/React HUD** for map, quests, dialogue, inventory, and menus; do not put product UI into WebGL.
- **glTF 2.0** assets with Meshopt or Draco geometry compression, KTX2/Basis textures, LOD tiers, and GPU instancing for foliage/rocks.
- Baked global illumination/lightmaps, a small number of dynamic shadow casters, time-of-day, wind shaders, water, fog, bloom, ambient occlusion, and colour grading.

Three.js supports Draco, Meshopt, KTX2/Basis, GPU-instancing and modern PBR extensions through `GLTFLoader`. React Three Fiber documents cached loading, instancing, LOD, and progressive/nested asset loading. These are the core controls that stop a rich scene becoming a slow browser demo.

### Pixel-streamed target — closest to literal console quality

Author the world in Unreal Engine 5, then publish it through Unreal Pixel Streaming. The browser receives an interactive WebRTC video stream while Unreal renders on a GPU server. Epic documents keyboard, mouse, touch, gamepad, XR, and custom HTML5 UI support.

Trade-offs: GPU cost per concurrent player, signalling/SFU infrastructure, latency, observability, and video-compression artefacts under poor network conditions. Use this for a premium scheduled experience, not an open viral site.

## Asset gate

The framework migration is not the blocker. Real assets are.

1. Obtain WorldClaw-exported meshes and explicit commercial output rights **or** choose a licensed stylised GLB environment pack.
2. Define one 120–180m playable biome, not an open world.
3. Export each asset as high / medium / low GLB, with material textures in KTX2 and collision meshes kept separate.
4. Add a manifest: byte budget, draw-call budget, texture resolution, LOD distances, collision class, and licence source for every asset.
5. Measure low/mid/high device profiles before adding more scenery.

## First vertical slice

- One player character with idle, run, sprint, jump, glide, and interaction animations.
- One landscape made from a terrain material blend, water, cliffs, grass/flower instancing, and 3–5 distinctive structures.
- One quest loop: approach landmark → interaction/dialogue → reward/UI state → unlock next path.
- Premium HUD: minimap, objective, interaction prompt, dialogue card, settings/performance selector.
- Loading flow: immediate low-detail terrain, then near-player high-detail props, then distant detail.

## Sources

- [WorldClaw project page](https://tencent-hunyuan.github.io/Hunyuan3D-WorldClaw/#results)
- [WorldClaw project-page source](https://github.com/Tencent-Hunyuan/Hunyuan3D-WorldClaw)
- [WorldClaw paper](https://arxiv.org/abs/2608.05248)
- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
- [Three.js WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html)
- [React Three Fiber: scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- [Rapier JavaScript getting started](https://rapier.rs/docs/user_guides/javascript/getting_started/)
- [Unreal Pixel Streaming](https://dev.epicgames.com/documentation/unreal-engine/pixel-streaming-in-unreal-engine)
