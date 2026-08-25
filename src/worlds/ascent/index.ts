import * as THREE from "three";
import type { WorldDefinition } from "../../engine/world";
import { createWorldRuntime } from "../../engine/runtime";
import { bindInput } from "../../systems/input";
import { createPlayer, updatePlayerRig } from "../../world/characters";
import { bindLookControls, initializeGameplayCamera, updateGameplayCamera } from "../../world/camera/gameplay";
import { type PlayerMotion, updatePlayerMovement } from "../../world/player/movement";
import { WORLDCLAW_SEASONS, WORLDCLAW_SOURCE_URL } from "./content";

const WORLD_LIMIT = 34;

type ExpeditionLandmark = {
  title: string;
  detail: string;
  position: THREE.Vector3;
};

/**
 * A walkable, standalone Three.js interpretation of the WorldClaw visual
 * language. Published WorldClaw media is used as an in-world reference plate;
 * the terrain itself is real-time geometry so it can be explored by a player.
 */
export const ASCENT_WORLD: WorldDefinition = {
  id: "ascent",
  name: "WorldClaw Expedition",
  description: "A walkable WorldClaw-inspired open-world terrain study.",
  routes: [{ path: "/worlds/ascent", mode: "explore" }],
  mount(root) {
    mountWorldClawExpedition(root);
  }
};

function mountWorldClawExpedition(root: HTMLElement): void {
  root.className = "worldclaw-expedition";
  root.dataset.world = "ascent";
  root.dataset.worldMode = "explore";
  injectExpeditionStyles();

  const runtime = createWorldRuntime(root, {
    background: "#d5b29f",
    fog: { color: "#d5b29f", near: 25, far: 88 },
    camera: { fov: 43, far: 150 },
    exposure: 1.08,
    environmentIntensity: 0.42
  });
  const { scene, camera, renderer } = runtime;
  renderer.shadowMap.enabled = true;

  scene.add(new THREE.HemisphereLight("#ffe8d1", "#5e5549", 2.1));
  const sun = new THREE.DirectionalLight("#fff0ce", 2.5);
  sun.position.set(-22, 31, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  scene.add(sun);

  const terrain = createTerrain();
  scene.add(terrain.mesh);
  createPaths(scene, terrain.heightAt);
  createWorldClawTerrainDetails(scene, terrain.heightAt);

  const landmarks = createLandmarks(scene, terrain.heightAt);
  createReferencePlate(scene, terrain.heightAt);
  const player = createPlayer();
  player.position.set(1, terrain.heightAt(1, 8), 8);
  player.userData.walkMultiplier = 1.05;
  player.userData.sprintMultiplier = 1.1;
  scene.add(player);
  initializeGameplayCamera(camera, player.position);

  const inputBinding = bindInput();
  const look = bindLookControls(renderer.domElement);
  const motion: PlayerMotion = {
    verticalVelocity: 0,
    grounded: true,
    facingAngle: Math.PI,
    walkTime: 0,
    velocity: new THREE.Vector3(),
    speed: 0
  };

  const hud = createExpeditionHud(root);
  let nearby: ExpeditionLandmark | null = null;
  let cardOpen = false;
  hud.close.addEventListener("click", () => {
    cardOpen = false;
    hud.card.classList.remove("open");
  });
  window.addEventListener("pagehide", () => {
    inputBinding.dispose();
    runtime.dispose();
  }, { once: true });

  runtime.start(({ delta, elapsed }) => {
    nearby = findNearestLandmark(player.position, landmarks);
    hud.prompt.textContent = nearby
      ? `Press E to inspect · ${nearby.title}`
      : "Follow the glowing paths to discover terrain regions";

    if (inputBinding.state.inspectRequested) {
      inputBinding.state.inspectRequested = false;
      if (nearby) {
        cardOpen = !cardOpen;
        hud.card.classList.toggle("open", cardOpen);
        hud.cardTitle.textContent = nearby.title;
        hud.cardDetail.textContent = nearby.detail;
      }
    }

    if (!cardOpen) {
      updatePlayerMovement(
        player,
        motion,
        inputBinding.state,
        delta,
        [],
        camera,
        updatePlayerRig,
        terrain.heightAt,
        WORLD_LIMIT
      );
    } else {
      updatePlayerRig(player, motion.walkTime, false);
    }
    updateGameplayCamera(camera, player.position, look, delta);
    updateWorldMotion(scene, elapsed);
  });
}

function createTerrain(): { mesh: THREE.Mesh; heightAt: (x: number, z: number) => number } {
  const heightAt = (x: number, z: number) => terrainHeight(x, z);
  const geometry = new THREE.PlaneGeometry(WORLD_LIMIT * 2, WORLD_LIMIT * 2, 112, 112);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors: number[] = [];
  const color = new THREE.Color();
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const y = heightAt(x, z);
    positions.setY(index, y);
    const highland = THREE.MathUtils.smoothstep(y, 1.4, 7.2);
    color.set("#87b05d").lerp(new THREE.Color("#cfba8a"), highland * 0.52);
    color.lerp(new THREE.Color("#d8c7b5"), THREE.MathUtils.smoothstep(y, 6.2, 10.5) * 0.72);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "worldclaw-continuous-height-field";
  mesh.receiveShadow = true;
  return { mesh, heightAt };
}

function terrainHeight(x: number, z: number): number {
  const swell = Math.sin(x * 0.24) * 0.23 + Math.cos(z * 0.2) * 0.19 + Math.sin((x + z) * 0.18) * 0.16;
  const northRidge = bell(x + 4, z + 27, 20, 15) * 8.8;
  const eastRidge = bell(x - 27, z + 6, 12, 27) * 5.4;
  const westRidge = bell(x + 30, z - 7, 13, 25) * 4.5;
  const centralRise = bell(x + 2, z + 8, 17, 15) * 1.15;
  const pond = bell(x - 9, z - 8, 8, 6) * -0.76;
  return Math.max(-0.2, swell + northRidge + eastRidge + westRidge + centralRise + pond);
}

function bell(x: number, z: number, width: number, depth: number): number {
  return Math.exp(-((x * x) / width + (z * z) / depth));
}

function createPaths(scene: THREE.Scene, heightAt: (x: number, z: number) => number): void {
  const pathMaterial = new THREE.MeshStandardMaterial({ color: "#e3bd85", roughness: 0.95 });
  const addPath = (points: Array<[number, number]>, width: number) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z) + 0.075, z)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, width, 7, false), pathMaterial);
    mesh.name = "worldclaw-exploration-path";
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  addPath([[1, 9], [3, 3], [-1, -4], [-9, -8], [-17, -13]], 0.46);
  addPath([[3, 3], [10, 0], [15, 5], [22, 11]], 0.39);
  addPath([[-1, -4], [-2, -13], [2, -20], [9, -24]], 0.34);
  addPath([[3, 3], [-4, 10], [-6, 17], [-5, 24]], 0.36);
}

function createWorldClawTerrainDetails(scene: THREE.Scene, heightAt: (x: number, z: number) => number): void {
  const random = seededRandom(31);
  const trunk = new THREE.MeshStandardMaterial({ color: "#6b4936", roughness: 1 });
  const leafMaterials = ["#7eaa58", "#96be68", "#d9929a"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const rockMaterial = new THREE.MeshStandardMaterial({ color: "#8a7969", roughness: 0.98 });

  for (let index = 0; index < 135; index += 1) {
    const x = random() * 62 - 31;
    const z = random() * 57 - 27;
    if (Math.abs(x) < 7 && z > -14 && z < 12) continue;
    const y = heightAt(x, z);
    const scale = 0.55 + random() * 0.8;
    const tree = new THREE.Group();
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.15 * scale, 1.2 * scale, 6), trunk);
    treeTrunk.position.y = 0.6 * scale;
    treeTrunk.castShadow = true;
    tree.add(treeTrunk);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.75 * scale, 1.75 * scale, 7), leafMaterials[index % leafMaterials.length]);
    canopy.position.y = 1.7 * scale;
    canopy.castShadow = true;
    tree.add(canopy);
    tree.position.set(x, y, z);
    tree.rotation.y = random() * Math.PI;
    tree.name = "worldclaw-regional-foliage";
    scene.add(tree);
  }

  for (let index = 0; index < 80; index += 1) {
    const x = random() * 60 - 30;
    const z = random() * 56 - 27;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + random() * 0.35, 0), rockMaterial);
    rock.position.set(x, heightAt(x, z) + 0.12, z);
    rock.scale.y = 0.55 + random() * 0.5;
    rock.rotation.set(random(), random(), random());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  createPond(scene, heightAt);
  createCabin(scene, -15.5, -12.7, heightAt, "#d87858");
  createCabin(scene, 18, 8, heightAt, "#e7b36f");
  createCabin(scene, -5, 20, heightAt, "#bd6b70");
}

function createPond(scene: THREE.Scene, heightAt: (x: number, z: number) => number): void {
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(4.1, 42),
    new THREE.MeshStandardMaterial({ color: "#78b5c3", roughness: 0.32, metalness: 0.08, transparent: true, opacity: 0.88 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-9, heightAt(-9, -8) + 0.08, -8);
  water.name = "worldclaw-valley-water";
  scene.add(water);
}

function createCabin(scene: THREE.Scene, x: number, z: number, heightAt: (x: number, z: number) => number, roofColor: string): void {
  const cabin = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 1.75), new THREE.MeshStandardMaterial({ color: "#f1dbc0", roughness: 0.9 }));
  wall.position.y = 0.78;
  wall.castShadow = true;
  wall.receiveShadow = true;
  cabin.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.24, 4), new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.83 }));
  roof.position.y = 2.15;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  cabin.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.76, 0.05), new THREE.MeshStandardMaterial({ color: "#6d4d3b", roughness: 0.9 }));
  door.position.set(0, 0.45, 0.9);
  cabin.add(door);
  cabin.position.set(x, heightAt(x, z), z);
  cabin.rotation.y = Math.atan2(x, z) * 0.45;
  cabin.name = "worldclaw-terrain-cabin";
  scene.add(cabin);
}

function createLandmarks(scene: THREE.Scene, heightAt: (x: number, z: number) => number): ExpeditionLandmark[] {
  const landmarks: ExpeditionLandmark[] = [
    { title: "Global terrain field", detail: "A continuous height field lays down the shared terrain structure before local regions receive more detail.", position: new THREE.Vector3(2.8, 0, 2.7) },
    { title: "Valley composition", detail: "A local region can carry its own water, vegetation, cabin, and object arrangement while still belonging to one coherent world.", position: new THREE.Vector3(-15.5, 0, -12.7) },
    { title: "Ridge observatory", detail: "The highland region is a prompt for future object reconstruction and render-guided refinement—not a disconnected scene.", position: new THREE.Vector3(-5, 0, 20) }
  ];
  const coreMaterial = new THREE.MeshStandardMaterial({ color: "#ef7f68", emissive: "#8e2e36", emissiveIntensity: 0.35, roughness: 0.45 });
  landmarks.forEach((landmark, index) => {
    landmark.position.y = heightAt(landmark.position.x, landmark.position.z);
    const group = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 0.25, 8), new THREE.MeshStandardMaterial({ color: "#dac6a6", roughness: 0.87 }));
    plinth.position.y = 0.125;
    plinth.receiveShadow = true;
    group.add(plinth);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(index === 0 ? 0.8 : 0.52, 0), coreMaterial.clone());
    crystal.position.y = index === 0 ? 1.15 : 0.78;
    crystal.scale.y = index === 0 ? 1.7 : 1.25;
    crystal.castShadow = true;
    crystal.name = "worldclaw-landmark-crystal";
    group.add(crystal);
    group.position.copy(landmark.position);
    group.name = `worldclaw-marker:${landmark.title}`;
    scene.add(group);
    addLabel(scene, landmark.title.toUpperCase(), landmark.position.clone().add(new THREE.Vector3(0, 2.7, 0)));
  });
  return landmarks;
}

function createReferencePlate(scene: THREE.Scene, heightAt: (x: number, z: number) => number): void {
  const position = new THREE.Vector3(27, heightAt(27, -2) + 4, -2);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(7.3, 4.6, 0.22), new THREE.MeshStandardMaterial({ color: "#302d2a", roughness: 0.72 }));
  frame.position.copy(position);
  frame.lookAt(0, position.y, 0);
  scene.add(frame);
  const loader = new THREE.TextureLoader();
  loader.load(WORLDCLAW_SEASONS[0].image, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.1), new THREE.MeshBasicMaterial({ map: texture }));
    plate.position.copy(position);
    plate.position.add(new THREE.Vector3(-0.07, 0, -0.13));
    plate.lookAt(0, position.y, 0);
    scene.add(plate);
  });
  addLabel(scene, "PUBLISHED WORLDCLAW REFERENCE", position.clone().add(new THREE.Vector3(0, 2.65, 0)));
}

function addLabel(scene: THREE.Scene, text: string, position: THREE.Vector3): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(31, 29, 27, 0.82)";
  context.fillRect(0, 18, canvas.width, 92);
  context.strokeStyle = "rgba(239, 127, 104, 0.9)";
  context.lineWidth = 4;
  context.strokeRect(2, 20, canvas.width - 4, 88);
  context.fillStyle = "#fff5e7";
  context.font = "700 42px system-ui";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.position.copy(position);
  sprite.scale.set(6.2, 0.78, 1);
  scene.add(sprite);
}

function findNearestLandmark(position: THREE.Vector3, landmarks: ExpeditionLandmark[]): ExpeditionLandmark | null {
  let nearest: ExpeditionLandmark | null = null;
  let nearestDistance = 3.4;
  for (const landmark of landmarks) {
    const distance = position.distanceTo(landmark.position);
    if (distance < nearestDistance) {
      nearest = landmark;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function updateWorldMotion(scene: THREE.Scene, elapsed: number): void {
  scene.traverse((object) => {
    if (object.name === "worldclaw-landmark-crystal") object.rotation.y = elapsed * 0.75;
    if (object.name === "worldclaw-valley-water" && object instanceof THREE.Mesh) object.rotation.z = Math.sin(elapsed * 0.18) * 0.035;
  });
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createExpeditionHud(root: HTMLElement): {
  prompt: HTMLElement;
  card: HTMLElement;
  cardTitle: HTMLElement;
  cardDetail: HTMLElement;
  close: HTMLButtonElement;
} {
  const hud = document.createElement("section");
  hud.className = "worldclaw-expedition-hud";
  hud.innerHTML = `
    <header><span>03 · WorldClaw Expedition</span><strong>Terrain study</strong></header>
    <div class="worldclaw-expedition-intro"><p>Walk the generated terrain.</p><small>Global field → regional compositions → inspectable landmarks.</small></div>
    <p class="worldclaw-expedition-prompt" aria-live="polite">Follow the glowing paths to discover terrain regions</p>
    <footer><kbd>WASD</kbd> move <kbd>Shift</kbd> sprint <kbd>Space</kbd> jump <kbd>E</kbd> inspect <span>drag</span> orbit <span>scroll</span> zoom</footer>
    <article class="worldclaw-expedition-card" aria-live="polite"><button type="button" aria-label="Close inspection">×</button><span>Terrain note</span><h2></h2><p></p><a href="${WORLDCLAW_SOURCE_URL}" target="_blank" rel="noreferrer">View WorldClaw research ↗</a></article>
  `;
  root.appendChild(hud);
  return {
    prompt: hud.querySelector<HTMLElement>(".worldclaw-expedition-prompt")!,
    card: hud.querySelector<HTMLElement>(".worldclaw-expedition-card")!,
    cardTitle: hud.querySelector<HTMLElement>(".worldclaw-expedition-card h2")!,
    cardDetail: hud.querySelector<HTMLElement>(".worldclaw-expedition-card p")!,
    close: hud.querySelector<HTMLButtonElement>(".worldclaw-expedition-card button")!
  };
}

function injectExpeditionStyles(): void {
  if (document.getElementById("worldclaw-expedition-styles")) return;
  const style = document.createElement("style");
  style.id = "worldclaw-expedition-styles";
  style.textContent = `
    .worldclaw-expedition{position:relative;width:100%;height:100%;overflow:hidden;background:#d5b29f}.worldclaw-expedition canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}.worldclaw-expedition canvas:active{cursor:grabbing}
    .worldclaw-expedition-hud{position:absolute;inset:0;z-index:2;pointer-events:none;color:#fff7e9;font-family:Inter,ui-sans-serif,system-ui,sans-serif}.worldclaw-expedition-hud header{position:absolute;top:22px;left:24px;display:grid;gap:4px}.worldclaw-expedition-hud header span{color:#ef9a82;font:800 10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase}.worldclaw-expedition-hud header strong{font-size:23px;letter-spacing:-.06em}.worldclaw-expedition-intro{position:absolute;top:22px;right:24px;width:250px;padding-left:15px;border-left:2px solid #ef7f68;text-shadow:0 2px 15px rgba(29,25,21,.72)}.worldclaw-expedition-intro p{margin:0 0 5px;font:italic 20px/1.1 Georgia,serif}.worldclaw-expedition-intro small{color:#f0ded1;font:12px/1.4 Georgia,serif}.worldclaw-expedition-prompt{position:absolute;bottom:71px;left:50%;max-width:calc(100vw - 40px);margin:0;padding:9px 13px;transform:translateX(-50%);border:1px solid rgba(255,239,218,.36);background:rgba(31,28,25,.58);box-shadow:0 8px 24px rgba(28,24,20,.18);font:12px/1.2 Georgia,serif;backdrop-filter:blur(10px)}.worldclaw-expedition-hud footer{position:absolute;bottom:20px;left:24px;color:#faebd9;font-size:11px;text-shadow:0 1px 6px #332a25}.worldclaw-expedition-hud kbd{padding:2px 4px;border:1px solid rgba(255,237,218,.45);border-radius:3px;background:rgba(40,34,29,.5);font:700 10px ui-monospace,SFMono-Regular,Menlo,monospace}.worldclaw-expedition-hud footer span{color:#e9a48e;font-weight:700}.worldclaw-expedition-card{position:absolute;right:24px;bottom:76px;display:none;width:min(340px,calc(100vw - 48px));padding:22px;box-sizing:border-box;border:1px solid rgba(255,231,208,.46);background:rgba(30,28,25,.88);box-shadow:0 20px 50px rgba(17,14,12,.3);pointer-events:auto;backdrop-filter:blur(16px)}.worldclaw-expedition-card.open{display:block}.worldclaw-expedition-card button{position:absolute;top:8px;right:10px;border:0;background:transparent;color:#fff5e8;font-size:24px;cursor:pointer}.worldclaw-expedition-card span{color:#ef9279;font:800 10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase}.worldclaw-expedition-card h2{margin:9px 0 10px;font-size:25px;letter-spacing:-.055em}.worldclaw-expedition-card p{margin:0;color:#ddd1c2;font:16px/1.45 Georgia,serif}.worldclaw-expedition-card a{display:inline-block;margin-top:17px;color:#ffb29c;font-size:12px;font-weight:800;text-decoration:none}
    @media(max-width:720px){.worldclaw-expedition-hud header{top:16px;left:16px}.worldclaw-expedition-intro{display:none}.worldclaw-expedition-hud footer{right:16px;bottom:14px;left:16px;font-size:9px}.worldclaw-expedition-prompt{bottom:56px;font-size:11px}.worldclaw-expedition-card{right:16px;bottom:68px;width:calc(100vw - 32px)}}
  `;
  document.head.appendChild(style);
}
