const WORLDCLAW_ASSET_ROOT = "https://tencent-hunyuan.github.io/Hunyuan3D-WorldClaw/assets";

export type WorldClawSeason = {
  id: "spring" | "summer" | "autumn" | "winter";
  name: string;
  descriptor: string;
  accent: string;
  canvas: string;
  image: string;
};

export const WORLDCLAW_SEASONS: readonly WorldClawSeason[] = [
  { id: "spring", name: "Spring", descriptor: "Blossom valley", accent: "#c85c78", canvas: "#f4eee9", image: `${WORLDCLAW_ASSET_ROOT}/worldclaw-spring.webp` },
  { id: "summer", name: "Summer", descriptor: "Sunlit coast", accent: "#2b7a57", canvas: "#eef1e8", image: `${WORLDCLAW_ASSET_ROOT}/worldclaw-summer.webp` },
  { id: "autumn", name: "Autumn", descriptor: "Harvest highlands", accent: "#b5552f", canvas: "#f1e9df", image: `${WORLDCLAW_ASSET_ROOT}/worldclaw-autumn.webp` },
  { id: "winter", name: "Winter", descriptor: "Arctic outpost", accent: "#527da0", canvas: "#edf0f1", image: `${WORLDCLAW_ASSET_ROOT}/worldclaw-winter.webp` }
] as const;

export const WORLDCLAW_CASES = [
  { image: `${WORLDCLAW_ASSET_ROOT}/cases/case0_plain_small.jpg`, label: "Plain" },
  { image: `${WORLDCLAW_ASSET_ROOT}/cases/case2_dunes_small.jpg`, label: "Dunes" },
  { image: `${WORLDCLAW_ASSET_ROOT}/cases/case3_island_small.jpg`, label: "Island" },
  { image: `${WORLDCLAW_ASSET_ROOT}/cases/case6_volcano_large.jpg`, label: "Volcano" },
  { image: `${WORLDCLAW_ASSET_ROOT}/cases/case9_valley_large.jpg`, label: "Valley" }
] as const;

export const WORLDCLAW_SOURCE_URL = "https://tencent-hunyuan.github.io/Hunyuan3D-WorldClaw/#results";
