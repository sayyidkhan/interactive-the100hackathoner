import * as pc from "playcanvas";
import "./styles.css";
import "./controls.css";

type Quality = "Balanced" | "High" | "Performance";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing #app root");

root.innerHTML = `
  <div class="world-shell">
    <canvas id="world" tabindex="0" aria-label="Interactive 3D world: Aurelia Reach"></canvas>
    <section class="hud" aria-label="Adventure interface">
      <div class="play-gate"><button type="button"><strong>Enter world</strong><span>Click here, then use WASD or arrow keys</span></button></div>
      <header class="top-bar">
        <div class="brand-lockup"><span class="sigil" aria-hidden="true">✧</span><div><p>WORLD III · PLAYCANVAS</p><h1>Aurelia Reach</h1></div></div>
        <div class="compass" aria-label="Compass heading north"><span>W</span><span>NW</span><i>◆</i><strong>N</strong><span>NE</span><span>E</span></div>
        <nav class="system-actions" aria-label="World settings"><button class="quality" type="button"><span></span>Balanced</button><button class="help" type="button" aria-label="Toggle controls" aria-expanded="false">?</button></nav>
      </header>
      <aside class="quest-card" aria-live="polite"><div class="eyebrow"><span>PROLOGUE</span><i></i></div><h2>The Light Beyond</h2><p>Follow the sunlit causeway and awaken the sanctuary.</p><div class="quest-state"><span>◇</span><b>Reach the Aurelia Sanctuary</b></div></aside>
      <aside class="minimap" aria-label="Minimap showing the sanctuary to the north"><div class="map-grid"></div><span class="map-landmark">✦</span><span class="map-player">▲</span><b>N</b></aside>
      <section class="controls" aria-label="Controls"><div><kbd>W A S D</kbd><span>Move</span></div><div><kbd>Shift</kbd><span>Sprint</span></div><div><kbd>Space</kbd><span>Jump</span></div><div><kbd>Drag</kbd><span>Orbit</span></div><div><kbd>Scroll</kbd><span>Zoom</span></div></section>
      <div class="interaction"><button type="button"><kbd>E</kbd><span><b>Commune</b><small>Aurelia Sanctuary</small></span></button></div>
      <div class="move-pad" aria-label="Movement controls"><button class="keyw" type="button" data-code="KeyW" aria-label="Move forward">W</button><button class="keya" type="button" data-code="KeyA" aria-label="Move left">A</button><button class="keys" type="button" data-code="KeyS" aria-label="Move backward">S</button><button class="keyd" type="button" data-code="KeyD" aria-label="Move right">D</button></div>
      <div class="bottom-hud"><div class="health"><span>100</span></div><p><kbd>WASD / ↑↓←→</kbd> Move <i></i> <kbd>Shift</kbd> Sprint <i></i> <kbd>Space</kbd> Jump</p><div class="abilities"><button aria-label="Wind ability"><span>Q</span>♢</button><button aria-label="Light ability"><span>R</span>✦</button><button class="primary" aria-label="Bloom ability"><span>F</span>❈</button></div></div>
    </section>
    <div class="grain" aria-hidden="true"></div>
  </div>
`;

const canvas = root.querySelector<HTMLCanvasElement>("#world")!;
const worldShell = root.querySelector<HTMLElement>(".world-shell")!;
const playGate = root.querySelector<HTMLElement>(".play-gate")!;
const playGateButton = playGate.querySelector<HTMLButtonElement>("button")!;
const activateControls = () => {
  canvas.focus({ preventScroll: true });
  worldShell.classList.add("controls-ready");
  playGateButton.querySelector("strong")!.textContent = "Controls active";
  playGateButton.querySelector("span")!.textContent = "Hold WASD, arrow keys, or the movement pad";
};
playGateButton.addEventListener("click", activateControls);
const app = new pc.Application(canvas, {
  mouse: new pc.Mouse(canvas),
  touch: new pc.TouchDevice(canvas),
  graphicsDeviceOptions: { antialias: true, alpha: false, powerPreference: "high-performance" }
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.scene.ambientLight = new pc.Color(0.46, 0.57, 0.56);
app.scene.exposure = 1.18;
app.start();

const materials = {
  grass: material("#477f58", { roughness: 0.92 }),
  grassLight: material("#78a968", { roughness: 0.92 }),
  path: material("#e2c885", { roughness: 0.82, emissive: "#604b1b" }),
  rock: material("#7d776d", { roughness: 0.98 }),
  trunk: material("#5d4636", { roughness: 0.96 }),
  leaves: material("#2f765b", { roughness: 0.88 }),
  leavesGold: material("#9fbd62", { roughness: 0.88 }),
  stone: material("#d9d4c4", { roughness: 0.62 }),
  gold: material("#edc96d", { roughness: 0.26, metalness: 0.62, emissive: "#8b5f12" }),
  water: material("#3c9eb3", { roughness: 0.2, metalness: 0.1, opacity: 0.82 }),
  skin: material("#e4af8b", { roughness: 0.72 }),
  costume: material("#315994", { roughness: 0.5 }),
  costumeLight: material("#efe8d5", { roughness: 0.73 }),
  hair: material("#173146", { roughness: 0.54 }),
  glow: material("#a8f6ff", { roughness: 0.12, emissive: "#58e9ff" })
};

const camera = entity("camera");
camera.addComponent("camera", { clearColor: new pc.Color(0.47, 0.74, 0.78), farClip: 180, fov: 48 });
camera.camera!.gammaCorrection = pc.GAMMA_SRGB;
camera.camera!.toneMapping = pc.TONEMAP_ACES;
app.root.addChild(camera);

const sunlight = entity("sun");
sunlight.addComponent("light", { type: "directional", color: new pc.Color(1, 0.88, 0.68), intensity: 2.4, castShadows: true, shadowResolution: 2048, shadowBias: 0.2 });
sunlight.setLocalEulerAngles(48, -34, 0);
app.root.addChild(sunlight);

const fill = entity("sky-fill");
fill.addComponent("light", { type: "directional", color: new pc.Color(0.54, 0.8, 1), intensity: 0.55, castShadows: false });
fill.setLocalEulerAngles(-55, 130, 0);
app.root.addChild(fill);

const world = entity("Aurelia Reach");
app.root.addChild(world);
primitive(world, "ground", "cylinder", [0, -0.32, -7], [42, 0.5, 42], materials.grass, true);
primitive(world, "water", "plane", [0, -0.48, 0], [180, 1, 180], materials.water, false);
createHills(world);
createPath(world);
createForest(world, 115);
createRocks(world, 68);
createSanctuary(world);
createClouds(world);

const player = createPlayer();
player.setPosition(0, 0.05, 6);
world.addChild(player);

const shrinePosition = new pc.Vec3(0, 0, -24);
const mapPlayer = root.querySelector<HTMLElement>(".map-player")!;
const interaction = root.querySelector<HTMLElement>(".interaction")!;
const interactionButton = interaction.querySelector<HTMLButtonElement>("button")!;
const questCard = root.querySelector<HTMLElement>(".quest-card")!;
let attuned = false;
let verticalVelocity = 0;
let grounded = true;
let yaw = 24;
let pitch = 24;
let distance = 10.5;
let dragging = false;
let pointerX = 0;
let pointerY = 0;
let quality: Quality = "Balanced";
const heldKeys = new Set<string>();
const pressedKeys = new Set<string>();
const pressedAt = new Map<string, number>();
const releaseTimers = new Map<string, number>();
const minimumTapMs = 120;

function pressKey(code: string) {
  const timer = releaseTimers.get(code);
  if (timer) window.clearTimeout(timer);
  if (!heldKeys.has(code)) pressedAt.set(code, performance.now());
  heldKeys.add(code);
}

function releaseKey(code: string) {
  const remaining = Math.max(0, minimumTapMs - (performance.now() - (pressedAt.get(code) ?? 0)));
  releaseTimers.set(code, window.setTimeout(() => heldKeys.delete(code), remaining));
}

function normalizeKey(event: KeyboardEvent) {
  const fallback: Record<string, string> = { w: "KeyW", W: "KeyW", a: "KeyA", A: "KeyA", s: "KeyS", S: "KeyS", d: "KeyD", D: "KeyD", ArrowUp: "KeyW", ArrowLeft: "KeyA", ArrowDown: "KeyS", ArrowRight: "KeyD", Shift: "ShiftLeft", " ": "Space", e: "KeyE", E: "KeyE" };
  return ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "Space", "KeyE"].includes(event.code) ? event.code : fallback[event.key];
}

function updateKeyboard(pressed: boolean) {
  return (event: KeyboardEvent) => {
    const code = normalizeKey(event);
    if (!code) return;
    worldShell.classList.add("controls-ready");
    if (pressed && !heldKeys.has(code)) pressedKeys.add(code);
    pressed ? pressKey(code) : releaseKey(code);
    event.preventDefault();
  };
}

const releaseInputs = () => {
  releaseTimers.forEach((timer) => window.clearTimeout(timer));
  releaseTimers.clear();
  heldKeys.clear();
  pressedKeys.clear();
};
window.addEventListener("keydown", updateKeyboard(true), { capture: true });
window.addEventListener("keyup", updateKeyboard(false), { capture: true });
window.addEventListener("blur", releaseInputs);
document.addEventListener("visibilitychange", releaseInputs);

root.querySelectorAll<HTMLButtonElement>(".move-pad button").forEach((button) => {
  const code = button.dataset.code!;
  const press = (event: PointerEvent) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pressKey(code);
    worldShell.classList.add("controls-ready");
  };
  const release = (event: PointerEvent) => {
    releaseKey(code);
    if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("click", () => {
    pressKey(code);
    window.setTimeout(() => releaseKey(code), 500);
  });
});

const qualityButton = root.querySelector<HTMLButtonElement>(".quality")!;
qualityButton.addEventListener("click", () => {
  quality = quality === "Balanced" ? "High" : quality === "High" ? "Performance" : "Balanced";
  qualityButton.lastChild!.textContent = quality;
  app.setCanvasResolution(quality === "Performance" ? pc.RESOLUTION_FIXED : pc.RESOLUTION_AUTO, quality === "Performance" ? 0.75 : 1);
  sunlight.light!.shadowResolution = quality === "High" ? 2048 : 1024;
});

const helpButton = root.querySelector<HTMLButtonElement>(".help")!;
const controls = root.querySelector<HTMLElement>(".controls")!;
helpButton.addEventListener("click", () => {
  const open = controls.classList.toggle("open");
  helpButton.setAttribute("aria-expanded", String(open));
});
interactionButton.addEventListener("click", attune);

canvas.addEventListener("pointerdown", (event) => {
  activateControls();
  dragging = true;
  pointerX = event.clientX;
  pointerY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  yaw -= (event.clientX - pointerX) * 0.22;
  pitch = pc.math.clamp(pitch + (event.clientY - pointerY) * 0.16, 9, 58);
  pointerX = event.clientX;
  pointerY = event.clientY;
});
canvas.addEventListener("pointerup", (event) => {
  dragging = false;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
});
canvas.addEventListener("pointercancel", () => { dragging = false; });
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  distance = pc.math.clamp(distance + event.deltaY * 0.012, 5.5, 16);
}, { passive: false });

app.on("update", (dt: number) => {
  const currentPosition = player.getPosition();
  const position = new pc.Vec3(currentPosition.x, currentPosition.y, currentPosition.z);
  const forward = camera.forward.clone();
  forward.y = 0;
  forward.normalize();
  const right = camera.right.clone();
  right.y = 0;
  right.normalize();
  const movement = new pc.Vec3();
  if (heldKeys.has("KeyW")) movement.add(forward);
  if (heldKeys.has("KeyS")) movement.sub(forward);
  if (heldKeys.has("KeyD")) movement.add(right);
  if (heldKeys.has("KeyA")) movement.sub(right);
  if (movement.lengthSq() > 0.001) {
    movement.normalize();
    const sprint = heldKeys.has("ShiftLeft") || heldKeys.has("ShiftRight");
    movement.mulScalar((sprint ? 8.2 : 5.2) * dt);
    position.add(movement);
    const angle = Math.atan2(movement.x, movement.z) * pc.math.RAD_TO_DEG;
    player.setLocalEulerAngles(0, angle, 0);
  }
  if (grounded && pressedKeys.has("Space")) {
    verticalVelocity = 7.4;
    grounded = false;
  }
  verticalVelocity -= 19 * dt;
  position.y += verticalVelocity * dt;
  if (position.y <= 0.05) {
    position.y = 0.05;
    verticalVelocity = 0;
    grounded = true;
  }
  const flatDistance = Math.hypot(position.x, position.z + 7);
  if (flatDistance > 38) {
    const scale = 38 / flatDistance;
    position.x *= scale;
    position.z = (position.z + 7) * scale - 7;
  }
  player.setPosition(position);
  root.dataset.playerPosition = `${position.x.toFixed(2)},${position.y.toFixed(2)},${position.z.toFixed(2)}`;

  const target = position.clone().add(new pc.Vec3(0, 1.35, 0));
  const yawRad = yaw * pc.math.DEG_TO_RAD;
  const pitchRad = pitch * pc.math.DEG_TO_RAD;
  camera.setPosition(
    target.x + Math.sin(yawRad) * Math.cos(pitchRad) * distance,
    target.y + Math.sin(pitchRad) * distance,
    target.z + Math.cos(yawRad) * Math.cos(pitchRad) * distance
  );
  camera.lookAt(target);

  const near = flatDistanceBetween(position, shrinePosition) < 4.5;
  interaction.classList.toggle("visible", near && !attuned);
  if (near && !attuned && pressedKeys.has("KeyE")) attune();
  mapPlayer.style.transform = `translate(${pc.math.clamp(position.x * 0.95, -31, 31)}px, ${pc.math.clamp((position.z - 6) * 0.75, -31, 31)}px) rotate(${yaw}deg)`;

  const sanctuaryCore = app.root.findByName("sanctuary-core");
  sanctuaryCore?.rotateLocal(0, 38 * dt, 0);
  const water = app.root.findByName("water");
  if (water) water.setLocalEulerAngles(0, 0, Math.sin(performance.now() * 0.00025) * 0.3);
  pressedKeys.clear();
});

window.addEventListener("resize", () => app.resizeCanvas());

function attune() {
  if (attuned) return;
  attuned = true;
  interaction.classList.remove("visible");
  questCard.querySelector("h2")!.textContent = "Dawn Over Aurelia";
  questCard.querySelector("p")!.textContent = "The sanctuary answered. A new path has opened.";
  const state = questCard.querySelector<HTMLElement>(".quest-state")!;
  state.classList.add("complete");
  state.innerHTML = "<span>✓</span><b>Sanctuary awakened</b>";
}

function entity(name: string) {
  return new pc.Entity(name);
}

function material(hex: string, options: { roughness?: number; metalness?: number; opacity?: number; emissive?: string } = {}) {
  const result = new pc.StandardMaterial();
  result.diffuse = new pc.Color().fromString(hex);
  result.gloss = 1 - (options.roughness ?? 0.75);
  result.metalness = options.metalness ?? 0;
  if (options.emissive) {
    result.emissive = new pc.Color().fromString(options.emissive);
    result.emissiveIntensity = 1.8;
  }
  if (options.opacity !== undefined) {
    result.opacity = options.opacity;
    result.blendType = pc.BLEND_NORMAL;
    result.depthWrite = false;
  }
  result.update();
  return result;
}

function primitive(parent: pc.Entity, name: string, type: "box" | "sphere" | "cylinder" | "cone" | "capsule" | "plane", position: [number, number, number], scale: [number, number, number], mat: pc.StandardMaterial, castShadows = true) {
  const item = entity(name);
  item.addComponent("render", { type, material: mat, castShadows, receiveShadows: true });
  item.setLocalPosition(...position);
  item.setLocalScale(...scale);
  parent.addChild(item);
  return item;
}

function createPlayer() {
  const group = entity("player");
  primitive(group, "torso", "capsule", [0, 1.05, 0], [0.72, 0.88, 0.52], materials.costume);
  primitive(group, "cape", "cone", [0, 1.12, 0.28], [0.56, 1.1, 0.46], materials.costumeLight, false).setLocalEulerAngles(0, 0, 180);
  primitive(group, "head", "sphere", [0, 1.72, 0], [0.62, 0.62, 0.62], materials.skin);
  primitive(group, "hair", "sphere", [0, 1.87, 0.03], [0.66, 0.42, 0.67], materials.hair);
  primitive(group, "left-leg", "capsule", [-0.18, 0.42, 0], [0.21, 0.56, 0.21], materials.hair);
  primitive(group, "right-leg", "capsule", [0.18, 0.42, 0], [0.21, 0.56, 0.21], materials.hair);
  primitive(group, "wisp", "sphere", [-0.62, 1.28, 0], [0.13, 0.13, 0.13], materials.glow, false);
  return group;
}

function createPath(parent: pc.Entity) {
  const points: Array<[number, number]> = [[0, 6], [2, 1], [-1, -5], [2, -12], [0, -19], [0, -23]];
  for (let index = 0; index < points.length - 1; index += 1) {
    const [x1, z1] = points[index];
    const [x2, z2] = points[index + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segment = primitive(parent, `causeway-${index}`, "box", [(x1 + x2) / 2, 0.03, (z1 + z2) / 2], [1.75, 0.09, Math.hypot(dx, dz)], materials.path, false);
    segment.setLocalEulerAngles(0, Math.atan2(dx, dz) * pc.math.RAD_TO_DEG, 0);
  }
}

function createHills(parent: pc.Entity) {
  const hills: Array<[number, number, number, number, number, number]> = [[-32,-7,-13,17,11,15],[30,-8,-17,17,12,16],[-26,-8,24,19,12,17],[29,-10,24,20,14,18],[-3,-13,-47,26,17,19]];
  hills.forEach(([x,y,z,sx,sy,sz], index) => primitive(parent, `hill-${index}`, "sphere", [x,y,z], [sx,sy,sz], index % 2 ? materials.grass : materials.grassLight, false));
}

function createForest(parent: pc.Entity, count: number) {
  for (let index = 0; index < count; index += 1) {
    const angle = seeded(index, 2) * Math.PI * 2;
    const radius = 9 + seeded(index, 3) * 31;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 6;
    if (Math.abs(x) < 5 && z < 8 && z > -30) continue;
    const scale = 0.62 + seeded(index, 4) * 1.15;
    const tree = entity(`tree-${index}`);
    tree.setLocalPosition(x, 0, z);
    primitive(tree, "trunk", "cylinder", [0, 0.65 * scale, 0], [0.24 * scale, 1.3 * scale, 0.24 * scale], materials.trunk);
    primitive(tree, "crown", "cone", [0, 2.05 * scale, 0], [1.12 * scale, 2.45 * scale, 1.12 * scale], index % 5 === 0 ? materials.leavesGold : materials.leaves);
    parent.addChild(tree);
  }
}

function createRocks(parent: pc.Entity, count: number) {
  for (let index = 0; index < count; index += 1) {
    const angle = seeded(index, 8) * Math.PI * 2;
    const radius = 7 + seeded(index, 9) * 32;
    const scale = 0.2 + seeded(index, 10) * 0.52;
    const rock = primitive(parent, `rock-${index}`, "sphere", [Math.cos(angle)*radius, scale*.45, Math.sin(angle)*radius-6], [scale, scale*.55, scale*.82], materials.rock);
    rock.setLocalEulerAngles(seeded(index,11)*40, seeded(index,12)*180, 0);
  }
}

function createSanctuary(parent: pc.Entity) {
  const shrine = entity("sanctuary");
  shrine.setLocalPosition(0, 0, -24);
  primitive(shrine, "sanctuary-base", "cylinder", [0, .24, 0], [3.6, .48, 3.6], materials.stone);
  [-1,1].forEach((side) => {
    primitive(shrine, `pillar-${side}`, "cylinder", [side*2.25, 1.85, 0], [.32, 3.5, .32], materials.stone);
    const arm = primitive(shrine, `arm-${side}`, "box", [side*1.55, 3.35, 0], [1.4,.3,.7], materials.stone);
    arm.setLocalEulerAngles(0,0,side*12);
  });
  primitive(shrine, "sanctuary-core", "sphere", [0, 2.3, 0], [1, 1, 1], materials.glow);
  const light = entity("sanctuary-light");
  light.addComponent("light", { type: "omni", color: new pc.Color(.4,.92,1), intensity: 3.6, range: 14, castShadows: false });
  light.setLocalPosition(0, 2.3, 0);
  shrine.addChild(light);
  parent.addChild(shrine);
}

function createClouds(parent: pc.Entity) {
  const cloudMaterial = material("#ecfff8", { roughness: 1, opacity: .56 });
  [[-28,14,-46,6],[27,17,-42,7],[-25,16,15,5],[31,18,8,7]].forEach(([x,y,z,scale], index) => {
    const cloud = entity(`cloud-${index}`);
    cloud.setLocalPosition(x,y,z);
    [[-.6,0,.7],[0,.2,1],[.65,0,.65]].forEach(([cx,cy,cs], part) => primitive(cloud, `cloud-part-${part}`, "sphere", [cx,cy,0], [cs*scale*.8,cs*scale*.34,cs*scale*.45], cloudMaterial, false));
    parent.addChild(cloud);
  });
}

function seeded(index: number, salt: number) {
  const value = Math.sin(index * 91.771 + salt * 47.13) * 43758.5453;
  return value - Math.floor(value);
}

function flatDistanceBetween(a: pc.Vec3, b: pc.Vec3) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
