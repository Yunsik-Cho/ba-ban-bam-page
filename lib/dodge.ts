export const WIDTH = 480;
export const HEIGHT = 560;
export const MAX_MS = 600000;
export const STEP_MS = 1000 / 60;
export type Keyframe = [number, number, number];
export type DodgeRecord = {
  userId: string; name: string; survivalMs: number; seed: number; keyframes: Keyframe[]; rulesVersion: number;
};
export type Hazard = { x: number; y: number; radius: number };
export type HazardPattern = { spawn: number; radius: number; x0: number; y0: number; vx: number; vy: number }[];

// 같은 시드는 어느 기기에서나 같은 장애물 순서를 만듭니다.
export function buildHazardPattern(seed: number): HazardPattern {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const pattern: HazardPattern = [];
  let spawn = 500, wave = 0;
  while (spawn <= MAX_MS) {
    const pressure = Math.min(1, spawn / 25000);
    // 매 물결에서 두 칸의 틈을 남기고 촘촘하게 내려옵니다.
    const gap = 1 + Math.floor(random() * 8);
    const direction = random() < 0.5 ? -1 : 1;
    for (let lane = 0; lane < 10; lane++) {
      if (lane === gap || lane === gap + 1) continue;
      const radius = 6 + random() * 5;
      pattern.push({ spawn: spawn + random() * 45, radius,
        x0: (lane + 0.5) * WIDTH / 10,
        y0: -radius, vx: direction * (12 + random() * 38), vy: 285 + random() * 110 + pressure * 130 });
    }
    if (wave % 2 === 0) {
      const fromLeft = random() < 0.5;
      const x0 = fromLeft ? -10 : WIDTH + 10;
      const y0 = 55 + random() * 220;
      const targetY = HEIGHT * (0.58 + random() * 0.35);
      for (let fan = -2; fan <= 2; fan++) {
        const angle = Math.atan2(targetY - y0, (WIDTH / 2) - x0) + fan * 0.12;
        const speed = 330 + random() * 75 + pressure * 100;
        pattern.push({ spawn: spawn + 55, radius: 7 + random() * 3, x0, y0,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
      }
    }
    spawn += 340 - pressure * 125 + random() * 55;
    wave++;
  }
  return pattern.sort((a, b) => a.spawn - b.spawn);
}

export function hazardsAt(pattern: HazardPattern, elapsed: number): Hazard[] {
  const hazards: Hazard[] = [];
  let low = 0, high = pattern.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (pattern[mid].spawn < elapsed - 5000) low = mid + 1; else high = mid;
  }
  for (let i = low; i < pattern.length; i++) {
    const item = pattern[i];
    if (item.spawn > elapsed) break;
    const { radius, x0, y0, vx, vy } = item;
    const age = (elapsed - item.spawn) / 1000;
    const x = x0 + vx * age, y = y0 + vy * age;
    if (x >= -radius && x <= WIDTH + radius && y >= -radius && y <= HEIGHT + radius) hazards.push({ x, y, radius });
  }
  return hazards;
}

export function makeHazards(seed: number, elapsed: number): Hazard[] {
  return hazardsAt(buildHazardPattern(seed), elapsed);
}

export function replayPosition(keys: Keyframe[], ms: number) {
  if (!keys.length) return { x: WIDTH / 2, y: HEIGHT * 0.8 };
  let low = 0, high = keys.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (keys[mid][0] <= ms) low = mid; else high = mid - 1;
  }
  const a = keys[low], b = keys[Math.min(low + 1, keys.length - 1)];
  const t = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (ms - a[0]) / (b[0] - a[0])));
  return { x: (a[1] + (b[1] - a[1]) * t) / 1000 * WIDTH, y: (a[2] + (b[2] - a[2]) * t) / 1000 * HEIGHT };
}
