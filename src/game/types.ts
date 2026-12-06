export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type GraphicsQuality = 'auto' | 'high' | 'ultra';

export type CameraMode = 'chase' | 'close' | 'wide';

export type PlayerMode = 'driving' | 'onfoot';

export type EnemyArchetype = 'patrol' | 'interceptor' | 'rammer';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'building' | 'landmark' | 'pier' | 'barrier';
  district: string;
  color: number;
  accentColor: number;
  name?: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  color: string;
}

export interface MissionTarget {
  id: string;
  x: number;
  z: number;
  radius: number;
  label: string;
  kind: 'checkpoint' | 'pickup' | 'dropoff' | 'vehicle';
  collected: boolean;
}

export interface MissionDef {
  id: number;
  title: string;
  subtitle: string;
  brief: string;
  reward: number;
  timeLimit: number;
  startWanted: number;
  kind: 'race' | 'heist' | 'takedown' | 'escape' | 'finale';
  targets: Omit<MissionTarget, 'collected'>[];
  dropoff?: Omit<MissionTarget, 'collected'>;
  spawnRivals?: number;
}

export interface MissionRuntime {
  missionIndex: number;
  mission: MissionDef;
  stage: 'collect' | 'dropoff';
  targets: MissionTarget[];
  dropoff: MissionTarget | null;
  timeRemaining: number;
  rivalsRemaining: number;
  rivalsTotal: number;
  completedCount: number;
  totalTargets: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  bannerTimer: number;
}

export interface InputState {
  forward: number; // -1..1
  steer: number; // -1..1 (positive = left, negative = right)
  handbrake: boolean;
  boost: boolean;
  interactJustPressed: boolean;
  cameraJustPressed: boolean;
}

export interface VehicleState {
  id: string;
  name: string;
  x: number;
  z: number;
  heading: number; // radians; 0 = +Z, PI = -Z
  speed: number; // m/s
  lateralSpeed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  nitro: number; // 0..100
  isPlayerOwned: boolean;
  color: number;
  accentColor: number;
  style: 'supercar' | 'muscle' | 'cruiser' | 'suv' | 'sedan';
  wheelSpin: number;
  hitFlash: number;
  wrecked: boolean;
}

export interface OnFootState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  walkPhase: number;
  jumpY: number;
  jumpVy: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export interface EnemyUnit {
  id: string;
  archetype: EnemyArchetype;
  x: number;
  z: number;
  heading: number;
  speed: number;
  hp: number;
  maxHp: number;
  wheelSpin: number;
  hitFlash: number;
  telegraphTimer: number; // >0 = windup telegraph before charge/ram
  chargeTimer: number;
  cooldownTimer: number;
  koTimer: number; // >0 = toppling/dissolving after defeat
  isMissionTarget: boolean;
  active: boolean;
  color: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'objective' | 'enemy' | 'rival' | 'vehicle';
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: PlayerMode;
  missionIndex: number;
  missionTotal: number;
  missionTitle: string;
  objectiveText: string;
  distanceMeters: number;
  timeRemaining: number;
  cash: number;
  bestCash: number;
  hp: number;
  maxHp: number;
  trailingHp: number;
  nitro: number;
  speedKmh: number;
  wantedStars: number;
  wantedCooldownRatio: number;
  district: string;
  nearVehicleName: string | null;
  activeVehicleName: string;
  cameraMode: CameraMode;
  bannerText: string | null;
  bannerSubtext: string | null;
  outcomeReason: string | null;
  totalElapsed: number;
  missionsCompleted: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  blips: MinimapBlip[];
  lowHpWarning: boolean;
  bustProgress: number; // 0..1 when police close & slow
}
