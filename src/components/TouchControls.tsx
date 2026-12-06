import type { TouchControlsInput } from '../game/ViceCoastEngine';
import type { PlayerMode } from '../game/types';

interface TouchControlsProps {
  mode: PlayerMode;
  nearVehicleName: string | null;
  onUpdateInput: (partial: Partial<TouchControlsInput>) => void;
  onInteract: () => void;
  onJump: () => void;
}

export function TouchControls({
  mode,
  nearVehicleName,
  onUpdateInput,
  onInteract,
  onJump,
}: TouchControlsProps) {
  const holdProps = (
    onDown: () => void,
    onUp: () => void
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onDown();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onUp();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onUp();
    },
  });

  return (
    <div className="fixed inset-x-0 bottom-3 z-20 flex items-end justify-between px-3 sm:px-6 pointer-events-none">
      {/* Left Thumb Cluster: Left / Right Steering */}
      <div className="flex items-center gap-2.5 pointer-events-auto">
        <button
          type="button"
          aria-label="Steer Left"
          {...holdProps(
            () => onUpdateInput({ steer: 1 }),
            () => onUpdateInput({ steer: 0 })
          )}
          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl bg-[#101624]/82 border-2 border-white/25 active:bg-amber-400 active:text-[#0e111a] text-white flex items-center justify-center shadow-lg touch-none"
        >
          <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.6">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Steer Right"
          {...holdProps(
            () => onUpdateInput({ steer: -1 }),
            () => onUpdateInput({ steer: 0 })
          )}
          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl bg-[#101624]/82 border-2 border-white/25 active:bg-amber-400 active:text-[#0e111a] text-white flex items-center justify-center shadow-lg touch-none"
        >
          <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.6">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Right Thumb Cluster: Exit/Enter, Nitro, Brake, Gas */}
      <div className="flex flex-col items-end gap-2 pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={mode === 'driving' ? 'Exit vehicle' : 'Enter vehicle'}
            onPointerDown={(e) => {
              e.preventDefault();
              onInteract();
            }}
            className="min-h-[46px] px-3.5 rounded-xl bg-[#101624]/86 border border-amber-300/50 active:bg-amber-400 active:text-[#0e111a] text-amber-200 text-xs font-bold uppercase tracking-wider shadow-lg whitespace-nowrap"
          >
            {mode === 'driving' ? 'Exit Car' : nearVehicleName ? 'Enter Car' : 'Car'}
          </button>

          {mode === 'driving' ? (
            <button
              type="button"
              aria-label="Nitro Boost"
              {...holdProps(
                () => onUpdateInput({ boost: true, forward: 1 }),
                () => onUpdateInput({ boost: false, forward: 0 })
              )}
              className="min-h-[46px] px-4 rounded-xl bg-sky-500/88 border border-sky-200/60 active:bg-sky-300 text-[#0b1120] text-xs font-extrabold uppercase tracking-wider shadow-lg touch-none whitespace-nowrap"
            >
              Nitro
            </button>
          ) : (
            <button
              type="button"
              aria-label="Jump"
              onPointerDown={(e) => {
                e.preventDefault();
                onJump();
              }}
              className="min-h-[46px] px-4 rounded-xl bg-amber-400 border border-amber-200/70 text-[#0b1120] text-xs font-extrabold uppercase tracking-wider shadow-lg touch-none whitespace-nowrap"
            >
              Jump
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Brake or Reverse"
            {...holdProps(
              () => onUpdateInput({ forward: -1 }),
              () => onUpdateInput({ forward: 0 })
            )}
            className="w-15 h-16 sm:w-16 sm:h-[70px] rounded-2xl bg-[#2a1520]/86 border-2 border-rose-400/50 active:bg-rose-500 text-rose-100 font-display text-lg font-bold tracking-wider uppercase shadow-lg touch-none"
          >
            Brk
          </button>

          <button
            type="button"
            aria-label={mode === 'driving' ? 'Accelerate' : 'Walk Forward'}
            {...holdProps(
              () => onUpdateInput({ forward: 1 }),
              () => onUpdateInput({ forward: 0 })
            )}
            className="w-18 h-16 sm:w-20 sm:h-[70px] rounded-2xl bg-[#112c24]/88 border-2 border-emerald-400/65 active:bg-emerald-400 active:text-[#0e111a] text-emerald-100 font-display text-xl font-bold tracking-wider uppercase shadow-lg touch-none"
          >
            {mode === 'driving' ? 'Gas' : 'Go'}
          </button>
        </div>
      </div>
    </div>
  );
}
