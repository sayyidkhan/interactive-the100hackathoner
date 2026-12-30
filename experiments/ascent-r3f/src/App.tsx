import { useCallback, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Scene } from "./Scene";
import { pressInput, releaseInput, type MoveCode } from "./input";

type Quality = "Balanced" | "High" | "Performance";

export function App() {
  const [nearShrine, setNearShrine] = useState(false);
  const [attuned, setAttuned] = useState(false);
  const [quality, setQuality] = useState<Quality>("Balanced");
  const [helpOpen, setHelpOpen] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);

  const interact = useCallback(() => {
    if (nearShrine) setAttuned(true);
  }, [nearShrine]);

  const cycleQuality = () => {
    setQuality((current) =>
      current === "Balanced" ? "High" : current === "High" ? "Performance" : "Balanced"
    );
  };

  const focusWorld = () => {
    document.querySelector<HTMLCanvasElement>(".scene canvas")?.focus({ preventScroll: true });
    setControlsReady(true);
  };
  const pressDirection = (code: MoveCode) => {
    pressInput(code);
    setControlsReady(true);
  };
  const releaseDirection = (code: MoveCode) => releaseInput(code);
  const tapDirection = (code: MoveCode) => { pressInput(code); window.setTimeout(() => releaseInput(code), 500); };

  return (
    <main className="app-shell">
      <div className="scene" aria-label="Interactive 3D world: Skyglass Vale" onPointerDown={focusWorld}>
        <Canvas
          shadows
          dpr={quality === "High" ? [1.5, 2] : quality === "Performance" ? 1 : [1, 1.5]}
          camera={{ position: [8, 5.5, 11], fov: 47, near: 0.1, far: 240 }}
          gl={{ antialias: quality !== "Performance", powerPreference: "high-performance", preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.tabIndex = 0;
            canvas.setAttribute("role", "application");
            canvas.setAttribute("aria-label", "Skyglass Vale game world. Click, then use W A S D to move.");
            const focusCanvas = () => canvas.focus({ preventScroll: true });
            canvas.addEventListener("pointerdown", focusCanvas);
            window.setTimeout(focusCanvas, 0);
          }}
        >
          <Scene quality={quality} onShrineProximity={setNearShrine} onAttune={interact} />
        </Canvas>
      </div>

      <div className="hud" aria-label="Adventure interface">
        <div className={`play-gate ${controlsReady ? "ready" : ""}`}>
          <button type="button" onClick={focusWorld}>
            <strong>{controlsReady ? "Controls active" : "Enter world"}</strong>
            <span>{controlsReady ? "Hold WASD, arrow keys, or the movement pad" : "Click here, then use WASD or arrow keys"}</span>
          </button>
        </div>
        <header className="top-bar">
          <section className="brand-lockup" aria-label="Location">
            <span className="sigil" aria-hidden="true">✦</span>
            <div><p>WORLD III</p><h1>Skyglass Vale</h1></div>
          </section>

          <div className="compass" aria-label="Compass heading north-east">
            <span>W</span><span>N</span><i aria-hidden="true">◆</i><strong>NE</strong><span>E</span>
          </div>

          <nav className="system-actions" aria-label="World settings">
            <button type="button" className="quality" onClick={cycleQuality} aria-label={`Graphics quality: ${quality}. Activate to change.`}>
              <span className="status-dot" /> {quality}
            </button>
            <button type="button" className="icon-button" onClick={() => setHelpOpen((open) => !open)} aria-expanded={helpOpen} aria-controls="controls-panel">?</button>
          </nav>
        </header>

        <aside className="quest-card" aria-live="polite">
          <div className="eyebrow"><span>ACT I</span><i /></div>
          <h2>{attuned ? "The Vale Awakens" : "A Song in the Stone"}</h2>
          <p>{attuned ? "The Skyglass Shrine answered your call." : "Reach the ancient shrine beyond the luminous trail."}</p>
          <div className={`quest-state ${attuned ? "complete" : ""}`}>
            <span aria-hidden="true">{attuned ? "✓" : "◇"}</span>
            {attuned ? "Attunement complete" : "Attune to the Skyglass Shrine"}
          </div>
        </aside>

        <aside className="minimap" aria-label="Minimap showing the shrine to the north-east">
          <div className="map-grid" />
          <span className="map-landmark" aria-label="Shrine marker">✦</span>
          <span className="map-player" aria-label="Your position">▲</span>
          <b>N</b>
        </aside>

        {helpOpen && (
          <section id="controls-panel" className="controls-panel" aria-label="Controls">
            <div><kbd>W A S D</kbd><span>Move</span></div>
            <div><kbd>Shift</kbd><span>Sprint</span></div>
            <div><kbd>Space</kbd><span>Jump</span></div>
            <div><kbd>Drag</kbd><span>Orbit camera</span></div>
            <div><kbd>Scroll</kbd><span>Zoom</span></div>
          </section>
        )}

        <div className={`interaction-prompt ${nearShrine && !attuned ? "visible" : ""}`} aria-hidden={!nearShrine || attuned}>
          <button type="button" onClick={interact} disabled={!nearShrine || attuned}>
            <kbd>E</kbd><span><b>Attune</b><small>Skyglass Shrine</small></span>
          </button>
        </div>

        <div className="move-pad" aria-label="Movement controls">
          {(["KeyW", "KeyA", "KeyS", "KeyD"] as MoveCode[]).map((code) => (
            <button
              key={code}
              type="button"
              className={code.toLowerCase()}
              aria-label={`Move ${code === "KeyW" ? "forward" : code === "KeyS" ? "backward" : code === "KeyA" ? "left" : "right"}`}
              onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); pressDirection(code); }}
              onPointerUp={(event) => { releaseDirection(code); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
              onPointerCancel={() => releaseDirection(code)}
              onClick={() => tapDirection(code)}
            >{code.slice(-1)}</button>
          ))}
        </div>

        <div className="bottom-hud">
          <div className="vital-orb" aria-label="Health full"><span>100</span></div>
          <div className="control-hint"><kbd>WASD / ↑↓←→</kbd> Move <i /> <kbd>Shift</kbd> Sprint <i /> <kbd>Space</kbd> Jump</div>
          <div className="ability-row" aria-label="Abilities">
            <button type="button" aria-label="Windstep ability"><span>Q</span>✧</button>
            <button type="button" aria-label="Skyward pulse ability"><span>R</span>✦</button>
            <button type="button" className="primary-ability" aria-label="Elemental bloom ability"><span>F</span>❈</button>
          </div>
        </div>
      </div>
      <div className="grain" aria-hidden="true" />
    </main>
  );
}
