import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_COLLIDERS,
  PARKED_CARS,
  getDistrictName,
  isOnRoad,
  resolveCircleWorldCollision,
} from './cityLayout';
import {
  STORY_MISSIONS,
  createMissionRuntime,
  formatObjectiveText,
  getActiveObjectivePoint,
  stepMissionRuntime,
} from './missions';
import { stepEnemyAI, stepOnFootPhysics, stepVehiclePhysics } from './physics';
import type { EnemyUnit, InputState, OnFootState, VehicleState } from './types';

const idleInput: InputState = {
  forward: 0,
  steer: 0,
  handbrake: false,
  boost: false,
  interactJustPressed: false,
  cameraJustPressed: false,
};

test('hero spawn car sits cleanly on open Ocean Drive without colliding with any building', () => {
  const hero = PARKED_CARS[0];
  assert.equal(isOnRoad(hero.x, hero.z), true);
  const col = resolveCircleWorldCollision(hero.x, hero.z, 2.2, CITY_COLLIDERS);
  assert.equal(col.collided, false);
  assert.equal(getDistrictName(hero.x, hero.z), 'Ocean Drive');
});

test('circle-vs-AABB collision pushes vehicles cleanly out of downtown skyscrapers', () => {
  const tower = CITY_COLLIDERS[0];
  const centerX = (tower.minX + tower.maxX) / 2;
  const centerZ = (tower.minZ + tower.maxZ) / 2;
  const res = resolveCircleWorldCollision(centerX, centerZ, 2.0, CITY_COLLIDERS);
  assert.equal(res.collided, true);
  // Verify resolved position is outside the tower footprint
  const stillInside =
    res.x > tower.minX && res.x < tower.maxX && res.z > tower.minZ && res.z < tower.maxZ;
  assert.equal(stillInside, false);
});

test('vehicle accelerates smoothly, consumes nitro on boost, and turns when moving', () => {
  const car: VehicleState = {
    id: 'test_car',
    name: 'Banshee GT',
    x: 64,
    z: 60,
    heading: Math.PI,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    hp: 100,
    maxHp: 100,
    nitro: 100,
    isPlayerOwned: true,
    color: 0xff3b5c,
    accentColor: 0xffd166,
    style: 'supercar',
    wheelSpin: 0,
    hitFlash: 0,
    wrecked: false,
  };

  for (let i = 0; i < 30; i++) {
    stepVehiclePhysics(car, { ...idleInput, forward: 1, boost: true }, 0.03);
  }
  assert.ok(car.speed > 20, `expected speed > 20, got ${car.speed}`);
  assert.ok(car.z < 50, `expected car to move north (-Z), got z=${car.z}`);
  assert.ok(car.nitro < 90, `expected nitro to drain while boosting, got ${car.nitro}`);

  const headingBeforeTurn = car.heading;
  stepVehiclePhysics(car, { ...idleInput, forward: 1, steer: 1 }, 0.05);
  assert.notEqual(car.heading, headingBeforeTurn);
});

test('on-foot controller advances gait distance and honors jump input buffering', () => {
  const foot: OnFootState = {
    x: 64,
    z: 40,
    heading: 0,
    speed: 0,
    walkPhase: 0,
    jumpY: 0,
    jumpVy: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
  };

  const r1 = stepOnFootPhysics(foot, { ...idleInput, forward: 1 }, 0, true, 0.03);
  assert.equal(r1.jumped, true);
  assert.equal(foot.grounded, false);
  assert.ok(foot.jumpY > 0);
  assert.ok(foot.walkPhase > 0);
});

test('mission 1 progresses through checkpoints to dropoff and awards cash', () => {
  const rt = createMissionRuntime(0);
  assert.equal(rt.mission.id, 1);
  assert.equal(rt.stage, 'collect');
  assert.match(formatObjectiveText(rt), /Ocean Drive Gate 1/);

  // Reach Gate 1
  const pt1 = getActiveObjectivePoint(rt, { x: 64, z: 62 });
  assert.ok(pt1);
  const s1 = stepMissionRuntime(rt, { x: pt1.x, z: pt1.z }, 0.05, 0);
  assert.equal(s1.targetCollected, true);
  assert.equal(s1.missionCompleted, false);

  // Reach Gate 2 -> advances to dropoff stage
  const pt2 = getActiveObjectivePoint(rt, { x: 64, z: 18 });
  assert.ok(pt2);
  const s2 = stepMissionRuntime(rt, { x: pt2.x, z: pt2.z }, 0.05, 0);
  assert.equal(s2.targetCollected, true);
  assert.equal(rt.stage, 'dropoff');

  // Reach Marina Dropoff -> completes Mission 1
  const drop = getActiveObjectivePoint(rt, { x: 64, z: -26 });
  assert.ok(drop);
  const s3 = stepMissionRuntime(rt, { x: drop.x, z: drop.z }, 0.05, 0);
  assert.equal(s3.missionCompleted, true);
  assert.equal(s3.rewardEarned, STORY_MISSIONS[0].reward);
});

test('mission fails cleanly when timer runs out', () => {
  const rt = createMissionRuntime(0);
  rt.timeRemaining = 0.02;
  const res = stepMissionRuntime(rt, { x: 0, z: 0 }, 0.05, 0);
  assert.equal(res.missionFailed, true);
  assert.ok(res.failReason);
});

test('rammer enemy archetype triggers windup telegraph before charging and takes ram damage', () => {
  const rammer: EnemyUnit = {
    id: 'e_ram',
    archetype: 'rammer',
    x: 64,
    z: 20,
    heading: 0,
    speed: 12,
    hp: 60,
    maxHp: 60,
    wheelSpin: 0,
    hitFlash: 0,
    telegraphTimer: 0,
    chargeTimer: 0,
    cooldownTimer: 0,
    koTimer: 0,
    isMissionTarget: true,
    active: true,
    color: 0x111827,
  };

  // Within 20m -> starts windup telegraph
  const e1 = stepEnemyAI(rammer, { x: 64, z: 40 }, { x: 0, z: 0 }, 0, true, 0.05);
  assert.equal(e1.telegraphStarted, true);
  assert.ok(rammer.telegraphTimer > 0);

  // High-speed player collision deals heavy damage and triggers KO timer when HP hits 0
  rammer.hp = 20;
  rammer.x = 64;
  rammer.z = 38.5;
  const e2 = stepEnemyAI(rammer, { x: 64, z: 40 }, { x: 0, z: -30 }, 30, true, 0.05);
  assert.equal(e2.hitPlayer, true);
  assert.ok(e2.ramDamageToEnemy >= 20);
  assert.equal(rammer.hp, 0);
  assert.ok(rammer.koTimer > 0);
});
