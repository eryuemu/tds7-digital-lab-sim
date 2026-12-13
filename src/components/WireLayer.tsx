import React from 'react';
import { JACK_MAP } from '../board/tds7Layout';
import type { LogicLevel, Wire } from '../types/lab';

interface WireLayerProps {
  wires: Wire[];
  draftStartJackId: string | null;
  cursorPos: { x: number; y: number } | null;
  draftColor: string;
  selectedWireId: string | null;
  hoveredWireId: string | null;
  hoveredJackId: string | null;
  eraseMode: boolean;
  showSignalTint: boolean;
  jackLevels: Record<string, LogicLevel>;
  onSelectWire: (wireId: string) => void;
  onRemoveWire: (wireId: string) => void;
  onHoverWire: (wireId: string | null) => void;
}

function buildWirePath(x1: number, y1: number, x2: number, y2: number, seedOffset = 0): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  // Realistic physical jumper wire sag (droops gently downward by gravity + lateral curve)
  const sag = Math.min(95, Math.max(18, dist * 0.22)) + seedOffset;
  const sideBow = dx === 0 ? 18 : 0;
  const cx1 = x1 + dx * 0.25 + sideBow;
  const cy1 = y1 + dy * 0.25 + sag;
  const cx2 = x1 + dx * 0.75 + sideBow;
  const cy2 = y1 + dy * 0.75 + sag;
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

export const WireLayer: React.FC<WireLayerProps> = ({
  wires,
  draftStartJackId,
  cursorPos,
  draftColor,
  selectedWireId,
  hoveredWireId,
  hoveredJackId,
  eraseMode,
  showSignalTint,
  jackLevels,
  onSelectWire,
  onRemoveWire,
  onHoverWire,
}) => {
  const draftStart = draftStartJackId ? JACK_MAP[draftStartJackId] : null;

  return (
    <g className="wire-layer">
      <defs>
        <filter id="wire-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="1.5" dy="3.5" stdDeviation="2" floodColor="#000000" floodOpacity="0.34" />
        </filter>
      </defs>

      {wires.map((w, idx) => {
        const a = JACK_MAP[w.from];
        const b = JACK_MAP[w.to];
        if (!a || !b) return null;
        const offset = ((idx % 5) - 2) * 5;
        const path = buildWirePath(a.x, a.y, b.x, b.y, offset);
        const isSelected = w.id === selectedWireId;
        const isHovered = w.id === hoveredWireId || w.from === hoveredJackId || w.to === hoveredJackId;
        const lvl = jackLevels[w.from];

        let strokeColor = w.color;
        if (showSignalTint) {
          if (lvl === 1) strokeColor = '#ef4444';
          else if (lvl === 0) strokeColor = '#0ea5e9';
          else strokeColor = '#94a3b8';
        }

        return (
          <g
            key={w.id}
            style={{ cursor: eraseMode ? 'not-allowed' : 'pointer' }}
            onMouseEnter={() => onHoverWire(w.id)}
            onMouseLeave={() => onHoverWire(null)}
            onClick={(e) => {
              e.stopPropagation();
              if (eraseMode) {
                onRemoveWire(w.id);
              } else {
                onSelectWire(w.id);
              }
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemoveWire(w.id);
            }}
          >
            {/* Wide invisible hit target for easy hovering & clicking */}
            <path d={path} fill="none" stroke="transparent" strokeWidth={13} strokeLinecap="round" />

            {/* Highlight halo when selected or hovered */}
            {(isSelected || isHovered) && (
              <path
                d={path}
                fill="none"
                stroke={eraseMode ? '#ef4444' : '#facc15'}
                strokeWidth={7.5}
                strokeOpacity={0.65}
                strokeLinecap="round"
              />
            )}

            {/* Main insulated wire */}
            <path
              d={path}
              fill="none"
              stroke={strokeColor}
              strokeWidth={3.6}
              strokeLinecap="round"
              strokeDasharray={showSignalTint && lvl === 'Z' ? '5 4' : undefined}
              filter="url(#wire-shadow)"
              opacity={isHovered || isSelected ? 1 : 0.9}
            />
            {/* Subtle specular highlight along top of wire */}
            <path
              d={path}
              fill="none"
              stroke="#ffffff"
              strokeWidth={0.9}
              strokeOpacity={0.35}
              strokeLinecap="round"
              pointerEvents="none"
            />

            {/* Plug boots at both endpoints */}
            {[a, b].map((pt, endIdx) => (
              <g key={endIdx} pointerEvents="none">
                <circle cx={pt.x} cy={pt.y} r={5.6} fill={w.color} stroke="#0f172a" strokeWidth={1.1} />
                <circle cx={pt.x} cy={pt.y} r={2.2} fill="#e2e8f0" />
              </g>
            ))}
          </g>
        );
      })}

      {/* Live wiring preview */}
      {draftStart && cursorPos && (
        <g pointerEvents="none">
          <path
            d={buildWirePath(draftStart.x, draftStart.y, cursorPos.x, cursorPos.y, 0)}
            fill="none"
            stroke={draftColor}
            strokeWidth={3.6}
            strokeDasharray="7 4"
            strokeLinecap="round"
            opacity={0.92}
          />
          <circle cx={draftStart.x} cy={draftStart.y} r={7} fill={draftColor} fillOpacity={0.35} stroke={draftColor} strokeWidth={2} />
        </g>
      )}
    </g>
  );
};
