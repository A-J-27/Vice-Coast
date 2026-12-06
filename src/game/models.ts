import * as THREE from 'three';
import {
  BEACH_START_X,
  CITY_BUILDINGS,
  ROAD_WIDTH,
  ROAD_X,
  ROAD_Z,
  WATER_START_X,
  generateLampPositions,
  generatePalmPositions,
} from './cityLayout';
import type { ProceduralTexturePack } from './textures';

export interface VehicleVisual {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshPhysicalMaterial;
  baseColor: THREE.Color;
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  lightbarRed?: THREE.MeshStandardMaterial;
  lightbarBlue?: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Mesh[];
}

export interface CharacterVisual {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  torso: THREE.Object3D;
}

const sharedWheelTireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.32, 16);
sharedWheelTireGeo.rotateZ(Math.PI / 2);
const sharedWheelRimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.34, 12);
sharedWheelRimGeo.rotateZ(Math.PI / 2);

const sharedTireMat = new THREE.MeshStandardMaterial({
  color: 0x151820,
  roughness: 0.88,
  metalness: 0.08,
});
const sharedRimMat = new THREE.MeshStandardMaterial({
  color: 0xdbe4ee,
  roughness: 0.22,
  metalness: 0.88,
});
const sharedGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x101c2d,
  roughness: 0.1,
  metalness: 0.25,
  clearcoat: 1.0,
  clearcoatRoughness: 0.08,
});
const sharedChromeMat = new THREE.MeshStandardMaterial({
  color: 0xe6edf5,
  roughness: 0.18,
  metalness: 0.92,
});
const sharedDarkTrimMat = new THREE.MeshStandardMaterial({
  color: 0x171b24,
  roughness: 0.72,
  metalness: 0.22,
});

/**
 * Builds a composite 10+ part procedural vehicle grounded at bottom-center (y = 0).
 */
export function createVehicleMesh(
  style: 'supercar' | 'muscle' | 'cruiser' | 'suv' | 'sedan',
  colorHex: number,
  accentHex: number,
  contactShadowMap: THREE.Texture,
  castShadow: boolean
): VehicleVisual {
  const group = new THREE.Group();

  const isSupercar = style === 'supercar';
  const isSuv = style === 'suv';
  const isCruiser = style === 'cruiser';

  const bodyW = isSuv ? 2.15 : isSupercar ? 2.08 : 1.98;
  const bodyL = isSuv ? 4.6 : isSupercar ? 4.65 : 4.5;
  const bodyH = isSuv ? 0.82 : isSupercar ? 0.56 : 0.64;
  const baseElevation = isSuv ? 0.52 : 0.4;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: isSuv ? 0.35 : 0.22,
    metalness: isCruiser ? 0.35 : 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.28,
    metalness: 0.55,
  });

  // 1. Primary Chassis Hull
  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), bodyMat);
  bodyMesh.position.set(0, baseElevation + bodyH / 2, 0);
  bodyMesh.castShadow = castShadow;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 2. Sculpted Front Hood / Splitter Wedge
  const hoodH = isSupercar ? 0.22 : 0.18;
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.92, hoodH, bodyL * 0.36), bodyMat);
  hoodMesh.position.set(0, baseElevation + bodyH + hoodH * 0.25, bodyL * 0.26);
  hoodMesh.rotation.x = 0.08;
  hoodMesh.castShadow = castShadow;
  group.add(hoodMesh);

  // Front Bumper / Lower Splitter
  const frontSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW * 1.02, 0.14, 0.36),
    sharedDarkTrimMat
  );
  frontSplitter.position.set(0, baseElevation - 0.04, bodyL * 0.48);
  group.add(frontSplitter);

  // 3. Secondary Read: Wraparound Tinted Cockpit Cabin
  const cabinW = bodyW * (isSuv ? 0.88 : 0.82);
  const cabinH = isSuv ? 0.72 : isSupercar ? 0.48 : 0.54;
  const cabinL = isSuv ? bodyL * 0.58 : bodyL * 0.45;
  const cabinZ = isSuv ? -0.22 : -0.18;

  const cabinMesh = new THREE.Mesh(
    new THREE.BoxGeometry(cabinW, cabinH, cabinL),
    sharedGlassMat
  );
  cabinMesh.position.set(0, baseElevation + bodyH + cabinH / 2 - 0.04, cabinZ);
  cabinMesh.castShadow = castShadow;
  group.add(cabinMesh);

  // Painted Roof Cap
  const roofMesh = new THREE.Mesh(
    new THREE.BoxGeometry(cabinW * 0.94, 0.1, cabinL * 0.86),
    isCruiser ? accentMat : bodyMat
  );
  roofMesh.position.set(0, baseElevation + bodyH + cabinH - 0.02, cabinZ - 0.04);
  group.add(roofMesh);

  // Racing Stripe / Accent Hood Strip for Supercars & Muscle Cars
  if (isSupercar || style === 'muscle') {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.03, bodyL * 0.92),
      accentMat
    );
    stripe.position.set(0, baseElevation + bodyH + 0.09, 0.04);
    group.add(stripe);
  }

  // 4. Accent Detail: Rear GT Spoiler Wing (Supercar / Muscle)
  if (isSupercar || style === 'muscle') {
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.96, 0.08, 0.34), sharedDarkTrimMat);
    wingBlade.position.set(0, baseElevation + bodyH + 0.34, -bodyL * 0.44);
    group.add(wingBlade);

    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.16), sharedDarkTrimMat);
      strut.position.set(sx, baseElevation + bodyH + 0.18, -bodyL * 0.44);
      group.add(strut);
    }
  }

  // 5. Twin Chrome Exhaust Pipes
  for (const ex of [-0.48, 0.48]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 10), sharedChromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(ex, baseElevation + 0.06, -bodyL * 0.51);
    group.add(exhaust);
  }

  // 6. Glowing LED Headlights & Tail Light Bar
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfff2b2,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const taillights = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1e3c,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  for (const hx of [-bodyW * 0.33, bodyW * 0.33]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.1), headlights);
    hl.position.set(hx, baseElevation + bodyH * 0.58, bodyL * 0.5);
    group.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, 0.13, 0.09), taillights);
  tailBar.position.set(0, baseElevation + bodyH * 0.6, -bodyL * 0.5);
  group.add(tailBar);

  // 7. Police Cruiser Lightbar (Red / Blue Flashing Beacon)
  let lightbarRed: THREE.MeshStandardMaterial | undefined;
  let lightbarBlue: THREE.MeshStandardMaterial | undefined;
  if (isCruiser) {
    const barMount = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.09, 0.28), sharedDarkTrimMat);
    barMount.position.set(0, baseElevation + bodyH + cabinH + 0.06, cabinZ);
    group.add(barMount);

    lightbarRed = new THREE.MeshStandardMaterial({
      color: 0xff2442,
      emissive: 0xff1133,
      emissiveIntensity: 2.2,
    });
    lightbarBlue = new THREE.MeshStandardMaterial({
      color: 0x2288ff,
      emissive: 0x1166ff,
      emissiveIntensity: 2.2,
    });

    const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), lightbarRed);
    redLamp.position.set(-0.3, baseElevation + bodyH + cabinH + 0.12, cabinZ);
    group.add(redLamp);

    const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), lightbarBlue);
    blueLamp.position.set(0.3, baseElevation + bodyH + cabinH + 0.12, cabinZ);
    group.add(blueLamp);
  }

  // 8. Nitro Exhaust Flame Cones (hidden unless boosting)
  const flameGeo = new THREE.ConeGeometry(0.14, 0.9, 8);
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const nitroFlames: THREE.Mesh[] = [];
  for (const fx of [-0.48, 0.48]) {
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(fx, baseElevation + 0.06, -bodyL * 0.58 - 0.35);
    flame.visible = false;
    group.add(flame);
    nitroFlames.push(flame);
  }

  // 9. Four Rotating Wheels with Front Steering Pivots
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const wheelX = bodyW * 0.5;
  const wheelZFront = bodyL * 0.31;
  const wheelZRear = -bodyL * 0.31;

  const wheelCoords: Array<[number, number, boolean]> = [
    [-wheelX, wheelZFront, true],
    [wheelX, wheelZFront, true],
    [-wheelX, wheelZRear, false],
    [wheelX, wheelZRear, false],
  ];

  for (const [wx, wz, isFront] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.4, wz);

    const wheelSpinGroup = new THREE.Group();
    const tire = new THREE.Mesh(sharedWheelTireGeo, sharedTireMat);
    tire.castShadow = castShadow;
    const rim = new THREE.Mesh(sharedWheelRimGeo, sharedRimMat);
    wheelSpinGroup.add(tire, rim);
    pivot.add(wheelSpinGroup);
    group.add(pivot);

    wheels.push(wheelSpinGroup);
    if (isFront) frontWheelPivots.push(pivot);
  }

  // 10. Grounded Contact Shadow Disc (prevents floating appearance)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyW * 1.45, bodyL * 1.24),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.035;
  group.add(shadowPlane);

  return {
    group,
    wheels,
    frontWheelPivots,
    bodyMesh,
    bodyMat,
    baseColor: new THREE.Color(colorHex),
    headlights,
    taillights,
    lightbarRed,
    lightbarBlue,
    nitroFlames,
  };
}

/**
 * Articulated composite protagonist (bottom-center pivot y=0) for seamless On-Foot exploration.
 */
export function createCharacterMesh(contactShadowMap: THREE.Texture): CharacterVisual {
  const group = new THREE.Group();

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, // Classic Vice turquoise tropical shirt
    roughness: 0.72,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6b48a,
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.78,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.15,
    metalness: 0.85,
  });

  const torso = new THREE.Group();
  torso.position.y = 1.05;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.3), jacketMat);
  chest.castShadow = true;
  torso.add(chest);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat);
  head.position.y = 0.52;
  head.castShadow = true;
  torso.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.35), hairMat);
  hair.position.set(0, 0.68, -0.02);
  torso.add(hair);

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.08), shadeMat);
  shades.position.set(0, 0.54, 0.15);
  torso.add(shades);

  // Arms pivoted at shoulders
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.24, 0);
  const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), jacketMat);
  laMesh.position.y = -0.24;
  leftArm.add(laMesh);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.24, 0);
  const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), jacketMat);
  raMesh.position.y = -0.24;
  rightArm.add(raMesh);
  torso.add(rightArm);

  group.add(torso);

  // Legs pivoted at hips
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.72, 0);
  const llMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.22), pantsMat);
  llMesh.position.y = -0.36;
  leftLeg.add(llMesh);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.72, 0);
  const rlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.22), pantsMat);
  rlMesh.position.y = -0.36;
  rightLeg.add(rlMesh);
  group.add(rightLeg);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  group.add(shadow);

  return { group, leftLeg, rightLeg, leftArm, rightArm, torso };
}

export interface CityWorldObjects {
  worldGroup: THREE.Group;
  oceanMesh: THREE.Mesh;
  oceanUniforms: { uTime: { value: number } };
  palmFrondInstanced: THREE.InstancedMesh;
  beaconGroup: THREE.Group;
  beaconRing: THREE.Mesh;
  beaconBeam: THREE.Mesh;
  gpsArrow: THREE.Group;
}

/**
 * Builds the entire golden-hour Vice Coast 3D environment:
 * - Natural coastal ocean horizon + sandy beach + boardwalk
 * - Intersecting wide asphalt avenues with painted markings & crosswalks
 * - 22 composite Art Deco pastel hotels & downtown skyscrapers
 * - Instanced curved palm trees & coastal street lamps
 * - Sunset Yacht & Marina Pier landmarks
 */
export function buildViceCoastWorld(
  textures: ProceduralTexturePack,
  castShadows: boolean
): CityWorldObjects {
  const worldGroup = new THREE.Group();

  // 1. Extended Ground Base (extends far past playable zone into horizon haze — never floating in a void!)
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkMap,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(-140, 0, 0);
  cityGround.receiveShadow = true;
  worldGroup.add(cityGround);

  // 2. Golden White-Sand Vice Beach Strip (East side)
  const beachMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 520),
    new THREE.MeshStandardMaterial({
      map: textures.sandMap,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  beachMesh.rotation.x = -Math.PI / 2;
  beachMesh.position.set(BEACH_START_X + 20, 0.02, 0);
  beachMesh.receiveShadow = true;
  worldGroup.add(beachMesh);

  // 3. Shimmering Animated Turquoise Ocean extending to the Horizon (onBeforeCompile PBR water!)
  const oceanUniforms = { uTime: { value: 0 } };
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5b7,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWorldPos;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp = modelMatrix * vec4(transformed, 1.0);
         float wave = sin(wp.x * 0.18 + uTime * 1.6) * 0.18 + cos(wp.z * 0.14 - uTime * 1.2) * 0.15;
         transformed.z += wave;
         vWorldPos = wp.xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWorldPos;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float shoreDist = max(0.0, vWorldPos.x - 94.0);
         float foam = smoothstep(5.5, 0.0, shoreDist) * (0.55 + 0.45 * sin(vWorldPos.z * 0.4 + uTime * 2.4));
         vec3 deepCol = vec3(0.02, 0.34, 0.52);
         vec3 shallowCol = vec3(0.12, 0.72, 0.76);
         diffuseColor.rgb = mix(shallowCol, deepCol, clamp(shoreDist / 55.0, 0.0, 1.0));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.96, 0.92), foam * 0.65);`
      );
  };

  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 620, 32, 32), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(WATER_START_X + 206, -0.05, 0);
  worldGroup.add(oceanMesh);

  // 4. Asphalt Road Network (properly tiled NS & EW materials so asphalt grain is razor-sharp)
  const roadNSMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltNSMap,
    bumpMap: textures.asphaltNSBump,
    bumpScale: 0.05,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.06,
  });
  const roadEWMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltEWMap,
    bumpMap: textures.asphaltEWBump,
    bumpScale: 0.05,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.06,
  });

  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const whiteLineMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // North-South Avenues
  for (const rx of ROAD_X) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 184), roadNSMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 0.03, 0);
    road.receiveShadow = true;
    worldGroup.add(road);

    for (const offset of [-0.22, 0.22]) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 178), yellowLineMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(rx + offset, 0.045, 0);
      worldGroup.add(stripe);
    }
  }

  // East-West Boulevards
  for (const rz of ROAD_Z) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(168, ROAD_WIDTH), roadEWMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(-8, 0.032, rz);
    road.receiveShadow = true;
    worldGroup.add(road);

    for (const offset of [-0.22, 0.22]) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(162, 0.16), yellowLineMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(-8, 0.047, rz + offset);
      worldGroup.add(stripe);
    }
  }

  // Crisp Intersection Crosswalk Pads (instanced for high performance)
  const crossGeo = new THREE.PlaneGeometry(0.7, 3.2);
  crossGeo.rotateX(-Math.PI / 2);
  const crossMesh = new THREE.InstancedMesh(crossGeo, whiteLineMat, ROAD_X.length * ROAD_Z.length * 4);
  const dummy = new THREE.Object3D();
  let cIdx = 0;
  for (const rx of ROAD_X) {
    for (const rz of ROAD_Z) {
      for (let s = -1.5; s <= 1.5; s += 1) {
        dummy.position.set(rx + s * 2.4, 0.052, rz + ROAD_WIDTH / 2 + 1.8);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crossMesh.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
  }
  crossMesh.instanceMatrix.needsUpdate = true;
  crossMesh.computeBoundingSphere();
  worldGroup.add(crossMesh);

  // 5. Starlight Plaza Marble Courtyard & Palm-Lined Center Monument
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshStandardMaterial({
      color: 0xe6d4b8,
      roughness: 0.45,
      metalness: 0.12,
    })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, 0.04, 0);
  plazaFloor.receiveShadow = true;
  worldGroup.add(plazaFloor);

  // 6. Sunset Marina Pier & Luxury Yacht Landmark at (X=78..110, Z=-72)
  const pierDeck = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.7, 10),
    new THREE.MeshStandardMaterial({ color: 0x8a6443, roughness: 0.85, metalness: 0.05 })
  );
  pierDeck.position.set(92, 0.38, -72);
  pierDeck.receiveShadow = true;
  worldGroup.add(pierDeck);

  // Multi-part Luxury Sunset Yacht docked at pier
  const yachtGroup = new THREE.Group();
  const yachtHull = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.2, 5.2),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 0.9 })
  );
  yachtHull.position.set(0, 1.1, 0);
  const yachtDeck = new THREE.Mesh(
    new THREE.BoxGeometry(10, 1.8, 4.1),
    new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.25, clearcoat: 0.8 })
  );
  yachtDeck.position.set(-1.5, 2.8, 0);
  const yachtGlass = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.9, 4.25), sharedGlassMat);
  yachtGlass.position.set(-0.5, 2.9, 0);
  const yachtStripe = new THREE.Mesh(
    new THREE.BoxGeometry(16.1, 0.35, 5.3),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.5 })
  );
  yachtStripe.position.set(0, 1.5, 0);
  yachtGroup.add(yachtHull, yachtDeck, yachtGlass, yachtStripe);
  yachtGroup.position.set(112, -0.1, -72);
  worldGroup.add(yachtGroup);

  // 7. Sunset Helipad Landmark at (-72, 72)
  const heliPad = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 0.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
  );
  heliPad.position.set(-72, 0.18, 72);
  const heliRing = new THREE.Mesh(
    new THREE.RingGeometry(5.2, 5.8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(-72, 0.38, 72);
  worldGroup.add(heliPad, heliRing);

  // 8. Composite Multi-Part City Buildings (Art Deco Hotels & Glass Skyscrapers)
  for (const b of CITY_BUILDINGS) {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 0, b.z);

    const isTower = b.style === 'tower';
    const facadeMap = isTower ? textures.towerFacadeMap : textures.artDecoFacadeMap;

    const mainMat = new THREE.MeshStandardMaterial({
      map: facadeMap,
      color: isTower ? 0xffffff : b.color,
      roughness: isTower ? 0.24 : 0.65,
      metalness: isTower ? 0.58 : 0.12,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: b.color,
      roughness: 0.55,
      metalness: 0.15,
    });

    const podiumH = Math.min(3.4, b.height * 0.25);
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(b.width + 0.5, podiumH, b.depth + 0.5),
      trimMat
    );
    podium.position.y = podiumH / 2;
    podium.castShadow = castShadows;
    podium.receiveShadow = true;
    bGroup.add(podium);

    const shaftH = Math.max(2, b.height - podiumH);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.width, shaftH, b.depth), mainMat);
    shaft.position.y = podiumH + shaftH / 2;
    shaft.castShadow = castShadows;
    shaft.receiveShadow = true;
    bGroup.add(shaft);

    const crownH = isTower ? 3.2 : 1.8;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(b.width * 0.72, crownH, b.depth * 0.72),
      trimMat
    );
    crown.position.y = b.height + crownH / 2;
    crown.castShadow = castShadows;
    bGroup.add(crown);

    if (b.neonStrip) {
      const neonMat = new THREE.MeshStandardMaterial({
        color: b.neonStrip,
        emissive: b.neonStrip,
        emissiveIntensity: 1.55,
        roughness: 0.2,
      });
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(b.width + 0.35, 0.42, b.depth + 0.35),
        neonMat
      );
      strip.position.y = b.height - 0.5;
      bGroup.add(strip);
    }

    if (isTower && b.height >= 40) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 8.5, 8), sharedChromeMat);
      spire.position.y = b.height + crownH + 4.25;
      bGroup.add(spire);
    }

    worldGroup.add(bGroup);
  }

  // 9. Instanced Coastal Palm Trees (tapered trunks + lush drooping arched 2-tier frond canopies!)
  const palmPositions = generatePalmPositions();
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 8.2, 8);
  trunkGeo.translate(0, 4.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x73533b,
    roughness: 0.92,
    metalness: 0.02,
  });
  const trunkInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  trunkInstanced.castShadow = castShadows;
  trunkInstanced.receiveShadow = true;

  // Sculpted arched palm frond blade geometry (drooping outward tip!)
  const frondGeo = new THREE.PlaneGeometry(1.05, 4.2, 2, 5);
  const fPos = frondGeo.attributes.position;
  for (let vi = 0; vi < fPos.count; vi++) {
    const x = fPos.getX(vi);
    const y = fPos.getY(vi); // -2.1 .. 2.1
    const t = (y + 2.1) / 4.2; // 0 at stem -> 1 at tip
    const taper = Math.sin(t * Math.PI) * 1.15;
    const archY = Math.sin(t * Math.PI * 0.85) * 0.72 - t * t * 1.25;
    fPos.setXYZ(vi, x * taper, archY, t * 4.0);
  }
  frondGeo.computeVertexNormals();

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const frondsPerTree = 9;
  const palmFrondInstanced = new THREE.InstancedMesh(
    frondGeo,
    frondMat,
    palmPositions.length * frondsPerTree
  );
  palmFrondInstanced.castShadow = castShadows;

  const tempColor = new THREE.Color();
  let frondIdx = 0;
  palmPositions.forEach((p, i) => {
    const scaleH = 0.86 + ((i * 37) % 30) / 100;
    const tiltX = (((i * 19) % 10) - 5) * 0.02;
    const tiltZ = (((i * 23) % 10) - 5) * 0.02;

    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(tiltX, (i * 1.1) % (Math.PI * 2), tiltZ);
    dummy.scale.set(scaleH, scaleH, scaleH);
    dummy.updateMatrix();
    trunkInstanced.setMatrixAt(i, dummy.matrix);

    const crownY = 8.05 * scaleH;
    const crownX = p.x + Math.sin(tiltZ) * -crownY * 0.45;
    const crownZ = p.z + Math.sin(tiltX) * crownY * 0.45;

    for (let f = 0; f < frondsPerTree; f++) {
      const upperTier = f >= 6;
      const yaw = (f / (upperTier ? 3 : 6)) * Math.PI * 2 + (i * 0.7) + (upperTier ? 0.5 : 0);
      dummy.position.set(crownX, crownY + (upperTier ? 0.25 : 0), crownZ);
      dummy.rotation.set(upperTier ? -0.35 : 0.08, yaw, 0);
      dummy.scale.setScalar(scaleH * (upperTier ? 0.72 : 0.96 + (f % 2) * 0.08));
      dummy.updateMatrix();
      palmFrondInstanced.setMatrixAt(frondIdx, dummy.matrix);
      // Rich tropical deep emerald-palm hues with natural sunlit variation
      tempColor.setHSL(0.34 + ((i + f) % 4) * 0.014, 0.58, 0.22 + ((i * 3 + f) % 4) * 0.028);
      palmFrondInstanced.setColorAt(frondIdx, tempColor);
      frondIdx++;
    }
  });
  trunkInstanced.instanceMatrix.needsUpdate = true;
  trunkInstanced.computeBoundingSphere();
  palmFrondInstanced.instanceMatrix.needsUpdate = true;
  if (palmFrondInstanced.instanceColor) palmFrondInstanced.instanceColor.needsUpdate = true;
  palmFrondInstanced.computeBoundingSphere();
  worldGroup.add(trunkInstanced, palmFrondInstanced);

  // 10. Instanced Art Deco Coastal Street Lamps
  const lamps = generateLampPositions();
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6.2, 8);
  poleGeo.translate(0, 3.1, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.4, metalness: 0.72 });
  const poleInstanced = new THREE.InstancedMesh(poleGeo, poleMat, lamps.length);

  const bulbGeo = new THREE.SphereGeometry(0.3, 10, 10);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xffa94d,
    emissiveIntensity: 1.7,
  });
  const bulbInstanced = new THREE.InstancedMesh(bulbGeo, bulbMat, lamps.length);

  lamps.forEach((l, i) => {
    dummy.position.set(l.x, 0, l.z);
    dummy.rotation.set(0, l.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInstanced.setMatrixAt(i, dummy.matrix);

    dummy.position.set(l.x, 6.3, l.z);
    dummy.updateMatrix();
    bulbInstanced.setMatrixAt(i, dummy.matrix);
  });
  poleInstanced.instanceMatrix.needsUpdate = true;
  poleInstanced.computeBoundingSphere();
  bulbInstanced.instanceMatrix.needsUpdate = true;
  bulbInstanced.computeBoundingSphere();
  worldGroup.add(poleInstanced, bulbInstanced);

  // 11. Active Objective 3D Golden Beacon Pillar & Ground Ring
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.24, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.7,
      roughness: 0.2,
    })
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.35;

  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 2.1, 44, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconBeam.position.y = 22;
  beaconGroup.add(beaconRing, beaconBeam);
  worldGroup.add(beaconGroup);

  // 12. Sleek Overhead 3D Floating GPS Waypoint Chevron
  const gpsArrow = new THREE.Group();
  const arrowHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.92, 4),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    })
  );
  arrowHead.rotation.x = Math.PI / 2;
  arrowHead.position.z = 0.34;
  const arrowTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.12, 0.45),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
    })
  );
  arrowTail.position.z = -0.22;
  gpsArrow.add(arrowHead, arrowTail);
  worldGroup.add(gpsArrow);

  return {
    worldGroup,
    oceanMesh,
    oceanUniforms,
    palmFrondInstanced,
    beaconGroup,
    beaconRing,
    beaconBeam,
    gpsArrow,
  };
}
