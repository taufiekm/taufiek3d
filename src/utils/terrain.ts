// Shared deterministic terrain height & island boundary logic used by
// island geometry, zone placement, props, and rover physics.

export const ISLAND_SCALE = 1.48;
export const HEIGHT_SCALE = 1.25;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Compute organic floating island outer radius for a given polar angle
export function getIslandRadiusAtAngle(theta: number): number {
  const lobe1 = Math.cos(theta * 3 + 0.4) * 2.1;
  const lobe2 = Math.sin(theta * 4 - 0.8) * 1.4;
  const lobe3 = Math.cos(theta * 2 + 1.5) * 1.8;
  // Slightly wider horizontally, elongated slightly toward back (studio) & front (landing)
  const ellipseBoost = Math.abs(Math.cos(theta)) * 2.2 + Math.abs(Math.sin(theta)) * 0.9;
  return (23.2 + ellipseBoost + lobe1 + lobe2 + lobe3 * 0.7) * ISLAND_SCALE;
}

// Smoothly elevated plateaus matching the top-down diorama map:
// - Main lower plains (Landing, Compass Hub, Trading, Booking): y = 0
// - Upper-left Airfield plateau: y = 1.5 * HEIGHT_SCALE
// - Upper-center Constellation Observatory ridge: y = 2.8 * HEIGHT_SCALE
// - Top-peak Designer Studio Basecamp: y = 4.5 * HEIGHT_SCALE
export function getTerrainHeight(x: number, z: number): number {
  const nx = x / ISLAND_SCALE;
  const nz = z / ISLAND_SCALE;

  // Multi-frequency natural desert swells (gentle slope so craters stay slit-free, flat on pads)
  const ripple =
    Math.sin(nx * 0.22 + 0.3) * Math.cos(nz * 0.20 - 0.2) * 0.14 +
    Math.sin((nx * 0.85 + nz * 0.65) * 0.16 + 1.1) * 0.065 +
    Math.cos((nx * 0.7 - nz * 0.9) * 0.28 - 0.5) * 0.035;

  // Airfield plateau (upper-left)
  const airDist = Math.hypot((nx + 13.2) / 9.2, (nz + 10.8) / 7.8);
  const airPlateau = (1 - smoothstep(0.68, 1.05, airDist)) * 1.5;

  // Observatory ridge (upper-center)
  const obsDist = Math.hypot((nx - 0.5) / 7.8, (nz + 7.8) / 6.8);
  const obsPlateau = (1 - smoothstep(0.64, 1.04, obsDist)) * 2.8;

  // Designer Studio peak (top-back)
  const studioDist = Math.hypot((nx - 4.8) / 7.6, (nz + 18.5) / 6.6);
  const studioPlateau = (1 - smoothstep(0.55, 1.0, studioDist)) * 4.5;

  // Base flat pads so architecture & rover stay crisp and level
  const arrivalFlat = 1 - smoothstep(2.8, 5.2, Math.hypot(nx - 0, nz - 17.5));
  const hubFlat = 1 - smoothstep(3.8, 6.2, Math.hypot(nx - 0, nz - 6.2));
  const tradingFlat = 1 - smoothstep(4.2, 7.0, Math.hypot(nx + 15.8, nz - 5.2));
  const bookingFlat = 1 - smoothstep(4.5, 7.4, Math.hypot(nx - 15.5, nz - 3.2));

  const flatMask = Math.max(arrivalFlat, hubFlat, tradingFlat, bookingFlat);
  const baseElevation = Math.max(airPlateau, obsPlateau, studioPlateau);

  // Ramp gently between Compass Plaza and Observatory/Airfield/Studio
  return (
    (baseElevation + ripple * (1 - Math.min(1, flatMask + (baseElevation > 0.2 ? 0.85 : 0)))) *
    HEIGHT_SCALE
  );
}

// Keep the rover comfortably inside the floating island surface and out of cliff drops
export function clampToIsland(x: number, z: number): [number, number] {
  const theta = Math.atan2(z, x);
  const maxR = getIslandRadiusAtAngle(theta) - 3.6 * ISLAND_SCALE;
  const dist = Math.hypot(x, z);
  if (dist > maxR && dist > 0.001) {
    const scale = maxR / dist;
    return [x * scale, z * scale];
  }
  return [x, z];
}

// Soft rock cluster obstacles (only inner perimeter walls, leaving generous driving lanes)
const SOFT_OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: -12.5 * ISLAND_SCALE, z: 14.5 * ISLAND_SCALE, r: 3.1 * 1.28 },
  { x: 12.8 * ISLAND_SCALE, z: 13.8 * ISLAND_SCALE, r: 3.1 * 1.28 },
  { x: 18.8 * ISLAND_SCALE, z: -8.5 * ISLAND_SCALE, r: 3.4 * 1.28 },
  { x: -21.5 * ISLAND_SCALE, z: -1.8 * ISLAND_SCALE, r: 2.8 * 1.28 },
  { x: 22.8 * ISLAND_SCALE, z: 1.5 * ISLAND_SCALE, r: 2.6 * 1.28 },
];

export function resolveSoftObstacles(x: number, z: number): [number, number] {
  let nx = x;
  let nz = z;
  for (const obs of SOFT_OBSTACLES) {
    const dx = nx - obs.x;
    const dz = nz - obs.z;
    const dist = Math.hypot(dx, dz);
    if (dist < obs.r && dist > 0.001) {
      const push = obs.r / dist;
      nx = obs.x + dx * push;
      nz = obs.z + dz * push;
    }
  }
  return clampToIsland(nx, nz);
}
