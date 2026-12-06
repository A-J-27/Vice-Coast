import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { SoundEngine } from './audio';
import {
  PARKED_CARS,
  TRAFFIC_LANES,
  getDistrictName,
} from './cityLayout';
import {
  STORY_MISSIONS,
  createMissionRuntime,
  formatObjectiveText,
  getActiveObjectivePoint,
  stepMissionRuntime,
} from './missions';
import {
  type CharacterVisual,
  type CityWorldObjects,
  type VehicleVisual,
  buildViceCoastWorld,
  createCharacterMesh,
  createVehicleMesh,
} from './models';
import { PooledParticleSystem } from './particles';
import { stepEnemyAI, stepOnFootPhysics, stepVehiclePhysics, wrapAngle } from './physics';
import { type ProceduralTexturePack, createProceduralTexturePack } from './textures';
import type {
  CameraMode,
  EnemyArchetype,
  EnemyUnit,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  InputState,
  MinimapBlip,
  MissionRuntime,
  OnFootState,
  PlayerMode,
  VehicleState,
} from './types';

interface TrafficCar {
  laneIdx: number;
  posAlong: number;
  speed: number;
  x: number;
  z: number;
  heading: number;
  visual: VehicleVisual;
}

export interface TouchControlsInput {
  forward: number;
  steer: number;
  handbrake: boolean;
  boost: boolean;
}

const BEST_CASH_KEY = 'vice_coast_best_cash_v1';

// Module-scope reusable scratch math objects (Zero GC in render loop)
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _whiteColor = new THREE.Color(0xffffff);
const _warnColor = new THREE.Color(0xff4422);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ViceCoastEngine {
  private readonly mountEl: HTMLElement;
  private readonly onHudUpdate: (snapshot: HudSnapshot) => void;
  private readonly isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private textures!: ProceduralTexturePack;
  private world!: CityWorldObjects;
  private particles!: PooledParticleSystem;
  private sound = new SoundEngine();

  private phase: GamePhase = 'title';
  private graphicsQuality: GraphicsQuality = 'auto';
  private cameraMode: CameraMode = 'chase';
  private mode: PlayerMode = 'driving';

  private vehicles: VehicleState[] = [];
  private vehicleVisuals = new Map<string, VehicleVisual>();
  private activeVehicleIdx = 0;

  private onFoot: OnFootState = {
    x: 61,
    z: 62,
    heading: Math.PI,
    speed: 0,
    walkPhase: 0,
    jumpY: 0,
    jumpVy: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
  };
  private characterVisual!: CharacterVisual;

  private enemies: EnemyUnit[] = [];
  private enemyVisuals = new Map<string, VehicleVisual>();
  private traffic: TrafficCar[] = [];
  private pickupMeshes: THREE.Group[] = [];

  private missionRt: MissionRuntime = createMissionRuntime(0);
  private cash = 0;
  private bestCash = 0;
  private missionsCompleted = 0;
  private totalElapsed = 0;
  private playerHp = 100;
  private trailingHp = 100;
  private wantedStars = 0;
  private wantedCooldown = 0;
  private bustProgress = 0;
  private outcomeReason: string | null = null;
  private missionTransitionTimer = 0;
  private defeatDelayTimer = 0;

  // Feel & Juice
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private cameraYaw = Math.PI;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private lastTime = 0;
  private frameId = 0;
  private disposed = false;

  // Input buffers
  private keysHeld = new Set<string>();
  private interactQueued = false;
  private jumpQueued = false;
  private cameraQueued = false;
  private touchInput: TouchControlsInput = {
    forward: 0,
    steer: 0,
    handbrake: false,
    boost: false,
  };

  private resizeObserver: ResizeObserver | null = null;

  constructor(mountEl: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.mountEl = mountEl;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareWebGL();
    try {
      const saved = window.localStorage.getItem(BEST_CASH_KEY);
      if (saved) this.bestCash = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      // ignore storage errors
    }

    this.initRendererAndScene();
    this.spawnVehiclesAndTraffic();
    this.setupListeners();
    this.syncBodyState();
    this.emitHud(true);

    this.lastTime = performance.now();
    this.tick();
  }

  private initRendererAndScene(): void {
    const width = Math.max(320, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(240, this.mountEl.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyGraphicsQuality();
    this.renderer.setSize(width, height);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.mountEl.innerHTML = '';
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd88c7a);
    this.scene.fog = new THREE.FogExp2(0xd88f7e, 0.0036);

    // Mandatory studio environment reflection map via RoomEnvironment on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Rich Coral-Gold Vice City Coastal Sunset Sky Dome (sun angled west-southwest for dramatic rim lighting!)
    const sky = new Sky();
    sky.scale.setScalar(1800);
    this.scene.add(sky);
    const skyUniforms = sky.material.uniforms;
    skyUniforms['turbidity'].value = 9.5;
    skyUniforms['rayleigh'].value = 3.1;
    skyUniforms['mieCoefficient'].value = 0.007;
    skyUniforms['mieDirectionalG'].value = 0.78;
    const sunPos = new THREE.Vector3();
    const phi = THREE.MathUtils.degToRad(90 - 11);
    const theta = THREE.MathUtils.degToRad(-65);
    sunPos.setFromSphericalCoords(1, phi, theta);
    skyUniforms['sunPosition'].value.copy(sunPos);

    // Balanced Warm/Cool Coastal Sunset Lighting (zero blown-out highlights!)
    const hemi = new THREE.HemisphereLight(0x7cc4e8, 0xb88463, 0.72);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xffb87a, 1.65);
    this.sunLight.position.set(-75, 52, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool ocean bounce rim light (unshadowed)
    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.55);
    rimLight.position.set(-70, 35, 80);
    this.scene.add(rimLight);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.3, 950);
    this.camera.position.set(78, 12, 82);
    _currentLookAt.set(58, 4, 24);
    this.camera.lookAt(_currentLookAt);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTexturePack(maxAniso);
    this.world = buildViceCoastWorld(this.textures, !this.isSoftwareGl);
    this.scene.add(this.world.worldGroup);

    this.particles = new PooledParticleSystem();
    this.scene.add(this.particles.mesh);

    this.characterVisual = createCharacterMesh(this.textures.contactShadowMap);
    this.characterVisual.group.visible = false;
    this.scene.add(this.characterVisual.group);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private spawnVehiclesAndTraffic(): void {
    // Clear existing vehicles
    for (const vis of this.vehicleVisuals.values()) {
      this.scene.remove(vis.group);
    }
    this.vehicleVisuals.clear();

    this.vehicles = PARKED_CARS.map((p, idx) => ({
      id: p.id,
      name: p.name,
      x: p.x,
      z: p.z,
      heading: p.heading,
      speed: 0,
      lateralSpeed: 0,
      steerAngle: 0,
      hp: 100,
      maxHp: 100,
      nitro: 100,
      isPlayerOwned: idx === 0,
      color: p.color,
      accentColor: p.accentColor,
      style: p.style,
      wheelSpin: 0,
      hitFlash: 0,
      wrecked: false,
    }));

    for (const v of this.vehicles) {
      const vis = createVehicleMesh(
        v.style,
        v.color,
        v.accentColor,
        this.textures.contactShadowMap,
        !this.isSoftwareGl
      );
      vis.group.position.set(v.x, 0, v.z);
      vis.group.rotation.y = v.heading;
      this.scene.add(vis.group);
      this.vehicleVisuals.set(v.id, vis);
    }

    // Spawn ambient coastal civilian traffic (only once)
    if (this.traffic.length === 0) {
      const trafficColors = [0x38bdf8, 0xfef08a, 0xf9a8d4, 0x34d399, 0xe2e8f0, 0xfb923c];
      for (let i = 0; i < 10; i++) {
        const laneIdx = i % TRAFFIC_LANES.length;
        const lane = TRAFFIC_LANES[laneIdx];
        const posAlong = lane.min + ((i * 29 + 14) % (lane.max - lane.min));
        const style = i % 3 === 0 ? 'suv' : 'sedan';
        const vis = createVehicleMesh(
          style,
          trafficColors[i % trafficColors.length],
          0xffffff,
          this.textures.contactShadowMap,
          false
        );
        const x = lane.axis === 'z' ? lane.coord : posAlong;
        const z = lane.axis === 'z' ? posAlong : lane.coord;
        const heading =
          lane.axis === 'z' ? (lane.dir > 0 ? 0 : Math.PI) : lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        vis.group.position.set(x, 0, z);
        vis.group.rotation.y = heading;
        this.scene.add(vis.group);
        this.traffic.push({
          laneIdx,
          posAlong,
          speed: 9 + (i % 4) * 2.1,
          x,
          z,
          heading,
          visual: vis,
        });
      }
    }
  }

  private clearEnemies(): void {
    for (const vis of this.enemyVisuals.values()) {
      this.scene.remove(vis.group);
    }
    this.enemyVisuals.clear();
    this.enemies = [];
  }

  private clearPickupMeshes(): void {
    for (const m of this.pickupMeshes) {
      this.scene.remove(m);
    }
    this.pickupMeshes = [];
  }

  private buildMissionPickupMeshes(): void {
    this.clearPickupMeshes();
    const caseGeo = new THREE.BoxGeometry(1.15, 0.72, 0.45);
    const caseMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.75,
    });
    const ringGeo = new THREE.RingGeometry(1.4, 1.85, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });

    for (const t of this.missionRt.targets) {
      if (t.kind !== 'pickup') continue;
      const g = new THREE.Group();
      const box = new THREE.Mesh(caseGeo, caseMat);
      box.position.y = 1.25;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.08;
      g.add(box, ring);
      g.position.set(t.x, 0, t.z);
      g.userData.targetId = t.id;
      this.scene.add(g);
      this.pickupMeshes.push(g);
    }
  }

  private spawnEnemyUnit(
    archetype: EnemyArchetype,
    x: number,
    z: number,
    isMissionTarget: boolean
  ): void {
    const id = `enemy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const style =
      archetype === 'patrol' ? 'cruiser' : archetype === 'interceptor' ? 'muscle' : 'suv';
    const color =
      archetype === 'patrol'
        ? 0x111827
        : archetype === 'interceptor'
          ? 0x1d4ed8
          : 0x18181b;
    const accent =
      archetype === 'patrol' ? 0xf8fafc : archetype === 'interceptor' ? 0x38bdf8 : 0xef4444;
    const maxHp = archetype === 'rammer' ? 90 : archetype === 'interceptor' ? 70 : 65;

    const unit: EnemyUnit = {
      id,
      archetype,
      x,
      z,
      heading: Math.atan2(this.getPlayerPos().x - x, this.getPlayerPos().z - z),
      speed: 10,
      hp: maxHp,
      maxHp,
      wheelSpin: 0,
      hitFlash: 0,
      telegraphTimer: 0,
      chargeTimer: 0,
      cooldownTimer: 1.5,
      koTimer: 0,
      isMissionTarget,
      active: true,
      color,
    };

    const vis = createVehicleMesh(
      style,
      color,
      accent,
      this.textures.contactShadowMap,
      !this.isSoftwareGl
    );
    vis.group.position.set(x, 0, z);
    vis.group.rotation.y = unit.heading;
    this.scene.add(vis.group);

    this.enemies.push(unit);
    this.enemyVisuals.set(id, vis);
  }

  private setupMission(missionIndex: number, resetPosition: boolean): void {
    this.missionRt = createMissionRuntime(missionIndex);
    this.clearEnemies();
    this.buildMissionPickupMeshes();

    this.playerHp = 100;
    this.trailingHp = 100;
    this.bustProgress = 0;
    this.wantedStars = this.missionRt.mission.startWanted;
    this.wantedCooldown = 0;
    this.missionTransitionTimer = 0;

    if (resetPosition) {
      this.mode = 'driving';
      this.activeVehicleIdx = 0;
      const hero = this.vehicles[0];
      hero.x = PARKED_CARS[0].x;
      hero.z = PARKED_CARS[0].z;
      hero.heading = PARKED_CARS[0].heading;
      hero.speed = 0;
      hero.lateralSpeed = 0;
      hero.nitro = 100;
      hero.hp = 100;
      hero.wrecked = false;
      this.characterVisual.group.visible = false;
      this.cameraYaw = hero.heading;
    } else {
      const car = this.vehicles[this.activeVehicleIdx];
      car.hp = 100;
      car.nitro = 100;
    }

    // Spawn mission-specific rivals or police pursuit units
    const m = this.missionRt.mission;
    if (m.kind === 'takedown') {
      this.spawnEnemyUnit('interceptor', 24, -24, true);
      this.spawnEnemyUnit('patrol', -24, 24, true);
      this.spawnEnemyUnit('rammer', -24, -48, true);
    } else if (m.kind === 'finale') {
      this.spawnEnemyUnit('interceptor', -24, -24, true);
      this.spawnEnemyUnit('rammer', 24, -72, true);
    }

    this.syncWantedPursuers();
    this.emitHud(true);
  }

  private syncWantedPursuers(): void {
    const activePolice = this.enemies.filter((e) => e.active && !e.isMissionTarget);
    const targetCount = Math.min(4, this.wantedStars);
    if (activePolice.length >= targetCount) return;

    const p = this.getPlayerPos();
    const spawnRing = [
      { x: -24, z: -24 },
      { x: 24, z: 24 },
      { x: -72, z: 24 },
      { x: 24, z: -72 },
    ];
    const archetypes: EnemyArchetype[] = ['patrol', 'interceptor', 'rammer', 'patrol'];
    for (let i = activePolice.length; i < targetCount; i++) {
      // Pick spawn intersection far enough from player (>= 34m) so they roll in visibly
      let chosen = spawnRing[i % spawnRing.length];
      for (const s of spawnRing) {
        if (Math.hypot(s.x - p.x, s.z - p.z) >= 34) {
          chosen = s;
          break;
        }
      }
      this.spawnEnemyUnit(archetypes[i % archetypes.length], chosen.x, chosen.z, false);
    }
  }

  // ---- Public API for React Game Shell ----

  public startNewGame(startMissionIdx = 0, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.sound.unlock();
    }
    this.sound.setPaused(false);
    this.keysHeld.clear();
    this.interactQueued = false;
    this.jumpQueued = false;
    this.cameraQueued = false;

    this.cash = 0;
    this.missionsCompleted = 0;
    this.totalElapsed = 0;
    this.outcomeReason = null;
    this.defeatDelayTimer = 0;
    this.phase = 'playing';

    this.spawnVehiclesAndTraffic();
    this.setupMission(startMissionIdx, true);

    // Snap camera immediately behind hero car on Ocean Drive looking north at skyline & beacon!
    const hero = this.vehicles[0];
    this.camera.position.set(hero.x, 4.8, hero.z + 10.5);
    _currentLookAt.set(hero.x, 1.8, hero.z - 8);
    this.camera.lookAt(_currentLookAt);

    this.syncBodyState();
    this.emitHud(true);
  }

  public restartCurrentMission(): void {
    this.sound.unlock();
    this.sound.setPaused(false);
    this.keysHeld.clear();
    this.outcomeReason = null;
    this.defeatDelayTimer = 0;
    this.phase = 'playing';
    this.setupMission(this.missionRt.missionIndex, true);
    this.syncBodyState();
    this.emitHud(true);
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.sound.setPaused(paused);
    if (paused) {
      this.keysHeld.clear();
    }
    this.syncBodyState();
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.sound.setPaused(true);
    this.keysHeld.clear();
    this.clearEnemies();
    this.syncBodyState();
    this.emitHud(true);
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    return next;
  }

  public cycleCameraMode(): void {
    this.cameraMode =
      this.cameraMode === 'chase' ? 'close' : this.cameraMode === 'close' ? 'wide' : 'chase';
    this.emitHud(true);
  }

  public triggerInteract(): void {
    this.sound.unlock();
    this.interactQueued = true;
  }

  public triggerJump(): void {
    this.sound.unlock();
    this.jumpQueued = true;
  }

  public setTouchInput(partial: Partial<TouchControlsInput>): void {
    this.sound.unlock();
    Object.assign(this.touchInput, partial);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    this.applyGraphicsQuality();
  }

  private applyGraphicsQuality(): void {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (this.graphicsQuality === 'ultra') {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
    } else if (this.graphicsQuality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
    } else {
      // 'auto' — adapts gracefully for high-DPI mobile tablets & desktops
      const isCompact = window.innerWidth < 820;
      this.renderer.setPixelRatio(Math.min(dpr, isCompact ? 1.5 : 2));
      this.renderer.shadowMap.enabled = true;
    }
  }

  private syncBodyState(): void {
    const attr =
      this.phase === 'victory' || this.phase === 'gameover' ? 'gameover' : this.phase;
    document.body.dataset.state = attr;
  }

  private getPlayerPos(): { x: number; z: number; heading: number } {
    if (this.mode === 'driving') {
      const v = this.vehicles[this.activeVehicleIdx];
      return { x: v.x, z: v.z, heading: v.heading };
    }
    return { x: this.onFoot.x, z: this.onFoot.z, heading: this.onFoot.heading };
  }

  private findNearestVehicle(maxDist: number): { index: number; name: string } | null {
    const px = this.onFoot.x;
    const pz = this.onFoot.z;
    let bestIdx = -1;
    let bestDist = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(v.x - px, v.z - pz);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? { index: bestIdx, name: this.vehicles[bestIdx].name } : null;
  }

  private handleEnterExitVehicle(): void {
    if (this.mode === 'driving') {
      const car = this.vehicles[this.activeVehicleIdx];
      // Step out to the left side of the vehicle cleanly
      const sideX = Math.cos(car.heading) * 2.5;
      const sideZ = -Math.sin(car.heading) * 2.5;
      this.onFoot.x = car.x + sideX;
      this.onFoot.z = car.z + sideZ;
      this.onFoot.heading = car.heading;
      this.onFoot.speed = 0;
      this.onFoot.jumpY = 0;
      this.onFoot.grounded = true;
      car.speed *= 0.25;
      this.mode = 'onfoot';
      this.characterVisual.group.visible = true;
      this.sound.playCarDoor();
      this.emitHud(true);
    } else {
      const near = this.findNearestVehicle(6.0);
      if (near) {
        this.activeVehicleIdx = near.index;
        this.mode = 'driving';
        this.characterVisual.group.visible = false;
        this.sound.playCarDoor();
        this.emitHud(true);
      }
    }
  }

  // ---- Input & Lifecycle Listeners ----

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewGame(0);
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.keysHeld.has(code)) {
      if (code === 'KeyE' || code === 'KeyF') this.interactQueued = true;
      if (code === 'Space') this.jumpQueued = true;
      if (code === 'KeyC') this.cameraQueued = true;
      if (code === 'KeyM') this.toggleMute();
      if (code === 'KeyR') this.restartCurrentMission();
    }
    this.sound.unlock();
    this.keysHeld.add(code);
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private readonly handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.touchInput.forward = 0;
    this.touchInput.steer = 0;
    this.touchInput.handbrake = false;
    this.touchInput.boost = false;
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleWindowBlur();
    }
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.cancelLoop();
  };

  private readonly handleContextRestored = (): void => {
    this.lastTime = performance.now();
    this.tick();
  };

  private setupListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => {
      const w = Math.max(320, this.mountEl.clientWidth || window.innerWidth);
      const h = Math.max(240, this.mountEl.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.applyGraphicsQuality();
    });
    this.resizeObserver.observe(this.mountEl);
  }

  // ---- Main Simulation & Render Loop ----

  private gatherInput(): InputState {
    let forward = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) forward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) forward -= 1;

    let steer = 0;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steer += 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steer -= 1;

    // Combine keyboard & touch seamlessly
    if (Math.abs(this.touchInput.forward) > 0.02) forward = this.touchInput.forward;
    if (Math.abs(this.touchInput.steer) > 0.02) steer = this.touchInput.steer;

    const handbrake = this.keysHeld.has('Space') || this.touchInput.handbrake;
    const boost =
      this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.touchInput.boost;

    const interactJustPressed = this.interactQueued;
    const cameraJustPressed = this.cameraQueued;
    this.interactQueued = false;
    this.cameraQueued = false;

    return {
      forward: Math.max(-1, Math.min(1, forward)),
      steer: Math.max(-1, Math.min(1, steer)),
      handbrake,
      boost,
      interactJustPressed,
      cameraJustPressed,
    };
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.world.oceanUniforms.uTime.value = this.elapsed;

    // Ambient traffic always cruises so Title Screen and city feel alive!
    this.updateTraffic(dt);
    this.particles.update(dt);

    if (this.phase === 'title') {
      // Smooth golden-hour Ocean Drive live camera tour
      const tourAngle = this.elapsed * 0.16;
      const camX = 76 + Math.sin(tourAngle * 0.7) * 8;
      const camZ = 78 - ((this.elapsed * 5.2) % 90);
      this.camera.position.set(camX, 11.5 + Math.sin(tourAngle) * 2.2, camZ);
      _currentLookAt.set(48, 5.5, camZ - 32);
      this.camera.lookAt(_currentLookAt);
      this.world.beaconGroup.visible = false;
      this.world.gpsArrow.visible = false;
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Brief dramatic slow beat before Game Over modal opens
    if (this.defeatDelayTimer > 0) {
      this.defeatDelayTimer = Math.max(0, this.defeatDelayTimer - dt);
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.4);
      if (this.defeatDelayTimer === 0) {
        this.phase = 'gameover';
        this.sound.setPaused(true);
        this.syncBodyState();
        this.emitHud(true);
      }
      return;
    }

    this.totalElapsed += dt;

    // Sim-level hitstop freeze (35-65ms on heavy ram impacts while visuals/shake still render!)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.6);
      this.updateCamera(dt, false);
      return;
    }

    const input = this.gatherInput();
    const jumpPressed = this.jumpQueued;
    this.jumpQueued = false;

    if (input.cameraJustPressed) {
      this.cycleCameraMode();
    }
    if (input.interactJustPressed) {
      this.handleEnterExitVehicle();
    }

    let isBoosting = false;
    let playerSpeed = 0;
    let playerVelX = 0;
    let playerVelZ = 0;

    if (this.mode === 'driving') {
      const car = this.vehicles[this.activeVehicleIdx];
      const res = stepVehiclePhysics(car, input, dt);
      isBoosting = res.boosting;
      playerSpeed = car.speed;
      playerVelX = Math.sin(car.heading) * car.speed;
      playerVelZ = Math.cos(car.heading) * car.speed;

      if (res.collided && res.impactSpeed > 9) {
        const dmg = Math.min(18, Math.round((res.impactSpeed - 8) * 0.55));
        this.applyPlayerDamage(dmg);
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.48);
        this.hitstopTimer = 0.04;
        this.sound.playImpact(res.impactSpeed / 26);
        this.particles.emitBurst(car.x, 0.9, car.z, 12, 0xfbbf24, 9, 0.5, 0.38);
      }

      if (res.drifting && Math.random() < 0.45) {
        const rearX = car.x - Math.sin(car.heading) * 1.9;
        const rearZ = car.z - Math.cos(car.heading) * 1.9;
        this.particles.emitBurst(rearX, 0.35, rearZ, 1, 0xe2e8f0, 2.2, 0.72, 0.42);
      }

      if (res.boosting && Math.random() < 0.6) {
        const rearX = car.x - Math.sin(car.heading) * 2.4;
        const rearZ = car.z - Math.cos(car.heading) * 2.4;
        this.particles.emitBurst(rearX, 0.45, rearZ, 2, 0x38bdf8, 4.5, 0.45, 0.25);
      }

      // Traffic collision bumps (gentle bounce + sparks)
      for (const tc of this.traffic) {
        const dist = Math.hypot(car.x - tc.x, car.z - tc.z);
        if (dist < 3.6) {
          const pushX = (car.x - tc.x) / Math.max(0.1, dist);
          const pushZ = (car.z - tc.z) / Math.max(0.1, dist);
          car.x += pushX * (3.7 - dist);
          car.z += pushZ * (3.7 - dist);
          if (Math.abs(car.speed) > 12) {
            car.speed *= 0.65;
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.3);
            this.sound.playImpact(0.5);
            this.particles.emitBurst((car.x + tc.x) / 2, 0.8, (car.z + tc.z) / 2, 8, 0xfef08a, 7, 0.4, 0.3);
          }
        }
      }
    } else {
      const footRes = stepOnFootPhysics(this.onFoot, input, this.cameraYaw, jumpPressed, dt);
      playerSpeed = this.onFoot.speed;
      playerVelX = Math.sin(this.onFoot.heading) * this.onFoot.speed;
      playerVelZ = Math.cos(this.onFoot.heading) * this.onFoot.speed;
      if (footRes.jumped) {
        this.particles.emitBurst(this.onFoot.x, 0.2, this.onFoot.z, 4, 0xf1f5f9, 3, 0.35, 0.28);
      }
    }

    // Update vehicle visuals
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const vis = this.vehicleVisuals.get(v.id);
      if (!vis) continue;
      vis.group.position.set(v.x, 0, v.z);
      vis.group.rotation.y = v.heading;
      // Subtle body roll on steering
      vis.group.rotation.z = -v.steerAngle * Math.min(1, Math.abs(v.speed) / 22) * 0.09;
      for (const w of vis.wheels) w.rotation.x = v.wheelSpin;
      for (const fp of vis.frontWheelPivots) fp.rotation.y = v.steerAngle;
      const activeBoost = i === this.activeVehicleIdx && this.mode === 'driving' && isBoosting;
      for (const fl of vis.nitroFlames) {
        fl.visible = activeBoost;
        if (activeBoost) fl.scale.setScalar(0.85 + Math.sin(this.elapsed * 42) * 0.25);
      }
    }

    // Update on-foot articulated character visual
    if (this.mode === 'onfoot') {
      const cv = this.characterVisual;
      cv.group.position.set(this.onFoot.x, this.onFoot.jumpY, this.onFoot.z);
      cv.group.rotation.y = this.onFoot.heading;
      const swing = Math.sin(this.onFoot.walkPhase) * Math.min(1, this.onFoot.speed / 6) * 0.65;
      cv.leftLeg.rotation.x = swing;
      cv.rightLeg.rotation.x = -swing;
      cv.leftArm.rotation.x = -swing * 0.8;
      cv.rightArm.rotation.x = swing * 0.8;
      // Subtle squash/stretch on jump
      const stretchY = this.onFoot.grounded ? 1 : 1.08;
      const squashXZ = this.onFoot.grounded ? 1 : 0.94;
      cv.torso.scale.set(squashXZ, stretchY, squashXZ);
    }

    // Update enemies (3 distinct archetypes + windup telegraphs + KO topple)
    const pPos = this.getPlayerPos();
    let closestPoliceDist = Infinity;
    let activeRivalCount = 0;
    const rivalPositions: Array<{ x: number; z: number }> = [];

    for (const enemy of this.enemies) {
      if (!enemy.active) continue;
      const evt = stepEnemyAI(
        enemy,
        pPos,
        { x: playerVelX, z: playerVelZ },
        playerSpeed,
        this.mode === 'driving',
        dt
      );

      if (evt.telegraphStarted) {
        this.sound.playTelegraphHorn();
      }
      if (evt.hitPlayer) {
        if (evt.ramDamageToEnemy >= 25) {
          this.hitstopTimer = 0.055;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
          this.particles.emitBurst(enemy.x, 1.0, enemy.z, 18, 0xfb923c, 12, 0.58, 0.45);
        } else {
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
          this.particles.emitBurst(enemy.x, 0.9, enemy.z, 10, 0xfef08a, 8, 0.45, 0.35);
        }
        this.sound.playImpact(0.85);
        if (evt.damageToPlayer > 0) {
          this.applyPlayerDamage(evt.damageToPlayer);
        }
        if (enemy.hp <= 0) {
          this.cash += 2500;
          this.sound.playPickup();
          this.particles.emitBurst(enemy.x, 1.3, enemy.z, 24, 0xf97316, 14, 0.72, 0.6);
        }
      }

      if (enemy.active) {
        if (enemy.isMissionTarget && enemy.hp > 0) {
          activeRivalCount++;
          rivalPositions.push({ x: enemy.x, z: enemy.z });
        } else if (!enemy.isMissionTarget && enemy.hp > 0) {
          const d = Math.hypot(enemy.x - pPos.x, enemy.z - pPos.z);
          if (d < closestPoliceDist) closestPoliceDist = d;
        }
      }

      const vis = this.enemyVisuals.get(enemy.id);
      if (vis) {
        if (!enemy.active) {
          vis.group.visible = false;
        } else {
          vis.group.visible = true;
          vis.group.position.set(enemy.x, 0, enemy.z);
          vis.group.rotation.y = enemy.heading;
          // KO topple roll animation
          if (enemy.koTimer > 0) {
            const p = 1 - enemy.koTimer / 0.48;
            vis.group.rotation.z = p * 1.15;
            vis.group.position.y = Math.sin(p * Math.PI) * 1.1;
          } else {
            vis.group.rotation.z = 0;
          }
          for (const w of vis.wheels) w.rotation.x = enemy.wheelSpin;

          // Hit flash or Rammer windup telegraph visual flare!
          if (enemy.hitFlash > 0) {
            vis.bodyMat.color.copy(_whiteColor);
          } else if (enemy.telegraphTimer > 0) {
            const pulse = Math.sin(this.elapsed * 32) > 0;
            vis.bodyMat.color.copy(pulse ? _warnColor : vis.baseColor);
            vis.headlights.emissiveIntensity = pulse ? 4.5 : 2.0;
          } else {
            vis.bodyMat.color.copy(vis.baseColor);
            vis.headlights.emissiveIntensity = 1.8;
          }

          // Alternating flashing red/blue police lightbar
          if (vis.lightbarRed && vis.lightbarBlue) {
            const flash = Math.floor(this.elapsed * 10) % 2 === 0;
            vis.lightbarRed.emissiveIntensity = flash ? 3.5 : 0.2;
            vis.lightbarBlue.emissiveIntensity = flash ? 0.2 : 3.5;
          }
        }
      }
    }

    // Police bust check when player is cornered & almost stopped near cops
    if (this.wantedStars > 0 && closestPoliceDist < 7.5 && Math.abs(playerSpeed) < 3.5) {
      this.bustProgress = Math.min(1, this.bustProgress + dt * 0.42);
      if (this.bustProgress >= 1) {
        this.triggerDefeat('BUSTED — Police boxed you in before you could escape.');
        return;
      }
    } else {
      this.bustProgress = Math.max(0, this.bustProgress - dt * 0.65);
    }

    // Wanted cooldown when player outruns police (distance > 42m)
    if (this.wantedStars > 0 && closestPoliceDist > 42) {
      this.wantedCooldown += dt;
      if (this.wantedCooldown >= 12) {
        this.wantedCooldown = 0;
        this.wantedStars = Math.max(0, this.wantedStars - 1);
      }
    } else {
      this.wantedCooldown = Math.max(0, this.wantedCooldown - dt * 0.5);
    }
    this.syncWantedPursuers();

    // Step Mission State Machine
    if (this.missionTransitionTimer > 0) {
      this.missionTransitionTimer = Math.max(0, this.missionTransitionTimer - dt);
      if (this.missionTransitionTimer === 0) {
        const nextIdx = this.missionRt.missionIndex + 1;
        if (nextIdx >= STORY_MISSIONS.length) {
          this.phase = 'victory';
          this.sound.setPaused(true);
          this.saveBestCash();
          this.syncBodyState();
          this.emitHud(true);
          return;
        }
        this.setupMission(nextIdx, false);
      }
    } else {
      const mRes = stepMissionRuntime(this.missionRt, pPos, dt, activeRivalCount);
      if (mRes.targetCollected) {
        this.sound.playPickup();
        this.cash += 2000;
        this.particles.emitBurst(pPos.x, 1.5, pPos.z, 16, 0xfbbf24, 10, 0.55, 0.5);
      }
      if (mRes.missionCompleted) {
        this.cash += mRes.rewardEarned;
        this.missionsCompleted = Math.max(this.missionsCompleted, this.missionRt.missionIndex + 1);
        this.saveBestCash();
        this.sound.playMissionPassed();
        this.wantedStars = 0;
        this.clearEnemies();
        this.particles.emitBurst(pPos.x, 2.2, pPos.z, 28, 0xfde047, 13, 0.7, 0.7);
        this.missionRt.bannerText = 'MISSION PASSED!';
        this.missionRt.bannerSubtext = `+$${mRes.rewardEarned.toLocaleString()} · Preparing next mission...`;
        this.missionRt.bannerTimer = 2.6;
        this.missionTransitionTimer = 2.6;
        this.emitHud(true);
      } else if (mRes.missionFailed) {
        this.triggerDefeat(mRes.failReason || 'Mission Failed');
        return;
      }
    }

    // Update pickup briefcase rotation & visibility
    for (const pm of this.pickupMeshes) {
      const target = this.missionRt.targets.find((t) => t.id === pm.userData.targetId);
      pm.visible = Boolean(target && !target.collected);
      if (pm.visible) {
        pm.children[0].rotation.y = this.elapsed * 2.2;
        pm.children[0].position.y = 1.2 + Math.sin(this.elapsed * 3.4) * 0.25;
      }
    }

    // Update 3D Golden Objective Beacon & Overhead GPS Arrow
    const activeObj = getActiveObjectivePoint(this.missionRt, pPos, rivalPositions);
    if (activeObj && this.missionTransitionTimer <= 0) {
      this.world.beaconGroup.visible = true;
      this.world.beaconGroup.position.set(activeObj.x, 0, activeObj.z);
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.12;
      this.world.beaconRing.scale.set(pulse, pulse, 1);

      this.world.gpsArrow.visible = true;
      const arrowY = this.mode === 'driving' ? 3.55 : 2.95 + this.onFoot.jumpY;
      this.world.gpsArrow.position.set(pPos.x, arrowY + Math.sin(this.elapsed * 5) * 0.1, pPos.z);
      this.world.gpsArrow.rotation.y = Math.atan2(activeObj.x - pPos.x, activeObj.z - pPos.z);
    } else {
      this.world.beaconGroup.visible = false;
      this.world.gpsArrow.visible = false;
    }

    // Trailing HP bar smooth catchup
    this.trailingHp += (this.playerHp - this.trailingHp) * (1 - Math.exp(-3.5 * dt));
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.45);

    // Move sun shadow frustum with player so shadows stay ultra-sharp across the whole city
    this.sunLight.position.set(pPos.x - 65, 52, pPos.z + 42);
    this.sunLight.target.position.set(pPos.x, 0, pPos.z);

    this.sound.updateContinuous(
      Math.abs(playerSpeed),
      this.mode === 'driving',
      isBoosting,
      this.wantedStars,
      this.elapsed
    );

    this.updateCamera(dt, isBoosting);
  }

  private applyPlayerDamage(amount: number): void {
    if (amount <= 0 || this.defeatDelayTimer > 0) return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    if (this.playerHp <= 0) {
      this.triggerDefeat('WASTED — Your vehicle took too much damage.');
    }
  }

  private triggerDefeat(reason: string): void {
    if (this.defeatDelayTimer > 0 || this.phase === 'gameover') return;
    this.outcomeReason = reason;
    this.saveBestCash();
    this.sound.playDefeat();
    this.defeatDelayTimer = 0.55;
    this.cameraTrauma = 0.85;
    this.emitHud(true);
  }

  private saveBestCash(): void {
    if (this.cash > this.bestCash) {
      this.bestCash = this.cash;
      try {
        window.localStorage.setItem(BEST_CASH_KEY, String(this.bestCash));
      } catch {
        // ignore
      }
    }
  }

  private updateTraffic(dt: number): void {
    for (const tc of this.traffic) {
      const lane = TRAFFIC_LANES[tc.laneIdx];
      tc.posAlong += lane.dir * tc.speed * dt;
      if (lane.dir > 0 && tc.posAlong > lane.max) tc.posAlong = lane.min;
      if (lane.dir < 0 && tc.posAlong < lane.min) tc.posAlong = lane.max;
      tc.x = lane.axis === 'z' ? lane.coord : tc.posAlong;
      tc.z = lane.axis === 'z' ? tc.posAlong : lane.coord;
      tc.visual.group.position.set(tc.x, 0, tc.z);
      for (const w of tc.visual.wheels) w.rotation.x += tc.speed * dt * 2.1;
    }
  }

  private updateCamera(dt: number, boosting: boolean): void {
    const p = this.getPlayerPos();
    const targetYaw = p.heading;
    const yawDiff = wrapAngle(targetYaw - this.cameraYaw);
    this.cameraYaw = wrapAngle(this.cameraYaw + yawDiff * (1 - Math.exp(-5.5 * dt)));

    const dist =
      this.mode === 'onfoot'
        ? 6.4
        : this.cameraMode === 'close'
          ? 7.2
          : this.cameraMode === 'wide'
            ? 14.5
            : 10.2;
    const height =
      this.mode === 'onfoot'
        ? 3.1
        : this.cameraMode === 'close'
          ? 3.1
          : this.cameraMode === 'wide'
            ? 6.8
            : 4.5;

    _desiredCamPos.set(
      p.x - Math.sin(this.cameraYaw) * dist,
      height + (this.mode === 'onfoot' ? this.onFoot.jumpY * 0.45 : 0),
      p.z - Math.cos(this.cameraYaw) * dist
    );

    const lookAhead = this.mode === 'driving' ? 8.5 : 3.5;
    _desiredLookAt.set(
      p.x + Math.sin(this.cameraYaw) * lookAhead,
      this.mode === 'driving' ? 1.6 : 1.7 + this.onFoot.jumpY * 0.5,
      p.z + Math.cos(this.cameraYaw) * lookAhead
    );

    const posAlpha = 1 - Math.exp(-9.5 * dt);
    const lookAlpha = 1 - Math.exp(-12 * dt);
    this.camera.position.lerp(_desiredCamPos, posAlpha);
    _currentLookAt.lerp(_desiredLookAt, lookAlpha);

    // Subtle speed FOV kick on Nitro Boost
    const targetFov = boosting ? 73 : this.cameraMode === 'wide' ? 68 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    // Decaying trauma^2 camera shake
    if (this.cameraTrauma > 0.01) {
      const shake = this.cameraTrauma * this.cameraTrauma * 0.55;
      this.camera.position.x += Math.sin(this.elapsed * 58) * shake;
      this.camera.position.y += Math.cos(this.elapsed * 49) * shake * 0.7;
    }

    this.camera.lookAt(_currentLookAt);
  }

  private emitHud(force = false): void {
    const p = this.getPlayerPos();
    const rivalPositions: Array<{ x: number; z: number }> = [];
    const blips: MinimapBlip[] = [];

    for (const e of this.enemies) {
      if (!e.active || e.hp <= 0) continue;
      if (e.isMissionTarget) {
        rivalPositions.push({ x: e.x, z: e.z });
        blips.push({ x: e.x, z: e.z, kind: 'rival' });
      } else {
        blips.push({ x: e.x, z: e.z, kind: 'enemy' });
      }
    }

    for (let i = 0; i < this.vehicles.length; i++) {
      if (this.mode === 'driving' && i === this.activeVehicleIdx) continue;
      blips.push({ x: this.vehicles[i].x, z: this.vehicles[i].z, kind: 'vehicle' });
    }

    const activeObj = getActiveObjectivePoint(this.missionRt, p, rivalPositions);
    if (activeObj) {
      blips.push({ x: activeObj.x, z: activeObj.z, kind: 'objective' });
    }

    const activeCar = this.vehicles[this.activeVehicleIdx];
    const nearCar = this.mode === 'onfoot' ? this.findNearestVehicle(6.0) : null;
    const distanceMeters = activeObj ? Math.round(Math.hypot(activeObj.x - p.x, activeObj.z - p.z)) : 0;

    if (!force && this.hudEmitAccum < 0.085) return;
    this.hudEmitAccum = 0;

    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      missionIndex: this.missionRt.missionIndex,
      missionTotal: STORY_MISSIONS.length,
      missionTitle: this.missionRt.mission.title,
      objectiveText: formatObjectiveText(this.missionRt),
      distanceMeters,
      timeRemaining: Math.ceil(this.missionRt.timeRemaining),
      cash: this.cash,
      bestCash: Math.max(this.bestCash, this.cash),
      hp: Math.round(this.playerHp),
      maxHp: 100,
      trailingHp: Math.round(this.trailingHp),
      nitro: Math.round(activeCar.nitro),
      speedKmh: this.mode === 'driving' ? Math.round(Math.abs(activeCar.speed) * 4.4) : 0,
      wantedStars: this.wantedStars,
      wantedCooldownRatio: Math.min(1, this.wantedCooldown / 12),
      district: getDistrictName(p.x, p.z),
      nearVehicleName: nearCar ? nearCar.name : null,
      activeVehicleName: activeCar.name,
      cameraMode: this.cameraMode,
      bannerText: this.missionRt.bannerText,
      bannerSubtext: this.missionRt.bannerSubtext,
      outcomeReason: this.outcomeReason,
      totalElapsed: Math.round(this.totalElapsed),
      missionsCompleted: this.missionsCompleted,
      playerX: p.x,
      playerZ: p.z,
      playerHeading: p.heading,
      blips,
      lowHpWarning: this.playerHp <= 28,
      bustProgress: this.bustProgress,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private readonly tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.phase === 'playing') {
      this.emitHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private cancelLoop(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelLoop();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.resizeObserver?.disconnect();

    this.sound.dispose();
    this.particles.dispose();
    this.textures.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
