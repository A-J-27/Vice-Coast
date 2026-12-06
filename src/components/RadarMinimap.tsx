import { useEffect, useRef } from 'react';
import {
  BEACH_START_X,
  CITY_BUILDINGS,
  ROAD_WIDTH,
  ROAD_X,
  ROAD_Z,
  WATER_START_X,
} from '../game/cityLayout';
import type { MinimapBlip } from '../game/types';

interface RadarMinimapProps {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  blips: MinimapBlip[];
  hp: number;
  trailingHp: number;
  nitro: number;
  district: string;
}

const SIZE = 148;
const HALF = SIZE / 2;
const SCALE = 0.62; // world meters -> minimap pixels

export function RadarMinimap({
  playerX,
  playerZ,
  playerHeading,
  blips,
  hp,
  trailingHp,
  nitro,
  district,
}: RadarMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, SIZE, SIZE);

    ctx.save();
    // Clip rounded radar frame
    ctx.beginPath();
    ctx.roundRect(0, 0, SIZE, SIZE, 14);
    ctx.clip();

    // Base coastal urban background
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Transform so player is at center and forward is UP
    ctx.translate(HALF, HALF);
    ctx.rotate(playerHeading - Math.PI);
    ctx.translate(-playerX * SCALE, -playerZ * SCALE);

    // Beach & Ocean strips on East (+X)
    ctx.fillStyle = '#d6bc92';
    ctx.fillRect(BEACH_START_X * SCALE, -160 * SCALE, 24 * SCALE, 320 * SCALE);
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(WATER_START_X * SCALE, -160 * SCALE, 180 * SCALE, 320 * SCALE);

    // Roads
    ctx.fillStyle = '#364154';
    const rw = ROAD_WIDTH * SCALE;
    for (const rx of ROAD_X) {
      ctx.fillRect(rx * SCALE - rw / 2, -94 * SCALE, rw, 188 * SCALE);
    }
    for (const rz of ROAD_Z) {
      ctx.fillRect(-94 * SCALE, rz * SCALE - rw / 2, 174 * SCALE, rw);
    }

    // City Blocks / Buildings
    ctx.fillStyle = '#263042';
    for (const b of CITY_BUILDINGS) {
      ctx.fillRect(
        (b.x - b.width / 2) * SCALE,
        (b.z - b.depth / 2) * SCALE,
        b.width * SCALE,
        b.depth * SCALE
      );
    }

    // Blips (parked cars, police, rivals, objective waypoint)
    for (const blip of blips) {
      const bx = blip.x * SCALE;
      const by = blip.z * SCALE;
      if (blip.kind === 'objective') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (blip.kind === 'rival') {
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (blip.kind === 'enemy') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx - 2, by - 2, 4, 4);
      }
    }

    ctx.restore();

    // Clamp off-screen objective marker arrow cleanly along radar edge
    const obj = blips.find((b) => b.kind === 'objective');
    if (obj) {
      const dx = (obj.x - playerX) * SCALE;
      const dz = (obj.z - playerZ) * SCALE;
      const rot = playerHeading - Math.PI;
      const rx = dx * Math.cos(rot) - dz * Math.sin(rot);
      const ry = dx * Math.sin(rot) + dz * Math.cos(rot);
      const distPx = Math.hypot(rx, ry);
      if (distPx > HALF - 12) {
        const angle = Math.atan2(ry, rx);
        const edgeX = HALF + Math.cos(angle) * (HALF - 9);
        const edgeY = HALF + Math.sin(angle) * (HALF - 9);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(edgeX, edgeY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Center Player Chevron pointing up
    ctx.save();
    ctx.translate(HALF, HALF);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(5, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [playerX, playerZ, playerHeading, blips]);

  const hpPct = Math.max(0, Math.min(100, hp));
  const trailPct = Math.max(hpPct, Math.min(100, trailingHp));
  const nitroPct = Math.max(0, Math.min(100, nitro));

  return (
    <div className="flex flex-col gap-1 w-[96px] sm:w-[152px]">
      <div className="relative rounded-[12px] sm:rounded-[14px] overflow-hidden border-2 border-[#f4d5b6]/40 bg-[#121722] shadow-[0_6px_20px_rgba(0,0,0,0.55)]">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="block w-full h-auto"
          aria-label="Vice Coast Radar Minimap"
        />
        <span className="absolute bottom-1 left-1.5 text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-amber-100/90 hud-text-stroke truncate max-w-[84%]">
          {district}
        </span>
      </div>

      {/* GTA-style Split Health (with trailing ghost bar) + Nitro Bar */}
      <div className="grid grid-cols-2 gap-1.5">
        <div
          className="relative h-2.5 rounded-sm bg-[#0f131d]/90 border border-white/15 overflow-hidden"
          aria-label={`Health ${hpPct}%`}
        >
          <div
            className="absolute inset-y-0 left-0 bg-amber-300/80 transition-[width] duration-150"
            style={{ width: `${trailPct}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 ${
              hpPct <= 28 ? 'bg-rose-500' : 'bg-emerald-400'
            }`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
        <div
          className="relative h-2.5 rounded-sm bg-[#0f131d]/90 border border-white/15 overflow-hidden"
          aria-label={`Nitro ${nitroPct}%`}
        >
          <div
            className="absolute inset-y-0 left-0 bg-sky-400"
            style={{ width: `${nitroPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
