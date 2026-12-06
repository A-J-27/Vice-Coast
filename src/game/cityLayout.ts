import type { AABB, LandmarkDef, Vec2 } from './types';

// Playable world coordinates:
// X in [-135, 135], Z in [-135, 135]
// East side (X > 76) is golden white-sand beach & shimmering turquoise ocean extending to horizon.
// Road grid:
// North-South Avenues at X = -72, -24, 24, 64 (Ocean Drive is X = 64!)
// East-West Boulevards at Z = -72, -24, 24, 72
// Road width = 14m (2 generous lanes + shoulder) so driving & chases feel fast and never cramped!

export const WORLD_HALF_SIZE = 132;
export const BEACH_START_X = 76;
export const WATER_START_X = 96;
export const ROAD_WIDTH = 14;

export const ROAD_X = [-72, -24, 24, 64] as const;
export const ROAD_Z = [-72, -24, 24, 72] as const;

export const LANDMARKS: Record<string, LandmarkDef> = {
  oceanDriveStart: {
    id: 'oceanDriveStart',
    name: 'Ocean Drive',
    x: 64,
    z: 68,
    radius: 10,
    color: '#fbbf24',
  },
  marinaDrop: {
    id: 'marinaDrop',
    name: 'Ocean Marina Pier',
    x: 64,
    z: -72,
    radius: 10,
    color: '#fbbf24',
  },
  starlightPlaza: {
    id: 'starlightPlaza',
    name: 'Starlight Plaza',
    x: 0,
    z: 0,
    radius: 18,
    color: '#38bdf8',
  },
  beachSafehouse: {
    id: 'beachSafehouse',
    name: 'Palm Cove Safehouse',
    x: 64,
    z: 24,
    radius: 9,
    color: '#34d399',
  },
  downtownTower: {
    id: 'downtownTower',
    name: 'Leonida Tower',
    x: -72,
    z: -24,
    radius: 10,
    color: '#f472b6',
  },
  harborHelipad: {
    id: 'harborHelipad',
    name: 'Sunset Helipad',
    x: -72,
    z: 72,
    radius: 10,
    color: '#fbbf24',
  },
  sunsetYacht: {
    id: 'sunsetYacht',
    name: 'Sunset Yacht Dock',
    x: 78,
    z: -72,
    radius: 10,
    color: '#fbbf24',
  },
};

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  district: string;
  color: number;
  accentColor: number;
  style: 'artdeco' | 'tower' | 'villa' | 'plaza_pavilion';
  neonStrip?: number;
  name?: string;
}

// Deterministic pastel & sunset Art Deco / Downtown Miami skyline layout
// Carefully placed strictly inside city blocks between roads so all avenues and intersections stay 100% open!
export const CITY_BUILDINGS: BuildingSpec[] = [
  // Row Z in [-62, -34] (North)
  // Block X in [-62, -34] — Downtown North Skyscrapers
  {
    id: 'b_dt_nw_1',
    x: -48,
    z: -48,
    width: 22,
    depth: 20,
    height: 46,
    district: 'Downtown Vice',
    color: 0xdce4ee,
    accentColor: 0x38bdf8,
    style: 'tower',
    neonStrip: 0x38bdf8,
    name: 'Leonida Spire',
  },
  // Block X in [-14, 14] — North Midtown Art Deco
  {
    id: 'b_mid_n_1',
    x: -4,
    z: -48,
    width: 12,
    depth: 18,
    height: 22,
    district: 'Vice Midtown',
    color: 0xf9d6c1,
    accentColor: 0xfb7185,
    style: 'artdeco',
    neonStrip: 0xff6b9d,
  },
  {
    id: 'b_mid_n_2',
    x: 9,
    z: -48,
    width: 10,
    depth: 16,
    height: 17,
    district: 'Vice Midtown',
    color: 0xfff1dc,
    accentColor: 0x2dd4bf,
    style: 'artdeco',
    neonStrip: 0x2dd4bf,
  },
  // Block X in [34, 54] — Oceanfront North Boutique Hotels
  {
    id: 'b_oc_n_1',
    x: 44,
    z: -54,
    width: 14,
    depth: 10,
    height: 18,
    district: 'Ocean Drive',
    color: 0xffd2cc,
    accentColor: 0xf43f5e,
    style: 'artdeco',
    neonStrip: 0xff5e7e,
    name: 'Hotel Cielo',
  },
  {
    id: 'b_oc_n_2',
    x: 44,
    z: -40,
    width: 14,
    depth: 10,
    height: 14,
    district: 'Ocean Drive',
    color: 0xd9f7f0,
    accentColor: 0x14b8a6,
    style: 'artdeco',
    neonStrip: 0x22d3ee,
  },

  // Row Z in [-14, 14] (Center)
  // Block X in [-62, -34] — Downtown Financial Core
  {
    id: 'b_dt_c_1',
    x: -52,
    z: -4,
    width: 14,
    depth: 18,
    height: 54,
    district: 'Downtown Vice',
    color: 0xcbd5e1,
    accentColor: 0xf59e0b,
    style: 'tower',
    neonStrip: 0xfbbf24,
    name: 'Banco Leonida',
  },
  {
    id: 'b_dt_c_2',
    x: -38,
    z: 4,
    width: 10,
    depth: 14,
    height: 34,
    district: 'Downtown Vice',
    color: 0xe2e8f0,
    accentColor: 0x60a5fa,
    style: 'tower',
    neonStrip: 0x38bdf8,
  },
  // Block X in [-14, 14] — Starlight Plaza (OPEN courtyard for Mission 2 with only a sleek central fountain monument!)
  {
    id: 'b_plaza_center',
    x: 0,
    z: 0,
    width: 6,
    depth: 6,
    height: 5,
    district: 'Starlight Plaza',
    color: 0xfef3c7,
    accentColor: 0x2dd4bf,
    style: 'plaza_pavilion',
    neonStrip: 0xfbbf24,
    name: 'Starlight Monument',
  },
  // Block X in [34, 54] — Ocean Drive Iconic Pastel Strip
  {
    id: 'b_oc_c_1',
    x: 44,
    z: -6,
    width: 14,
    depth: 11,
    height: 20,
    district: 'Ocean Drive',
    color: 0xffd6e0,
    accentColor: 0xec4899,
    style: 'artdeco',
    neonStrip: 0xf472b6,
    name: 'Colony Palms',
  },
  {
    id: 'b_oc_c_2',
    x: 44,
    z: 8,
    width: 14,
    depth: 10,
    height: 15,
    district: 'Ocean Drive',
    color: 0xfff3d6,
    accentColor: 0xf97316,
    style: 'artdeco',
    neonStrip: 0xfb923c,
    name: 'Suncrest Club',
  },

  // Row Z in [34, 62] (South)
  // Block X in [-62, -34] — South Harbor District
  {
    id: 'b_hb_s_1',
    x: -48,
    z: 48,
    width: 20,
    depth: 18,
    height: 28,
    district: 'South Harbor',
    color: 0xdbeafe,
    accentColor: 0x3b82f6,
    style: 'tower',
    neonStrip: 0x60a5fa,
  },
  // Block X in [-14, 14] — Palm Grove Villas
  {
    id: 'b_vg_s_1',
    x: -6,
    z: 48,
    width: 11,
    depth: 16,
    height: 13,
    district: 'Palm Grove',
    color: 0xfef0d8,
    accentColor: 0xf59e0b,
    style: 'villa',
  },
  {
    id: 'b_vg_s_2',
    x: 8,
    z: 48,
    width: 11,
    depth: 16,
    height: 16,
    district: 'Palm Grove',
    color: 0xe6f8f5,
    accentColor: 0x10b981,
    style: 'artdeco',
    neonStrip: 0x34d399,
  },
  // Block X in [34, 54] — South Oceanfront Resort
  {
    id: 'b_oc_s_1',
    x: 44,
    z: 42,
    width: 14,
    depth: 11,
    height: 22,
    district: 'Ocean Drive',
    color: 0xffe4d6,
    accentColor: 0xf43f5e,
    style: 'artdeco',
    neonStrip: 0xfb7185,
    name: 'Miramar Grand',
  },
  {
    id: 'b_oc_s_2',
    x: 44,
    z: 56,
    width: 14,
    depth: 10,
    height: 14,
    district: 'Ocean Drive',
    color: 0xfff8eb,
    accentColor: 0x06b6d4,
    style: 'villa',
    neonStrip: 0x22d3ee,
  },

  // West Skyline Backdrop Blocks (X in [-112, -84]) — adds rich urban depth without enclosing walls
  {
    id: 'b_west_1',
    x: -96,
    z: -48,
    width: 18,
    depth: 22,
    height: 44,
    district: 'West Skyline',
    color: 0xcfdbe8,
    accentColor: 0x38bdf8,
    style: 'tower',
  },
  {
    id: 'b_west_2',
    x: -96,
    z: 0,
    width: 18,
    depth: 22,
    height: 60,
    district: 'West Skyline',
    color: 0xdfe7f2,
    accentColor: 0xf472b6,
    style: 'tower',
    neonStrip: 0xf472b6,
    name: 'Vice Crown Tower',
  },
  {
    id: 'b_west_3',
    x: -96,
    z: 48,
    width: 18,
    depth: 20,
    height: 36,
    district: 'West Skyline',
    color: 0xe6dfd7,
    accentColor: 0xf59e0b,
    style: 'artdeco',
  },

  // North Skyline Strip (Z in [-106, -86])
  {
    id: 'b_north_1',
    x: -48,
    z: -94,
    width: 22,
    depth: 14,
    height: 38,
    district: 'North Bay',
    color: 0xd8e2ed,
    accentColor: 0x22d3ee,
    style: 'tower',
  },
  {
    id: 'b_north_2',
    x: 0,
    z: -94,
    width: 22,
    depth: 14,
    height: 26,
    district: 'North Bay',
    color: 0xffe4d6,
    accentColor: 0xfb7185,
    style: 'artdeco',
  },
  // South Coastal Condos (Z in [86, 106])
  {
    id: 'b_south_1',
    x: -24,
    z: 94,
    width: 20,
    depth: 14,
    height: 28,
    district: 'South Keys',
    color: 0xfee5d5,
    accentColor: 0xf97316,
    style: 'artdeco',
  },
  {
    id: 'b_south_2',
    x: 24,
    z: 94,
    width: 20,
    depth: 14,
    height: 24,
    district: 'South Keys',
    color: 0xdff7f2,
    accentColor: 0x14b8a6,
    style: 'artdeco',
  },
];

export const CITY_COLLIDERS: AABB[] = CITY_BUILDINGS.map((b) => ({
  id: b.id,
  minX: b.x - b.width / 2,
  maxX: b.x + b.width / 2,
  minZ: b.z - b.depth / 2,
  maxZ: b.z + b.depth / 2,
  height: b.height,
  kind: 'building',
  district: b.district,
  color: b.color,
  accentColor: b.accentColor,
  name: b.name,
}));

export interface ParkedCarSpot {
  id: string;
  name: string;
  x: number;
  z: number;
  heading: number;
  color: number;
  accentColor: number;
  style: 'supercar' | 'muscle' | 'suv' | 'sedan';
}

export const PARKED_CARS: ParkedCarSpot[] = [
  {
    id: 'car_hero',
    name: 'Banshee GT',
    x: 64,
    z: 62,
    heading: Math.PI, // Facing north (-Z) straight up Ocean Drive toward the skyline & Mission 1!
    color: 0xff3b5c,
    accentColor: 0xffd166,
    style: 'supercar',
  },
  {
    id: 'car_marina_gt',
    name: 'Cheetah Sunset',
    x: 56,
    z: -62,
    heading: Math.PI * 0.5,
    color: 0xffb703,
    accentColor: 0x1e293b,
    style: 'supercar',
  },
  {
    id: 'car_plaza_muscle',
    name: 'Sabre Turbo',
    x: 16,
    z: 16,
    heading: -Math.PI * 0.5,
    color: 0x06b6d4,
    accentColor: 0xffffff,
    style: 'muscle',
  },
  {
    id: 'car_downtown_suv',
    name: 'Cavalcade RS',
    x: -64,
    z: -16,
    heading: 0,
    color: 0x1e293b,
    accentColor: 0xf59e0b,
    style: 'suv',
  },
  {
    id: 'car_harbor_muscle',
    name: 'Dominator V8',
    x: -64,
    z: 64,
    heading: Math.PI * 0.5,
    color: 0x8b5cf6,
    accentColor: 0xfde047,
    style: 'muscle',
  },
];

export interface TrafficLane {
  axis: 'x' | 'z';
  coord: number; // fixed x (if axis='z') or fixed z (if axis='x')
  dir: 1 | -1;
  min: number;
  max: number;
}

export const TRAFFIC_LANES: TrafficLane[] = [
  { axis: 'z', coord: 67.5, dir: -1, min: -92, max: 88 },
  { axis: 'z', coord: 60.5, dir: 1, min: -92, max: 88 },
  { axis: 'z', coord: 27.5, dir: -1, min: -92, max: 88 },
  { axis: 'z', coord: 20.5, dir: 1, min: -92, max: 88 },
  { axis: 'z', coord: -20.5, dir: -1, min: -92, max: 88 },
  { axis: 'z', coord: -27.5, dir: 1, min: -92, max: 88 },
  { axis: 'x', coord: -20.5, dir: 1, min: -84, max: 66 },
  { axis: 'x', coord: -27.5, dir: -1, min: -84, max: 66 },
  { axis: 'x', coord: 27.5, dir: 1, min: -84, max: 66 },
  { axis: 'x', coord: 20.5, dir: -1, min: -84, max: 66 },
  { axis: 'x', coord: -68.5, dir: 1, min: -84, max: 66 },
  { axis: 'x', coord: 75.5, dir: -1, min: -84, max: 66 },
];

export function isOnRoad(x: number, z: number): boolean {
  const half = ROAD_WIDTH / 2 + 1;
  for (const rx of ROAD_X) {
    if (Math.abs(x - rx) <= half && z >= -86 && z <= 86) return true;
  }
  for (const rz of ROAD_Z) {
    if (Math.abs(z - rz) <= half && x >= -86 && x <= 74) return true;
  }
  return false;
}

export function getDistrictName(x: number, z: number): string {
  if (x >= BEACH_START_X - 4) return 'Vice Beach';
  if (x >= 30) return 'Ocean Drive';
  if (x >= -18 && x <= 18 && z >= -18 && z <= 18) return 'Starlight Plaza';
  if (x <= -32 && z <= 20) return 'Downtown Vice';
  if (x <= -32 && z > 20) return 'South Harbor';
  if (z < -30) return 'North Bay';
  return 'Palm Grove';
}

export function generatePalmPositions(): Vec2[] {
  const palms: Vec2[] = [];
  // Iconic Ocean Drive boardwalk palm row!
  for (let z = -84; z <= 84; z += 11) {
    if (Math.abs(z - -72) < 6 || Math.abs(z - -24) < 6 || Math.abs(z - 24) < 6 || Math.abs(z - 72) < 6) {
      continue;
    }
    palms.push({ x: 74.5, z });
    palms.push({ x: 85.5 + ((Math.abs(z) * 7) % 5), z: z + 3 });
  }
  // Starlight Plaza perimeter palms
  const plazaCorners: Vec2[] = [
    { x: -13, z: -13 },
    { x: 13, z: -13 },
    { x: -13, z: 13 },
    { x: 13, z: 13 },
    { x: 0, z: -14 },
    { x: 0, z: 14 },
  ];
  palms.push(...plazaCorners);

  // Avenue median / sidewalk palms on key boulevards
  for (const rx of [-72, -24, 24]) {
    for (let z = -60; z <= 60; z += 24) {
      if (Math.abs(z) === 24) continue;
      palms.push({ x: rx + 9.2, z: z + 7 });
      palms.push({ x: rx - 9.2, z: z - 7 });
    }
  }
  return palms;
}

export function generateLampPositions(): Array<{ x: number; z: number; rotY: number }> {
  const lamps: Array<{ x: number; z: number; rotY: number }> = [];
  for (let z = -72; z <= 72; z += 24) {
    lamps.push({ x: 55.5, z: z + 9, rotY: Math.PI / 2 });
    lamps.push({ x: 72.5, z: z - 9, rotY: -Math.PI / 2 });
  }
  for (let x = -72; x <= 24; x += 48) {
    lamps.push({ x: x + 9, z: -15.5, rotY: Math.PI });
    lamps.push({ x: x - 9, z: 15.5, rotY: 0 });
  }
  return lamps;
}

export function resolveCircleWorldCollision(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[] = CITY_COLLIDERS
): { x: number; z: number; collided: boolean; normalX: number; normalZ: number } {
  let outX = x;
  let outZ = z;
  let collided = false;
  let normalX = 0;
  let normalZ = 0;

  // Natural ocean shoreline & outer highway perimeter bounds
  const minX = -108 + radius;
  const maxX = WATER_START_X - 2 - radius; // Stops at shallow shoreline foam, never drops into void!
  const minZ = -108 + radius;
  const maxZ = 108 - radius;

  if (outX < minX) {
    outX = minX;
    collided = true;
    normalX = 1;
  } else if (outX > maxX) {
    outX = maxX;
    collided = true;
    normalX = -1;
  }
  if (outZ < minZ) {
    outZ = minZ;
    collided = true;
    normalZ = 1;
  } else if (outZ > maxZ) {
    outZ = maxZ;
    collided = true;
    normalZ = -1;
  }

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const closestX = Math.max(c.minX, Math.min(outX, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(outZ, c.maxZ));
    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        outX += nx * push;
        outZ += nz * push;
        normalX = nx;
        normalZ = nz;
      } else {
        // Center is inside AABB; push out along shortest axis
        const dLeft = Math.abs(outX - c.minX);
        const dRight = Math.abs(c.maxX - outX);
        const dTop = Math.abs(outZ - c.minZ);
        const dBottom = Math.abs(c.maxZ - outZ);
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dLeft) {
          outX = c.minX - radius;
          normalX = -1;
        } else if (m === dRight) {
          outX = c.maxX + radius;
          normalX = 1;
        } else if (m === dTop) {
          outZ = c.minZ - radius;
          normalZ = -1;
        } else {
          outZ = c.maxZ + radius;
          normalZ = 1;
        }
      }
    }
  }

  return { x: outX, z: outZ, collided, normalX, normalZ };
}
