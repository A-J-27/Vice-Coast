import type { MissionDef, MissionRuntime, MissionTarget, Vec2 } from './types';

export const STORY_MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Sunset Delivery',
    subtitle: 'Ocean Drive Sprint',
    brief: 'Drive straight up Ocean Drive through the golden checkpoints to Marina Pier.',
    reward: 15000,
    timeLimit: 75,
    startWanted: 0,
    kind: 'race',
    targets: [
      { id: 'm1_c1', x: 64, z: 18, radius: 9, label: 'Ocean Drive Gate 1', kind: 'checkpoint' },
      { id: 'm1_c2', x: 64, z: -26, radius: 9, label: 'Ocean Drive Gate 2', kind: 'checkpoint' },
    ],
    dropoff: {
      id: 'm1_drop',
      x: 64,
      z: -72,
      radius: 10,
      label: 'Ocean Marina Drop',
      kind: 'dropoff',
    },
  },
  {
    id: 2,
    title: 'Neon Plaza Heist',
    subtitle: 'Grab the 3 Vault Cases',
    brief: 'Collect all 3 glowing cases in Starlight Plaza, then deliver to Palm Cove Safehouse.',
    reward: 25000,
    timeLimit: 95,
    startWanted: 1,
    kind: 'heist',
    targets: [
      { id: 'm2_p1', x: -10, z: -10, radius: 6.5, label: 'North Vault Case', kind: 'pickup' },
      { id: 'm2_p2', x: 10, z: -10, radius: 6.5, label: 'East Vault Case', kind: 'pickup' },
      { id: 'm2_p3', x: 0, z: 12, radius: 6.5, label: 'South Vault Case', kind: 'pickup' },
    ],
    dropoff: {
      id: 'm2_drop',
      x: 64,
      z: 24,
      radius: 10,
      label: 'Palm Cove Safehouse',
      kind: 'dropoff',
    },
  },
  {
    id: 3,
    title: 'Vice Street Takedown',
    subtitle: 'Wreck 3 Rival Cars',
    brief: 'Ram the 3 marked Syndicate Muscle Cars at high speed (use Shift Nitro!) to take them out.',
    reward: 35000,
    timeLimit: 110,
    startWanted: 2,
    kind: 'takedown',
    targets: [],
    spawnRivals: 3,
  },
  {
    id: 4,
    title: 'Hot Pursuit Escape',
    subtitle: 'Shake the Police',
    brief: 'Hit all 4 escape checkpoints across Vice Coast and reach the Sunset Helipad.',
    reward: 45000,
    timeLimit: 100,
    startWanted: 3,
    kind: 'escape',
    targets: [
      { id: 'm4_c1', x: 24, z: -24, radius: 9.5, label: 'Midtown Escape Gate', kind: 'checkpoint' },
      { id: 'm4_c2', x: -24, z: -72, radius: 9.5, label: 'North Bay Gate', kind: 'checkpoint' },
      { id: 'm4_c3', x: -72, z: -24, radius: 9.5, label: 'Downtown Avenue Gate', kind: 'checkpoint' },
      { id: 'm4_c4', x: -24, z: 24, radius: 9.5, label: 'Palm Grove Gate', kind: 'checkpoint' },
    ],
    dropoff: {
      id: 'm4_drop',
      x: -72,
      z: 72,
      radius: 11,
      label: 'Sunset Helipad',
      kind: 'dropoff',
    },
  },
  {
    id: 5,
    title: 'The Leonida Score',
    subtitle: 'Final Heist & Yacht Escape',
    brief: 'Grab the Golden Vault Key at Downtown Tower, then race to the Sunset Yacht Dock!',
    reward: 100000,
    timeLimit: 115,
    startWanted: 4,
    kind: 'finale',
    targets: [
      { id: 'm5_k1', x: -72, z: -24, radius: 8.5, label: 'Golden Vault Key', kind: 'pickup' },
      { id: 'm5_c2', x: 24, z: -72, radius: 9.5, label: 'Coastal Causeway', kind: 'checkpoint' },
    ],
    dropoff: {
      id: 'm5_drop',
      x: 78,
      z: -72,
      radius: 11,
      label: 'Sunset Yacht Escape',
      kind: 'dropoff',
    },
    spawnRivals: 2,
  },
];

export function createMissionRuntime(missionIndex: number): MissionRuntime {
  const clamped = Math.max(0, Math.min(STORY_MISSIONS.length - 1, missionIndex));
  const mission = STORY_MISSIONS[clamped];
  const targets: MissionTarget[] = mission.targets.map((t) => ({
    ...t,
    collected: false,
  }));
  const dropoff: MissionTarget | null = mission.dropoff
    ? { ...mission.dropoff, collected: false }
    : null;
  const rivalsTotal = mission.spawnRivals ?? 0;

  return {
    missionIndex: clamped,
    mission,
    stage: targets.length > 0 || mission.kind === 'takedown' ? 'collect' : 'dropoff',
    targets,
    dropoff,
    timeRemaining: mission.timeLimit,
    rivalsRemaining: rivalsTotal,
    rivalsTotal,
    completedCount: 0,
    totalTargets: mission.kind === 'takedown' ? rivalsTotal : targets.length,
    bannerText: `MISSION ${mission.id}: ${mission.title.toUpperCase()}`,
    bannerSubtext: mission.brief,
    bannerTimer: 4.0,
  };
}

export function getActiveObjectivePoint(
  runtime: MissionRuntime,
  playerPos: Vec2,
  rivalPositions: Vec2[] = []
): { x: number; z: number; label: string; radius: number } | null {
  if (runtime.mission.kind === 'takedown') {
    if (rivalPositions.length === 0) return null;
    let best = rivalPositions[0];
    let bestDistSq = Infinity;
    for (const r of rivalPositions) {
      const dx = r.x - playerPos.x;
      const dz = r.z - playerPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = r;
      }
    }
    return { x: best.x, z: best.z, label: 'Rival Syndicate Car', radius: 6 };
  }

  if (runtime.stage === 'collect') {
    // For sequential race / escape / finale checkpoints, guide to the first uncollected target in order
    if (
      runtime.mission.kind === 'race' ||
      runtime.mission.kind === 'escape' ||
      runtime.mission.kind === 'finale'
    ) {
      const next = runtime.targets.find((t) => !t.collected);
      if (next) return { x: next.x, z: next.z, label: next.label, radius: next.radius };
    } else {
      // Heist pickups can be collected in any order — point to nearest uncollected case
      let nearest: MissionTarget | null = null;
      let bestDistSq = Infinity;
      for (const t of runtime.targets) {
        if (t.collected) continue;
        const dx = t.x - playerPos.x;
        const dz = t.z - playerPos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          nearest = t;
        }
      }
      if (nearest) {
        return { x: nearest.x, z: nearest.z, label: nearest.label, radius: nearest.radius };
      }
    }
  }

  if (runtime.dropoff && !runtime.dropoff.collected) {
    return {
      x: runtime.dropoff.x,
      z: runtime.dropoff.z,
      label: runtime.dropoff.label,
      radius: runtime.dropoff.radius,
    };
  }
  return null;
}

export interface MissionStepResult {
  targetCollected: boolean;
  missionCompleted: boolean;
  missionFailed: boolean;
  failReason: string | null;
  rewardEarned: number;
}

export function stepMissionRuntime(
  runtime: MissionRuntime,
  playerPos: Vec2,
  dt: number,
  activeRivalCount: number
): MissionStepResult {
  const result: MissionStepResult = {
    targetCollected: false,
    missionCompleted: false,
    missionFailed: false,
    failReason: null,
    rewardEarned: 0,
  };

  if (runtime.bannerTimer > 0) {
    runtime.bannerTimer = Math.max(0, runtime.bannerTimer - dt);
    if (runtime.bannerTimer === 0) {
      runtime.bannerText = null;
      runtime.bannerSubtext = null;
    }
  }

  runtime.timeRemaining = Math.max(0, runtime.timeRemaining - dt);
  if (runtime.timeRemaining <= 0) {
    result.missionFailed = true;
    result.failReason = 'Mission timer expired before reaching the target.';
    return result;
  }

  if (runtime.mission.kind === 'takedown') {
    runtime.rivalsRemaining = activeRivalCount;
    runtime.completedCount = Math.max(0, runtime.rivalsTotal - activeRivalCount);
    if (activeRivalCount <= 0) {
      result.missionCompleted = true;
      result.rewardEarned = runtime.mission.reward;
    }
    return result;
  }

  if (runtime.stage === 'collect') {
    const isSequential =
      runtime.mission.kind === 'race' ||
      runtime.mission.kind === 'escape' ||
      runtime.mission.kind === 'finale';

    if (isSequential) {
      const next = runtime.targets.find((t) => !t.collected);
      if (next) {
        const dist = Math.hypot(playerPos.x - next.x, playerPos.z - next.z);
        if (dist <= next.radius) {
          next.collected = true;
          runtime.completedCount += 1;
          result.targetCollected = true;
        }
      }
    } else {
      for (const t of runtime.targets) {
        if (t.collected) continue;
        const dist = Math.hypot(playerPos.x - t.x, playerPos.z - t.z);
        if (dist <= t.radius) {
          t.collected = true;
          runtime.completedCount += 1;
          result.targetCollected = true;
        }
      }
    }

    if (runtime.targets.every((t) => t.collected)) {
      if (runtime.dropoff) {
        runtime.stage = 'dropoff';
      } else {
        result.missionCompleted = true;
        result.rewardEarned = runtime.mission.reward;
      }
    }
  } else if (runtime.stage === 'dropoff' && runtime.dropoff) {
    const dist = Math.hypot(playerPos.x - runtime.dropoff.x, playerPos.z - runtime.dropoff.z);
    if (dist <= runtime.dropoff.radius) {
      runtime.dropoff.collected = true;
      result.missionCompleted = true;
      result.rewardEarned = runtime.mission.reward;
    }
  }

  return result;
}

export function formatObjectiveText(runtime: MissionRuntime): string {
  if (runtime.mission.kind === 'takedown') {
    return `Wreck Syndicate Cars (${runtime.completedCount}/${runtime.rivalsTotal})`;
  }
  if (runtime.stage === 'collect') {
    if (runtime.mission.kind === 'heist') {
      return `Grab Vault Cases in Starlight Plaza (${runtime.completedCount}/${runtime.totalTargets})`;
    }
    const next = runtime.targets.find((t) => !t.collected);
    if (next) {
      return `Reach ${next.label} (${runtime.completedCount + 1}/${runtime.totalTargets})`;
    }
  }
  if (runtime.dropoff) {
    return `Deliver to ${runtime.dropoff.label}`;
  }
  return runtime.mission.subtitle;
}
