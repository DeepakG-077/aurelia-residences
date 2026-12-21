'use client';
import { useState } from 'react';
import { getUnitColor, resolveRoomMedia, Room, Unit } from '@/data/units';

interface FloorPlanSVGProps {
  unit: Unit;
  onRoom: (r: Room) => void;
  activeRoomId?: string | null;
  availableAssets?: readonly string[];
}

function getRoomTint(room: Room, unit: Unit, isActive: boolean): string {
  if (isActive) return '#D4AF37';
  const k = room.id.replace(/\d/g, '');
  if (k === 'living' || k === 'dining' || k === 'passage') return '#2C5E53'; // Deep Emerald architectural zone
  if (k === 'kitchen' || k === 'utility') return '#3C5B54';
  if (k === 'bath') return '#4E6560';
  if (k === 'balcony') return '#6C624A';
  return getUnitColor(unit);
}

/** Architectural CAD-style interactive floor plan with subtle room furniture glyphs. */
export default function FloorPlanSVG({ unit, onRoom, activeRoomId, availableAssets }: FloorPlanSVGProps) {
  const [hover, setHover] = useState<string | null>(null);

  return (
    <svg
      viewBox="-2 -2 104 74"
      className="w-full select-none"
      role="group"
      aria-label={`Interactive CAD floor plan of unit ${unit.id}`}
    >
      {/* Subtle dark architectural backing frame */}
      <rect
        x={-1.2}
        y={-1.2}
        width={102.4}
        height={72.4}
        rx={1}
        fill="#141311"
        stroke="rgba(212, 175, 55, 0.25)"
        strokeWidth={0.55}
      />

      {unit.rooms.map((r) => {
        const isActive = activeRoomId === r.id;
        const isHover = hover === r.id;
        const media = resolveRoomMedia(r, availableAssets);
        const k = r.id.replace(/\d/g, '');
        const fill = getRoomTint(r, unit, isActive);
        const fillOpacity = isActive ? 0.52 : isHover ? 0.44 : k === 'master' || k === 'bed' ? 0.24 : 0.36;
        const stroke = isActive || isHover ? '#E5C76B' : 'rgba(242, 236, 225, 0.55)';
        const fontSize = r.w < 16 ? 2.2 : r.w < 24 ? 2.5 : 2.9;

        return (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${r.name}${media.video ? ' (includes video clip)' : media.photo ? ' (includes render)' : ''}`}
            className="cursor-pointer outline-none"
            onClick={() => onRoom(r)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRoom(r);
              }
            }}
            onMouseEnter={() => setHover(r.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(r.id)}
            onBlur={() => setHover(null)}
          >
            <title>{r.name}</title>
            {/* Room slab */}
            <rect
              x={r.x + 0.4}
              y={r.y + 0.4}
              width={Math.max(1, r.w - 0.8)}
              height={Math.max(1, r.h - 0.8)}
              rx={0.5}
              fill={fill}
              fillOpacity={fillOpacity}
              stroke={stroke}
              strokeWidth={isActive ? 1.1 : 0.65}
              className="transition-all duration-200"
            />

            {/* Minimal CAD furniture glyphs matching architectural plans */}
            {(k === 'master' || k === 'bed') && r.w >= 16 && r.h >= 16 && (
              <g pointerEvents="none" opacity={0.42}>
                <rect
                  x={r.x + r.w * 0.28}
                  y={r.y + 2.2}
                  width={r.w * 0.44}
                  height={Math.min(12, r.h * 0.36)}
                  rx={0.5}
                  fill="#C9B38C"
                  stroke="#F2ECE1"
                  strokeWidth={0.35}
                />
                <line
                  x1={r.x + r.w * 0.28}
                  y1={r.y + 5}
                  x2={r.x + r.w * 0.72}
                  y2={r.y + 5}
                  stroke="#141311"
                  strokeWidth={0.35}
                />
              </g>
            )}
            {k === 'living' && r.w >= 26 && (
              <g pointerEvents="none" opacity={0.38}>
                <path
                  d={`M${r.x + 6} ${r.y + 6} h${r.w * 0.45} v5 h-${r.w * 0.32} v${Math.min(11, r.h * 0.35)} h-5 z`}
                  fill="#E5C76B"
                  stroke="#F2ECE1"
                  strokeWidth={0.3}
                />
                <rect
                  x={r.x + r.w * 0.34}
                  y={r.y + r.h * 0.46}
                  width={8}
                  height={4.5}
                  rx={0.5}
                  fill="#F2ECE1"
                  opacity={0.7}
                />
              </g>
            )}
            {k === 'dining' && r.w >= 18 && r.h >= 18 && (
              <g pointerEvents="none" opacity={0.4}>
                <ellipse
                  cx={r.x + r.w / 2}
                  cy={r.y + r.h / 2}
                  rx={Math.min(7, r.w * 0.26)}
                  ry={Math.min(5, r.h * 0.2)}
                  fill="#C9B38C"
                  stroke="#F2ECE1"
                  strokeWidth={0.3}
                />
              </g>
            )}
            {k === 'kitchen' && r.w >= 16 && (
              <g pointerEvents="none" opacity={0.35}>
                <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={3.5} fill="#C9B38C" />
                <rect x={r.x + 1.5} y={r.y + 1.5} width={3.5} height={Math.max(5, r.h - 4)} fill="#C9B38C" />
              </g>
            )}

            {/* Crisp room name */}
            {r.w >= 14 && r.h >= 11 && (
              <text
                x={r.x + r.w / 2}
                y={r.y + r.h - 2.6}
                fontSize={fontSize}
                fontWeight={isActive ? 600 : 500}
                fill={isActive ? '#FFF9EB' : 'rgba(242, 236, 225, 0.88)'}
                textAnchor="middle"
                className="pointer-events-none"
              >
                {r.name.length > 13
                  ? r.name.replace('Bedroom', 'Bed').replace('Bathroom', 'Bath').replace('Gallery ', '')
                  : r.name}
              </text>
            )}

            {/* Media dot indicator */}
            {media.hasMedia && (
              <g className="pointer-events-none">
                {media.video && (
                  <circle
                    cx={r.x + r.w - 2.8}
                    cy={r.y + 2.8}
                    r={1.7}
                    fill="none"
                    stroke="#E5C76B"
                    strokeWidth={0.4}
                    opacity={0.9}
                  />
                )}
                <circle
                  cx={r.x + r.w - 2.8}
                  cy={r.y + 2.8}
                  r={0.85}
                  fill={media.video ? '#E5C76B' : 'rgba(242, 236, 225, 0.82)'}
                />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
