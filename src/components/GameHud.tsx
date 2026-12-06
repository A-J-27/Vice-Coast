import { RadarMinimap } from './RadarMinimap';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onPause: () => void;
  onInteract: () => void;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function GameHud({
  hud,
  muted,
  showTouchControls,
  onToggleMute,
  onCycleCamera,
  onPause,
  onInteract,
}: GameHudProps) {
  const timerUrgent = hud.timeRemaining <= 15;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Subtle Peripheral Low-HP Warning Vignette */}
      {hud.lowHpWarning && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 95px rgba(239, 68, 68, 0.55)',
          }}
        />
      )}

      {/* TOP ROW: Compact Objective Ribbon (Top-Left) + GTA Status Cluster (Top-Right) */}
      <div className="flex items-start justify-between gap-2 p-2.5 sm:p-5">
        {/* Top-Left: Quiet Mission Step Tracker (single-line kicker, zero overlap on mobile) */}
        <div className="max-w-[56vw] sm:max-w-[440px] rounded-lg bg-[#0f1420]/84 border border-amber-200/20 px-3 py-1.5 sm:px-3.5 sm:py-2 shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase text-amber-300 whitespace-nowrap overflow-hidden">
            <span className="shrink-0">
              M{hud.missionIndex + 1}/{hud.missionTotal}
            </span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="truncate">{hud.missionTitle}</span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span
              className={`font-mono-num shrink-0 ${
                timerUrgent ? 'text-rose-400 font-bold' : 'text-amber-100'
              }`}
            >
              {formatTimer(hud.timeRemaining)}
            </span>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="text-[11px] sm:text-sm font-semibold text-white truncate">
              {hud.objectiveText}
            </span>
            {hud.distanceMeters > 0 && (
              <span className="font-mono-num text-[11px] sm:text-xs font-bold text-amber-300 shrink-0">
                {hud.distanceMeters}m
              </span>
            )}
          </div>
        </div>

        {/* Top-Right: Cash, Wanted Stars, Speed & Compact Utility Buttons */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Switch camera (${hud.cameraMode})`}
              title="Camera View [C]"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleCamera();
              }}
              className="w-10 h-10 rounded-lg bg-[#0f1420]/82 border border-white/15 hover:bg-[#1b2436] flex items-center justify-center text-slate-100 cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
                <circle cx="12" cy="12.5" r="3.2" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title="Toggle Sound [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-10 h-10 rounded-lg bg-[#0f1420]/82 border border-white/15 hover:bg-[#1b2436] flex items-center justify-center text-slate-100 cursor-pointer transition-colors"
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="m22 9-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
                </svg>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              title="Pause [Esc / P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-10 h-10 rounded-lg bg-[#0f1420]/82 border border-white/15 hover:bg-[#1b2436] flex items-center justify-center text-slate-100 cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>
          </div>

          {/* Classic GTA Cash Counter */}
          <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-emerald-400 font-mono-num hud-display-stroke leading-none">
            ${hud.cash.toLocaleString()}
          </div>

          {/* 5 Bespoke SVG Wanted Stars */}
          <div className="flex items-center gap-1" aria-label={`Wanted level ${hud.wantedStars} of 5`}>
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= hud.wantedStars;
              return (
                <svg
                  key={star}
                  viewBox="0 0 24 24"
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.4 14.9 8.3 21.4 9.2 16.7 13.8 17.8 20.3 12 17.2 6.2 20.3 7.3 13.8 2.6 9.2 9.1 8.3 12 2.4Z"
                    fill={active ? '#fbbf24' : 'rgba(15, 20, 32, 0.55)'}
                    stroke={active ? '#0f1420' : 'rgba(255,255,255,0.28)'}
                    strokeWidth="1.8"
                  />
                </svg>
              );
            })}
          </div>

          {/* Speedometer when driving (Desktop top-right, keeps bottom-right clear for touch pads!) */}
          {hud.mode === 'driving' && (
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-white font-mono-num hud-display-stroke leading-none">
                {hud.speedKmh}
              </span>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-200 hud-text-stroke">
                KM/H
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Transient Mission Intro / Mission Passed Golden Banner (placed below top HUD on mobile!) */}
      {hud.bannerText && (
        <div className="fixed top-36 sm:top-24 left-1/2 -translate-x-1/2 w-[88vw] max-w-md text-center animate-mission-banner">
          <div className="inline-block rounded-lg bg-[#0d111b]/88 border border-amber-300/45 px-4 py-2.5 sm:px-5 sm:py-3 shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
            <div className="font-display text-xl sm:text-3xl font-extrabold italic tracking-wide text-amber-300 leading-tight">
              {hud.bannerText}
            </div>
            {hud.bannerSubtext && (
              <div className="mt-0.5 text-[11px] sm:text-sm text-slate-100/95">
                {hud.bannerSubtext}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Busted Progress Warning if Police Corner You */}
      {hud.bustProgress > 0.05 && (
        <div className="fixed top-1/3 left-1/2 -translate-x-1/2 w-56 rounded-lg bg-[#0e111a]/90 border border-rose-500/70 px-4 py-2 text-center">
          <div className="font-display text-lg font-bold tracking-wider uppercase text-rose-400">
            Escaping Police!
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-rose-500"
              style={{ width: `${Math.round(hud.bustProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Coastal Radar Minimap (tucked cleanly above steer pads on mobile) */}
      <div
        className={`fixed left-2.5 sm:left-5 transition-transform duration-150 ${
          showTouchControls ? 'bottom-[92px] sm:bottom-5' : 'bottom-3 sm:bottom-5'
        }`}
      >
        <RadarMinimap
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerHeading={hud.playerHeading}
          blips={hud.blips}
          hp={hud.hp}
          trailingHp={hud.trailingHp}
          nitro={hud.nitro}
          district={hud.district}
        />
      </div>

      {/* BOTTOM-CENTER: Contextual Vehicle / On-Foot Action Prompt (Desktop) */}
      {!showTouchControls && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3">
          {hud.mode === 'driving' ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className="pointer-events-auto px-3.5 py-1.5 rounded-md bg-[#0f1420]/78 border border-white/15 text-xs font-medium text-slate-100 hover:bg-[#1b2436] cursor-pointer whitespace-nowrap"
            >
              {hud.activeVehicleName} · Press E to Step Out
            </button>
          ) : hud.nearVehicleName ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className="pointer-events-auto px-4 py-2 rounded-md bg-amber-400 text-[#0e111a] text-xs font-bold uppercase tracking-wide shadow-lg cursor-pointer whitespace-nowrap"
            >
              Press E to Drive {hud.nearVehicleName}
            </button>
          ) : (
            <div className="px-3.5 py-1.5 rounded-md bg-[#0f1420]/75 border border-white/15 text-xs text-slate-200 whitespace-nowrap">
              On Foot · Walk to any parked car to drive
            </div>
          )}
        </div>
      )}
    </div>
  );
}
