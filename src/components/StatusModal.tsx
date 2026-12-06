import { DEVELOPER_CONFIG } from '../config/developer';
import type { GraphicsQuality, HudSnapshot } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface StatusModalProps {
  hud: HudSnapshot;
  graphicsQuality: GraphicsQuality;
  showTouchControls: boolean;
  onResume: () => void;
  onRestartMission: () => void;
  onStartNewGame: () => void;
  onTitle: () => void;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onToggleTouchControls: () => void;
}

export function StatusModal({
  hud,
  graphicsQuality,
  showTouchControls,
  onResume,
  onRestartMission,
  onStartNewGame,
  onTitle,
  onChangeGraphics,
  onToggleTouchControls,
}: StatusModalProps) {
  const isPaused = hud.phase === 'paused';
  const isVictory = hud.phase === 'victory';
  const isGameOver = hud.phase === 'gameover';

  if (!isPaused && !isVictory && !isGameOver) return null;

  const heading = isPaused
    ? 'Game Paused'
    : isVictory
      ? 'Vice Coast Conquered'
      : 'Mission Failed';

  const subtitle = isPaused
    ? `Mission ${hud.missionIndex + 1} · ${hud.missionTitle}`
    : isVictory
      ? 'You cleared every heist, chase, and takedown across Vice Coast.'
      : hud.outcomeReason || 'Better luck on the next run.';

  const accentText = isVictory
    ? 'text-amber-300'
    : isGameOver
      ? 'text-rose-400'
      : 'text-white';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#090c14]/76"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#131926] border border-amber-200/20 p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
        <h2
          id="status-modal-title"
          className={`font-display text-4xl font-extrabold italic tracking-wide uppercase ${accentText}`}
        >
          {heading}
        </h2>
        <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{subtitle}</p>

        {/* 3 Crisp Tabular-Nums Stat Tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0c101a] border border-white/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Cash</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">
              ${hud.cash.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#0c101a] border border-white/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Missions</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-amber-300">
              {hud.missionsCompleted}/{hud.missionTotal}
            </div>
          </div>
          <div className="rounded-xl bg-[#0c101a] border border-white/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Time</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-white">
              {hud.totalElapsed}s
            </div>
          </div>
        </div>

        {/* Settings Row when Paused (Graphics + Cross-Platform Touch Toggle) */}
        {isPaused && (
          <div className="mt-5 space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Graphics
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-[#0c101a] p-1 border border-white/10">
                {(['auto', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeGraphics(q)}
                    className={`min-h-[34px] px-3 rounded-md text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                      graphicsQuality === q
                        ? 'bg-amber-400 text-[#0e111a]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Touch Controls
              </span>
              <button
                type="button"
                onClick={onToggleTouchControls}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold uppercase tracking-wider border cursor-pointer transition-colors ${
                  showTouchControls
                    ? 'bg-sky-400 text-[#0b1120] border-sky-300'
                    : 'bg-[#0c101a] text-slate-200 border-white/15 hover:border-white/30'
                }`}
              >
                {showTouchControls ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        )}

        {/* Primary Action CTAs */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isPaused && (
            <>
              <button
                type="button"
                onClick={onResume}
                className="min-h-[46px] w-full rounded-xl bg-[#ff4d6d] hover:bg-[#ff6280] text-white font-display text-xl font-bold tracking-wider uppercase cursor-pointer transition-colors"
              >
                Resume Game
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestartMission}
                  className="min-h-[44px] rounded-xl bg-[#1e2638] hover:bg-[#29344b] text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
                >
                  Restart Mission
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="min-h-[44px] rounded-xl bg-[#1e2638] hover:bg-[#29344b] text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
                >
                  Title Screen
                </button>
              </div>
            </>
          )}

          {isVictory && (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onStartNewGame}
                className="min-h-[46px] w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0e111a] font-display text-xl font-bold tracking-wider uppercase cursor-pointer transition-colors"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onTitle}
                className="min-h-[44px] w-full rounded-xl bg-[#1e2638] hover:bg-[#29344b] text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
              >
                Title Screen
              </button>
            </>
          )}

          {isGameOver && (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRestartMission}
                className="min-h-[46px] w-full rounded-xl bg-[#ff4d6d] hover:bg-[#ff6280] text-white font-display text-xl font-bold tracking-wider uppercase cursor-pointer transition-colors"
              >
                Try Mission Again
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onStartNewGame}
                  className="min-h-[44px] rounded-xl bg-[#1e2638] hover:bg-[#29344b] text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
                >
                  New Story
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="min-h-[44px] rounded-xl bg-[#1e2638] hover:bg-[#29344b] text-slate-100 text-sm font-semibold cursor-pointer transition-colors"
                >
                  Title Screen
                </button>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            {DEVELOPER_CONFIG.developerName} · v{DEVELOPER_CONFIG.version}
          </span>
          <PWAInstallButton compact />
        </div>
      </div>
    </div>
  );
}
