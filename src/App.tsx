import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { type TouchControlsInput, ViceCoastEngine } from './game/ViceCoastEngine';
import type { GraphicsQuality, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'driving',
  missionIndex: 0,
  missionTotal: 5,
  missionTitle: 'Sunset Delivery',
  objectiveText: 'Reach Ocean Drive Gate 1 (1/2)',
  distanceMeters: 0,
  timeRemaining: 75,
  cash: 0,
  bestCash: 0,
  hp: 100,
  maxHp: 100,
  trailingHp: 100,
  nitro: 100,
  speedKmh: 0,
  wantedStars: 0,
  wantedCooldownRatio: 0,
  district: 'Ocean Drive',
  nearVehicleName: null,
  activeVehicleName: 'Banshee GT',
  cameraMode: 'chase',
  bannerText: null,
  bannerSubtext: null,
  outcomeReason: null,
  totalElapsed: 0,
  missionsCompleted: 0,
  playerX: 64,
  playerZ: 62,
  playerHeading: Math.PI,
  blips: [],
  lowHpWarning: false,
  bustProgress: 0,
};

function detectTouchCapable(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 768
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ViceCoastEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('auto');
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => detectTouchCapable());

  // Mount Three.js WebGL engine ONCE in isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ViceCoastEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    // Support ?autostart=1 query parameter for instant entry & automated verification
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame(0, false);
    }

    // Auto-enable touch pads if user taps on a hybrid touchscreen tablet/laptop
    const handleFirstTouch = () => {
      setShowTouchControls(true);
    };
    window.addEventListener('touchstart', handleFirstTouch, { passive: true, once: true });

    return () => {
      window.removeEventListener('touchstart', handleFirstTouch);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartGame = useCallback(() => {
    engineRef.current?.startNewGame(0);
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.setPaused(true);
  }, []);

  const handleRestartMission = useCallback(() => {
    engineRef.current?.restartCurrentMission();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setMuted(engine.toggleMute());
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleTouchInput = useCallback((partial: Partial<TouchControlsInput>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleChangeGraphics = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    engineRef.current?.setGraphicsQuality(q);
  }, []);

  const handleToggleTouch = useCallback(() => {
    setShowTouchControls((prev) => !prev);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e111a]">
      {/* Isolated WebGL Canvas Host (never re-rendered by HUD state changes) */}
      <div
        ref={canvasMountRef}
        data-testid="vice-coast-viewport"
        className="fixed inset-0 w-full h-full"
      />

      {hud.phase === 'title' && (
        <TitleScreen
          bestCash={hud.bestCash}
          graphicsQuality={graphicsQuality}
          onStart={handleStartGame}
          onChangeGraphics={handleChangeGraphics}
        />
      )}

      {hud.phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            muted={muted}
            showTouchControls={showTouchControls}
            onToggleMute={handleToggleMute}
            onCycleCamera={handleCycleCamera}
            onPause={handlePause}
            onInteract={handleInteract}
          />
          {showTouchControls && (
            <TouchControls
              mode={hud.mode}
              nearVehicleName={hud.nearVehicleName}
              onUpdateInput={handleTouchInput}
              onInteract={handleInteract}
              onJump={handleJump}
            />
          )}
        </>
      )}

      <StatusModal
        hud={hud}
        graphicsQuality={graphicsQuality}
        showTouchControls={showTouchControls}
        onResume={handleResume}
        onRestartMission={handleRestartMission}
        onStartNewGame={handleStartGame}
        onTitle={handleReturnTitle}
        onChangeGraphics={handleChangeGraphics}
        onToggleTouchControls={handleToggleTouch}
      />
    </main>
  );
}
