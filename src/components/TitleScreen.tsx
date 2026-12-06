import { DEVELOPER_CONFIG } from '../config/developer';
import type { GraphicsQuality } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  bestCash: number;
  graphicsQuality: GraphicsQuality;
  onStart: () => void;
  onChangeGraphics: (q: GraphicsQuality) => void;
}

export function TitleScreen({
  bestCash,
  graphicsQuality,
  onStart,
  onChangeGraphics,
}: TitleScreenProps) {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none"
      style={{
        background:
          'linear-gradient(100deg, rgba(11, 14, 24, 0.9) 0%, rgba(11, 14, 24, 0.62) 40%, rgba(11, 14, 24, 0.14) 74%, rgba(11, 14, 24, 0.18) 100%)',
      }}
    >
      {/* Top Row: Developer Attribution + Best Score / Install & Share */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-medium tracking-wide text-amber-100/90 hud-text-stroke">
          Developed by {DEVELOPER_CONFIG.developerName} · 5 Story Missions
        </div>
        <div className="flex items-center gap-3 pointer-events-auto">
          {bestCash > 0 && (
            <div className="text-xs sm:text-sm font-mono-num text-emerald-300 hud-text-stroke">
              Best ${bestCash.toLocaleString()}
            </div>
          )}
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Left-Third Hero Lockup over Calm Sunset Negative Space */}
      <div className="max-w-lg flex flex-col items-start gap-6 my-auto pointer-events-auto">
        {/* Bespoke Inline SVG Title Emblem Lockup */}
        <svg
          viewBox="0 0 460 154"
          className="w-[300px] sm:w-[410px] md:w-[450px] h-auto overflow-visible"
          role="img"
          aria-label="Vice Coast"
        >
          <defs>
            <linearGradient id="viceSunGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="48%" stopColor="#ffb36b" />
              <stop offset="100%" stopColor="#ff4d79" />
            </linearGradient>
            <linearGradient id="viceAquaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2dd4bf" />
            </linearGradient>
          </defs>
          {/* Art Deco Sunset Horizon Lines & Stylized Palm Crest */}
          <rect x="4" y="12" width="118" height="4" rx="2" fill="url(#viceAquaGrad)" />
          <rect x="4" y="21" width="76" height="3" rx="1.5" fill="#fbbf24" opacity="0.9" />
          {/* Stylized Coastal Palm Silhouette Accent */}
          <path
            d="M412 128 C410 98 416 74 426 52 C414 54 402 60 392 70 C401 52 414 44 428 45 C420 34 407 28 394 31 C409 22 426 24 436 37 C445 27 458 26 468 33 C456 34 446 41 440 50 C451 50 461 57 466 67 C454 61 443 58 434 59 C426 78 422 100 424 128 Z"
            fill="#ff5e84"
            opacity="0.88"
          />
          <text
            x="2"
            y="96"
            fill="url(#viceSunGrad)"
            stroke="#0e111a"
            strokeWidth="5"
            paintOrder="stroke fill"
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 800,
              fontStyle: 'italic',
              fontSize: '86px',
              letterSpacing: '0.02em',
            }}
          >
            VICE COAST
          </text>
          <text
            x="6"
            y="134"
            fill="#f8fafc"
            stroke="#0e111a"
            strokeWidth="3"
            paintOrder="stroke fill"
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 700,
              fontSize: '26px',
              letterSpacing: '0.24em',
            }}
          >
            SUNSET SYNDICATE
          </text>
          <rect x="6" y="144" width="248" height="3" rx="1.5" fill="url(#viceAquaGrad)" />
        </svg>

        <p className="text-sm sm:text-base text-slate-100/90 max-w-md leading-relaxed hud-text-stroke">
          Drive the coastline, step out on foot, outrun heat, and clear five fast-paced open-world missions.
        </p>

        {/* Primary CTA + Compact Graphics Selector */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="min-h-[48px] px-8 py-3 rounded-lg bg-[#ff4d6d] hover:bg-[#ff6280] active:scale-[0.98] text-white font-display text-2xl font-bold tracking-wider uppercase shadow-[0_10px_28px_rgba(255,77,109,0.42)] transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            Start Game
          </button>

          <div
            className="flex items-center rounded-lg bg-[#101522]/90 border border-white/15 p-1"
            role="group"
            aria-label="Graphics Quality"
          >
            {(['auto', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onChangeGraphics(q)}
                className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  graphicsQuality === q
                    ? 'bg-amber-400 text-[#0e111a]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin: Single Flat Control Hint Line */}
      <div className="text-xs sm:text-sm text-slate-200/85 tracking-wide hud-text-stroke">
        WASD / Arrows Drive · Shift Nitro · Space Drift / Jump · E Enter or Exit Car · C Camera · Esc Pause · Touch Ready
      </div>
    </div>
  );
}
