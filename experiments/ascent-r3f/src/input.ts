export type MoveCode = "KeyW" | "KeyA" | "KeyS" | "KeyD" | "ShiftLeft" | "ShiftRight" | "Space" | "KeyE";

export const inputState: Record<MoveCode, boolean> = {
  KeyW: false,
  KeyA: false,
  KeyS: false,
  KeyD: false,
  ShiftLeft: false,
  ShiftRight: false,
  Space: false,
  KeyE: false,
};

const supported = new Set<MoveCode>(Object.keys(inputState) as MoveCode[]);
const pressedAt: Partial<Record<MoveCode, number>> = {};
const releaseTimers: Partial<Record<MoveCode, number>> = {};
const MINIMUM_TAP_MS = 120;

export function normalizeMoveCode(event: KeyboardEvent): MoveCode | null {
  const fallback: Record<string, MoveCode> = {
    w: "KeyW", a: "KeyA", s: "KeyS", d: "KeyD",
    W: "KeyW", A: "KeyA", S: "KeyS", D: "KeyD",
    ArrowUp: "KeyW", ArrowLeft: "KeyA", ArrowDown: "KeyS", ArrowRight: "KeyD",
    Shift: "ShiftLeft", " ": "Space", e: "KeyE", E: "KeyE",
  };
  const code = (supported.has(event.code as MoveCode) ? event.code : fallback[event.key]) as MoveCode | undefined;
  return code ?? null;
}

export function releaseAllInputs() {
  Object.values(releaseTimers).forEach((timer) => window.clearTimeout(timer));
  (Object.keys(inputState) as MoveCode[]).forEach((code) => { inputState[code] = false; });
}

export function pressInput(code: MoveCode) {
  if (releaseTimers[code]) window.clearTimeout(releaseTimers[code]);
  if (!inputState[code]) pressedAt[code] = performance.now();
  inputState[code] = true;
}

export function releaseInput(code: MoveCode) {
  const remaining = Math.max(0, MINIMUM_TAP_MS - (performance.now() - (pressedAt[code] ?? 0)));
  releaseTimers[code] = window.setTimeout(() => { inputState[code] = false; }, remaining);
}
