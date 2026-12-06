import { resolveCircleWorldCollision } from './cityLayout';
import type { EnemyUnit, InputState, OnFootState, Vec2, VehicleState } from './types';

export function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export interface VehicleStepResult {
  collided: boolean;
  impactSpeed: number;
  drifting: boolean;
  boosting: boolean;
}

export function stepVehiclePhysics(
  v: VehicleState,
  input: InputState,
  dt: number
): VehicleStepResult {
  const maxSpeed = v.style === 'supercar' ? 38 : v.style === 'muscle' ? 33 : v.style === 'suv' ? 27 : 26;
  const accel = v.style === 'supercar' ? 24 : v.style === 'muscle' ? 21 : 17;
  const reverseMax = -12;

  const boosting = Boolean(input.boost && v.nitro > 2 && input.forward >= 0 && !v.wrecked);
  const effectiveMax = boosting ? maxSpeed * 1.38 : maxSpeed;
  const effectiveAccel = boosting ? accel * 1.65 : accel;

  if (boosting) {
    v.nitro = Math.max(0, v.nitro - 28 * dt);
  } else {
    v.nitro = Math.min(100, v.nitro + 9 * dt);
  }

  // Longitudinal acceleration / braking
  if (input.forward > 0.05) {
    v.speed += effectiveAccel * input.forward * dt;
  } else if (input.forward < -0.05) {
    if (v.speed > 2) {
      // Strong foot brake
      v.speed -= 34 * Math.abs(input.forward) * dt;
    } else {
      v.speed += 15 * input.forward * dt;
    }
  } else {
    // Natural rolling drag
    const drag = Math.exp(-1.6 * dt);
    v.speed *= drag;
    if (Math.abs(v.speed) < 0.15) v.speed = 0;
  }

  if (input.handbrake) {
    v.speed *= Math.exp(-2.4 * dt);
  }

  v.speed = Math.max(reverseMax, Math.min(effectiveMax, v.speed));

  // Steering scales cleanly with speed and flips in reverse
  const speedRatio = Math.min(1, Math.abs(v.speed) / 8);
  const reverseSign = v.speed >= -0.2 ? 1 : -1;
  const baseTurnRate = input.handbrake ? 3.1 : 2.35;
  const highSpeedStabilize = 1 - 0.25 * Math.min(1, Math.abs(v.speed) / maxSpeed);
  const turnDelta = input.steer * baseTurnRate * highSpeedStabilize * speedRatio * reverseSign * dt;

  v.heading = wrapAngle(v.heading + turnDelta);
  v.steerAngle += (input.steer * 0.45 - v.steerAngle) * (1 - Math.exp(-14 * dt));

  // Lateral drift slip for responsive Vice City arcade-sim cornering
  const drifting = Boolean(
    Math.abs(v.speed) > 10 && (input.handbrake || Math.abs(input.steer) > 0.72)
  );
  const targetLat = drifting ? -input.steer * Math.min(7.5, Math.abs(v.speed) * 0.26) : 0;
  v.lateralSpeed += (targetLat - v.lateralSpeed) * (1 - Math.exp(-(drifting ? 6 : 12) * dt));

  const forwardX = Math.sin(v.heading);
  const forwardZ = Math.cos(v.heading);
  const rightX = Math.cos(v.heading);
  const rightZ = -Math.sin(v.heading);

  const nextX = v.x + (forwardX * v.speed + rightX * v.lateralSpeed) * dt;
  const nextZ = v.z + (forwardZ * v.speed + rightZ * v.lateralSpeed) * dt;

  const col = resolveCircleWorldCollision(nextX, nextZ, 2.05);
  let impactSpeed = 0;

  if (col.collided) {
    // Compute how head-on the collision was
    const vx = forwardX * v.speed + rightX * v.lateralSpeed;
    const vz = forwardZ * v.speed + rightZ * v.lateralSpeed;
    const dot = vx * col.normalX + vz * col.normalZ;
    impactSpeed = Math.max(0, -dot);

    // Slide smoothly along wall instead of sticking
    v.x = col.x;
    v.z = col.z;
    if (impactSpeed > 4) {
      v.speed *= 0.45;
      v.lateralSpeed *= 0.2;
    } else {
      v.speed *= 0.85;
    }
  } else {
    v.x = col.x;
    v.z = col.z;
  }

  v.wheelSpin += v.speed * dt * 2.2;
  if (v.hitFlash > 0) v.hitFlash = Math.max(0, v.hitFlash - dt);

  return {
    collided: col.collided,
    impactSpeed,
    drifting,
    boosting,
  };
}

export function stepOnFootPhysics(
  p: OnFootState,
  input: InputState,
  cameraYaw: number,
  jumpJustPressed: boolean,
  dt: number
): { jumped: boolean; landed: boolean } {
  let jumped = false;
  let landed = false;

  // Input buffer & coyote time for snappy on-foot jumps
  if (jumpJustPressed) {
    p.jumpBufferTimer = 0.12;
  } else if (p.jumpBufferTimer > 0) {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.grounded) {
    p.coyoteTimer = 0.1;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.jumpVy = 7.4;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    jumped = true;
  }

  // Gravity
  if (!p.grounded) {
    p.jumpVy -= 20 * dt;
    p.jumpY += p.jumpVy * dt;
    if (p.jumpY <= 0) {
      p.jumpY = 0;
      p.jumpVy = 0;
      p.grounded = true;
      landed = true;
    }
  }

  const moveSpeed = input.boost ? 11.2 : 7.4;
  // Move relative to camera yaw
  const fwdX = -Math.sin(cameraYaw);
  const fwdZ = -Math.cos(cameraYaw);
  const rightX = Math.cos(cameraYaw);
  const rightZ = -Math.sin(cameraYaw);

  const wishX = fwdX * input.forward - rightX * input.steer;
  const wishZ = fwdZ * input.forward - rightZ * input.steer;
  const mag = Math.hypot(wishX, wishZ);

  if (mag > 0.05) {
    const nx = wishX / mag;
    const nz = wishZ / mag;
    const clampedMag = Math.min(1, mag);
    const stepDist = moveSpeed * clampedMag * dt;
    const col = resolveCircleWorldCollision(p.x + nx * stepDist, p.z + nz * stepDist, 0.75);
    p.x = col.x;
    p.z = col.z;
    p.speed = moveSpeed * clampedMag;
    const targetHeading = Math.atan2(nx, nz);
    const diff = wrapAngle(targetHeading - p.heading);
    p.heading = wrapAngle(p.heading + diff * (1 - Math.exp(-14 * dt)));
    p.walkPhase += stepDist * 2.1; // Distance-synced gait so feet never skate!
  } else {
    p.speed *= Math.exp(-12 * dt);
    if (p.speed < 0.1) p.speed = 0;
  }

  return { jumped, landed };
}

export interface EnemyStepEvent {
  telegraphStarted: boolean;
  hitPlayer: boolean;
  ramDamageToEnemy: number;
  damageToPlayer: number;
}

/**
 * Updates one of 3 genuinely distinct enemy AI archetypes:
 * - 'patrol': Direct pursuit chaser that matches player speed & attempts side PIT maneuvers
 * - 'interceptor': Flanker that predicts player velocity vector to cut off intersections ahead
 * - 'rammer': Heavy armored charger with visible 0.55s windup telegraph before high-speed line-of-sight ram
 */
export function stepEnemyAI(
  enemy: EnemyUnit,
  playerPos: Vec2,
  playerVel: Vec2,
  playerSpeed: number,
  playerInCar: boolean,
  dt: number
): EnemyStepEvent {
  const evt: EnemyStepEvent = {
    telegraphStarted: false,
    hitPlayer: false,
    ramDamageToEnemy: 0,
    damageToPlayer: 0,
  };

  if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

  // KO topple / dissolve transition (0.45s before removal)
  if (enemy.koTimer > 0) {
    enemy.koTimer = Math.max(0, enemy.koTimer - dt);
    enemy.speed *= Math.exp(-4 * dt);
    enemy.x += Math.sin(enemy.heading) * enemy.speed * dt;
    enemy.z += Math.cos(enemy.heading) * enemy.speed * dt;
    if (enemy.koTimer <= 0) {
      enemy.active = false;
    }
    return evt;
  }

  if (!enemy.active) return evt;

  const dx = playerPos.x - enemy.x;
  const dz = playerPos.z - enemy.z;
  const dist = Math.hypot(dx, dz);

  let targetX = playerPos.x;
  let targetZ = playerPos.z;
  let desiredSpeed = 20;
  let turnRate = 2.6;

  if (enemy.archetype === 'patrol') {
    // Direct road pursuit chaser
    desiredSpeed = dist > 26 ? 25 : 19;
    turnRate = 2.7;
  } else if (enemy.archetype === 'interceptor') {
    // Predictive flanker / roadblock cutter — leads target by 1.4s and offsets laterally
    const leadTime = Math.min(1.8, dist / 24);
    const sideOffset = dist > 16 ? 7 : 0;
    const perpX = dist > 0.1 ? -dz / dist : 0;
    const perpZ = dist > 0.1 ? dx / dist : 0;
    targetX = playerPos.x + playerVel.x * leadTime + perpX * sideOffset;
    targetZ = playerPos.z + playerVel.z * leadTime + perpZ * sideOffset;
    desiredSpeed = 28;
    turnRate = 3.2;
  } else {
    // 'rammer' — Heavy Syndicate Enforcer with visible telegraph -> high-speed burst charge -> recovery
    if (enemy.cooldownTimer > 0) enemy.cooldownTimer = Math.max(0, enemy.cooldownTimer - dt);

    if (enemy.telegraphTimer > 0) {
      // Windup crouch/flare: slows down while locking onto player line of sight
      enemy.telegraphTimer = Math.max(0, enemy.telegraphTimer - dt);
      desiredSpeed = 4;
      turnRate = 4.2;
      if (enemy.telegraphTimer === 0) {
        enemy.chargeTimer = 1.25;
      }
    } else if (enemy.chargeTimer > 0) {
      // Active high-speed charge straight along locked heading
      enemy.chargeTimer = Math.max(0, enemy.chargeTimer - dt);
      desiredSpeed = 35;
      turnRate = 0.65;
      if (enemy.chargeTimer === 0) {
        enemy.cooldownTimer = 2.4;
      }
    } else {
      desiredSpeed = 18;
      turnRate = 2.2;
      if (dist < 32 && dist > 9 && enemy.cooldownTimer <= 0) {
        enemy.telegraphTimer = 0.55; // 550ms clear visual + audible windup telegraph
        evt.telegraphStarted = true;
      }
    }
  }

  const desiredHeading = Math.atan2(targetX - enemy.x, targetZ - enemy.z);
  const diff = wrapAngle(desiredHeading - enemy.heading);
  enemy.heading = wrapAngle(
    enemy.heading + Math.max(-turnRate * dt, Math.min(turnRate * dt, diff))
  );

  // Slow down slightly on tight turns
  const alignFactor = Math.max(0.45, Math.cos(diff));
  const targetSpd = desiredSpeed * alignFactor;
  enemy.speed += (targetSpd - enemy.speed) * (1 - Math.exp(-3.5 * dt));

  const nx = enemy.x + Math.sin(enemy.heading) * enemy.speed * dt;
  const nz = enemy.z + Math.cos(enemy.heading) * enemy.speed * dt;
  const col = resolveCircleWorldCollision(nx, nz, 2.0);
  enemy.x = col.x;
  enemy.z = col.z;
  if (col.collided) {
    enemy.speed *= 0.4;
    // Bounce heading around building corner so AI never gets permanently stuck
    enemy.heading = wrapAngle(enemy.heading + (diff >= 0 ? 0.65 : -0.65));
  }
  enemy.wheelSpin += enemy.speed * dt * 2.1;

  // Player collision / ram exchange
  const hitRadius = playerInCar ? 3.8 : 2.3;
  const newDist = Math.hypot(playerPos.x - enemy.x, playerPos.z - enemy.z);
  if (newDist < hitRadius && enemy.hitFlash <= 0.05) {
    evt.hitPlayer = true;
    const pushX = newDist > 0.01 ? (enemy.x - playerPos.x) / newDist : 1;
    const pushZ = newDist > 0.01 ? (enemy.z - playerPos.z) / newDist : 0;
    const overlap = hitRadius - newDist + 0.5;
    enemy.x += pushX * overlap;
    enemy.z += pushZ * overlap;

    // Who wins the ram? Faster car deals heavier impact!
    const playerImpact = playerInCar ? Math.abs(playerSpeed) : 0;
    const enemyImpact = Math.abs(enemy.speed) * (enemy.chargeTimer > 0 ? 1.45 : 1.0);

    if (playerInCar && playerImpact >= 14) {
      evt.ramDamageToEnemy = Math.round(28 + playerImpact * 1.4);
      enemy.hp = Math.max(0, enemy.hp - evt.ramDamageToEnemy);
      enemy.hitFlash = 0.28;
      enemy.speed *= -0.3;
      evt.damageToPlayer = Math.round(Math.max(4, enemyImpact * 0.25));
    } else {
      evt.damageToPlayer = Math.round(
        playerInCar ? Math.max(8, enemyImpact * 0.65) : Math.max(14, enemyImpact * 0.9)
      );
      if (playerInCar) {
        evt.ramDamageToEnemy = 10;
        enemy.hp = Math.max(0, enemy.hp - 10);
      }
      enemy.hitFlash = 0.22;
      enemy.speed *= 0.25;
    }

    if (enemy.hp <= 0) {
      enemy.koTimer = 0.48;
      enemy.speed = Math.max(10, playerImpact * 0.6);
    }
  }

  return evt;
}
