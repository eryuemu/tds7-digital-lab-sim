import React from 'react';
import {
  ALL_JACKS,
  BOARD_H,
  BOARD_W,
  DISCRETE_PARTS,
  FIXED_FREQ_DEFS,
  JACK_MAP,
  POT_DEFS,
  POWER_RAILS,
  SEGMENT_PAIR_CENTERS,
  SOCKETS,
  SPDT_X_CENTERS,
  mapSocketPinToChipPin,
  packagePinCount,
} from '../board/tds7Layout';
import { CHIP_SPECS } from '../sim/chips';
import type {
  ChipId,
  JackDef,
  LogicLevel,
  PanelInputs,
  SimulationSnapshot,
  SocketDef,
  Wire,
} from '../types/lab';
import { WireLayer } from './WireLayer';

export type InteractionTool = 'wire' | 'erase' | 'probe' | 'scope_ch1' | 'scope_ch2';

interface Tds7BoardProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  wires: Wire[];
  socketChips: Record<string, ChipId | null>;
  panelInputs: PanelInputs;
  snapshot: SimulationSnapshot;
  tool: InteractionTool;
  draftStartJackId: string | null;
  cursorPos: { x: number; y: number } | null;
  draftColor: string;
  selectedWireId: string | null;
  hoveredWireId: string | null;
  hoveredJackId: string | null;
  probeOverrideLevel: LogicLevel | null;
  scopeCh1Jack: string | null;
  scopeCh2Jack: string | null;
  showSignalTint: boolean;
  onJackPointerDown: (jackId: string, e: React.PointerEvent) => void;
  onJackPointerUp: (jackId: string, e: React.PointerEvent) => void;
  onJackHover: (jackId: string | null) => void;
  onSocketClick: (socketId: string) => void;
  onSelectWire: (wireId: string) => void;
  onRemoveWire: (wireId: string) => void;
  onHoverWire: (wireId: string | null) => void;
  onTogglePower: () => void;
  onToggleSelfTest: () => void;
  onToggleP12: () => void;
  onToggleN12: () => void;
  onToggleSwitch: (kIndex: number) => void;
  onPulseDown: (pulseIdx: 0 | 1) => void;
  onPulseUp: (pulseIdx: 0 | 1) => void;
  onStepBcdThumb: (thumbIdx: 0 | 1 | 2, delta: 1 | -1) => void;
  onToggleSpdt: (idx: 0 | 1 | 2 | 3) => void;
  onStepPot: (idx: 0 | 1 | 2) => void;
}

// 7-segment display polygon coordinates inside a 42x62 digit box
const SEG_POLYS: string[] = [
  '8,5 34,5 30,9 12,9', // a (top)
  '35,6 38,10 35,28 31,26 33,10', // b (top-right)
  '32,33 35,35 32,53 28,56 27,51 29,35', // c (bottom-right)
  '7,57 11,53 27,53 30,57', // d (bottom)
  '6,35 10,33 9,51 5,55 4,53', // e (bottom-left)
  '9,10 13,11 11,26 7,28 8,10', // f (top-left)
  '10,30 13,27 29,27 32,30 29,33 13,33', // g (middle)
];

const SevenSegDigit: React.FC<{
  x: number;
  y: number;
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean];
}> = ({ x, y, segments }) => (
  <g transform={`translate(${x}, ${y}) skewX(-6)`}>
    {SEG_POLYS.map((pts, i) => (
      <polygon
        key={i}
        points={pts}
        fill={segments[i] ? '#ff3333' : '#2c2224'}
        stroke={segments[i] ? '#ff7a7a' : '#1b1d21'}
        strokeWidth={0.5}
      />
    ))}
    <circle
      cx={37}
      cy={56}
      r={2.5}
      fill={segments[7] ? '#ff3333' : '#2c2224'}
    />
  </g>
);

function renderSocketGraphics(
  sock: SocketDef,
  chipId: ChipId | null,
  powered: boolean,
  hasPowerProblem: boolean,
  onSocketClick: (id: string) => void
) {
  const n = packagePinCount(sock.pkg);
  const half = n / 2;
  const step = sock.pkg === 'DIP40' ? 14 : sock.pkg === 'DIP20' ? 14 : 15.5;
  const totalSpan = (n - 1) * 0.5 * step;
  const leftX = sock.x - totalSpan / 2;
  const spec = chipId ? CHIP_SPECS[chipId] : null;
  const innerOff = sock.isZif ? 46 : 54;
  const outerOff = sock.isZif ? 70 : 80;

  // Copper trace lines from socket pins to staggered jacks
  const traces: React.ReactNode[] = [];
  for (let p = 1; p <= half; p++) {
    const px = leftX + (p - 1) * step;
    const isOdd = p % 2 === 1;
    const jy = sock.y + (isOdd ? outerOff : innerOff);
    traces.push(
      <line
        key={`tb_${p}`}
        x1={px}
        y1={sock.y + 18}
        x2={px}
        y2={jy}
        stroke="#cbd5e1"
        strokeWidth={1.3}
      />
    );
  }
  for (let p = half + 1; p <= n; p++) {
    const idxFromLeft = n - p;
    const px = leftX + idxFromLeft * step;
    const isOdd = p % 2 === 1;
    const jy = sock.y - (isOdd ? innerOff : outerOff);
    traces.push(
      <line
        key={`tt_${p}`}
        x1={px}
        y1={sock.y - 18}
        x2={px}
        y2={jy}
        stroke="#cbd5e1"
        strokeWidth={1.3}
      />
    );
  }

  // Chip body positioning inside socket
  const chipSpan = spec ? (spec.packageSize / 2 - 1) * step + 18 : 0;
  const chipX = leftX - 9;

  return (
    <g key={sock.id}>
      {traces}

      {/* Socket label */}
      <text
        x={sock.isZif ? sock.x : leftX + 2}
        y={sock.y - 25}
        textAnchor={sock.isZif ? 'middle' : 'start'}
        fontSize={10.5}
        fontWeight={600}
        fill="#475569"
      >
        {sock.isZif ? 'DIP40活动插座' : sock.pkg}
      </text>

      {/* Pin number labels matching real silkscreen */}
      {Array.from({ length: half }, (_, i) => {
        const p = i + 1;
        const px = leftX + i * step;
        const isOdd = p % 2 === 1;
        return (
          <text
            key={`lb_${p}`}
            x={px}
            y={sock.y + (isOdd ? outerOff + 14 : innerOff - 10)}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={600}
            fill="#475569"
          >
            {p}
          </text>
        );
      })}
      {Array.from({ length: half }, (_, i) => {
        const p = n - i;
        const px = leftX + i * step;
        const isOdd = p % 2 === 1;
        return (
          <text
            key={`lt_${p}`}
            x={px}
            y={sock.y - (isOdd ? innerOff - 16 : outerOff + 10)}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={600}
            fill="#475569"
          >
            {p}
          </text>
        );
      })}

      {/* Clickable Socket + Chip area */}
      <g
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          onSocketClick(sock.id);
        }}
      >
        {sock.isZif ? (
          /* Teal 3M DIP40 ZIF socket */
          <g>
            <rect
              x={leftX - 16}
              y={sock.y - 21}
              width={totalSpan + 32}
              height={42}
              rx={4}
              fill="#3e9c91"
              stroke="#24635c"
              strokeWidth={1.6}
            />
            <rect
              x={leftX - 8}
              y={sock.y - 14}
              width={totalSpan + 16}
              height={28}
              rx={2}
              fill="#2f7d74"
            />
            {/* ZIF locking lever */}
            <line
              x1={leftX - 16}
              y1={sock.y + 16}
              x2={leftX - 36}
              y2={sock.y + 18}
              stroke="#94a3b8"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle cx={leftX - 38} cy={sock.y + 18} r={4.2} fill="#3e9c91" stroke="#24635c" strokeWidth={1} />
            {Array.from({ length: half }, (_, i) => {
              const px = leftX + i * step;
              return (
                <g key={`zpin_${i}`}>
                  <rect x={px - 2.5} y={sock.y - 14} width={5} height={4} fill="#182224" />
                  <rect x={px - 2.5} y={sock.y + 10} width={5} height={4} fill="#182224" />
                </g>
              );
            })}
          </g>
        ) : (
          /* Standard Black DIP socket */
          <g>
            <rect
              x={leftX - 10}
              y={sock.y - 19}
              width={totalSpan + 20}
              height={38}
              rx={2.5}
              fill="#1e2229"
              stroke="#0f172a"
              strokeWidth={1.2}
            />
            <path
              d={`M ${leftX - 10} ${sock.y - 5} A 5 5 0 0 1 ${leftX - 10} ${sock.y + 5}`}
              fill="#334155"
            />
            {Array.from({ length: half }, (_, i) => {
              const px = leftX + i * step;
              return (
                <g key={`spin_${i}`}>
                  <circle cx={px} cy={sock.y - 14} r={2.2} fill="#090d12" stroke="#94a3b8" strokeWidth={0.7} />
                  <circle cx={px} cy={sock.y + 14} r={2.2} fill="#090d12" stroke="#94a3b8" strokeWidth={0.7} />
                </g>
              );
            })}
          </g>
        )}

        {/* Inserted IC chip */}
        {spec && (
          <g>
            {/* Silver IC pins */}
            {Array.from({ length: spec.packageSize / 2 }, (_, i) => {
              const px = leftX + i * step;
              return (
                <g key={`cpin_${i}`}>
                  <rect x={px - 2} y={sock.y - 15} width={4} height={6} fill="#cbd5e1" rx={0.6} />
                  <rect x={px - 2} y={sock.y + 9} width={4} height={6} fill="#cbd5e1" rx={0.6} />
                </g>
              );
            })}
            {/* Black epoxy body */}
            <rect
              x={chipX}
              y={sock.y - 11}
              width={chipSpan}
              height={22}
              rx={2}
              fill="#262930"
              stroke={hasPowerProblem ? '#f59e0b' : powered ? '#22c55e' : '#0f172a'}
              strokeWidth={hasPowerProblem || powered ? 1.5 : 1}
            />
            {/* Orientation notch */}
            <path
              d={`M ${chipX} ${sock.y - 4.5} A 4.5 4.5 0 0 1 ${chipX} ${sock.y + 4.5}`}
              fill="#111317"
            />
            {/* Laser-etched chip name */}
            <text
              x={chipX + chipSpan / 2 + 2}
              y={sock.y + 3.5}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="ui-monospace, Consolas, monospace"
              fontWeight={700}
              fill="#e2e8f0"
              letterSpacing={0.3}
            >
              {spec.id}
            </text>
          </g>
        )}

        {/* Power dot indicator */}
        {spec && (
          <circle
            cx={leftX + totalSpan + 5}
            cy={sock.y - 25}
            r={3.6}
            fill={powered ? '#22c55e' : hasPowerProblem ? '#f59e0b' : '#94a3b8'}
            stroke="#fff"
            strokeWidth={0.8}
          />
        )}
      </g>
    </g>
  );
}

export const Tds7Board: React.FC<Tds7BoardProps> = ({
  svgRef,
  wires,
  socketChips,
  panelInputs,
  snapshot,
  tool,
  draftStartJackId,
  cursorPos,
  draftColor,
  selectedWireId,
  hoveredWireId,
  hoveredJackId,
  probeOverrideLevel,
  scopeCh1Jack,
  scopeCh2Jack,
  showSignalTint,
  onJackPointerDown,
  onJackPointerUp,
  onJackHover,
  onSocketClick,
  onSelectWire,
  onRemoveWire,
  onHoverWire,
  onTogglePower,
  onToggleSelfTest,
  onToggleP12,
  onToggleN12,
  onToggleSwitch,
  onPulseDown,
  onPulseUp,
  onStepBcdThumb,
  onToggleSpdt,
  onStepPot,
}) => {
  const powered = panelInputs.powerOn && !panelInputs.selfTest;
  const activeProbeLevel = probeOverrideLevel ?? snapshot.probeState;

  // Map jack -> wire count
  const wireCountByJack = React.useMemo(() => {
    const m: Record<string, number> = {};
    for (const w of wires) {
      m[w.from] = (m[w.from] ?? 0) + 1;
      m[w.to] = (m[w.to] ?? 0) + 1;
    }
    return m;
  }, [wires]);

  // Sockets with power warnings
  const socketHasWarning = React.useMemo(() => {
    const s: Record<string, boolean> = {};
    for (const d of snapshot.diagnostics) {
      if (d.socketId && (d.severity === 'error' || d.severity === 'warning')) {
        s[d.socketId] = true;
      }
    }
    return s;
  }, [snapshot.diagnostics]);

  const jackCursor =
    tool === 'erase'
      ? 'not-allowed'
      : tool === 'probe' || tool === 'scope_ch1' || tool === 'scope_ch2'
      ? 'crosshair'
      : 'pointer';

  const renderJack = (j: JackDef) => {
    const lvl = snapshot.jackLevels[j.id] ?? 'Z';
    const isHovered = hoveredJackId === j.id;
    const isDraft = draftStartJackId === j.id;
    const isConflict = snapshot.jackConflict[j.id];
    const isWired = (wireCountByJack[j.id] ?? 0) > 0;
    const isCh1 = scopeCh1Jack === j.id;
    const isCh2 = scopeCh2Jack === j.id;

    let ringColor = '#64748b';
    if (isConflict) ringColor = '#ef4444';
    else if (isDraft) ringColor = draftColor;
    else if (isHovered) ringColor = '#f59e0b';
    else if (showSignalTint && powered) {
      if (lvl === 1) ringColor = '#ef4444';
      else if (lvl === 0) ringColor = '#0284c7';
    } else if (j.kind === 'pwr5') ringColor = '#dc2626';
    else if (j.kind === 'gnd') ringColor = '#334155';

    // Check if this jack belongs to an unpopulated chip pin vs populated
    let pinHint = j.label;
    if (j.socketId && j.pinNumber != null) {
      const chipId = socketChips[j.socketId];
      if (chipId) {
        const spec = CHIP_SPECS[chipId];
        const sock = SOCKETS.find((s) => s.id === j.socketId)!;
        const cPin = mapSocketPinToChipPin(spec.packageSize, sock.pkg, j.pinNumber);
        const pDef = cPin ? spec.pins.find((p) => p.pin === cPin) : undefined;
        if (pDef) pinHint = `${chipId} 第${cPin}脚 ${pDef.name}`;
      }
    }

    return (
      <g
        key={j.id}
        style={{ cursor: jackCursor }}
        onPointerEnter={() => onJackHover(j.id)}
        onPointerLeave={() => onJackHover(null)}
        onPointerDown={(e) => onJackPointerDown(j.id, e)}
        onPointerUp={(e) => onJackPointerUp(j.id, e)}
      >
        <title>{pinHint}</title>
        {/* Invisible larger hit area */}
        <circle cx={j.x} cy={j.y} r={9.5} fill="transparent" />
        {/* Metallic outer collar */}
        <circle
          cx={j.x}
          cy={j.y}
          r={isHovered || isDraft ? 7.2 : 6.1}
          fill="#e2e8f0"
          stroke={ringColor}
          strokeWidth={isHovered || isDraft || isConflict ? 2.2 : 1.3}
        />
        {/* Inner bore */}
        <circle
          cx={j.x}
          cy={j.y}
          r={3.3}
          fill={isWired ? '#475569' : '#0f172a'}
        />
        {/* Stacked count badge if >= 2 wires */}
        {(wireCountByJack[j.id] ?? 0) >= 2 && (
          <circle cx={j.x + 5.5} cy={j.y - 5.5} r={3.5} fill="#0f172a" stroke="#facc15" strokeWidth={0.8} />
        )}
        {/* Oscilloscope probe clip badges */}
        {isCh1 && (
          <g transform={`translate(${j.x - 12}, ${j.y - 16})`} pointerEvents="none">
            <rect width={24} height={12} rx={3} fill="#eab308" stroke="#1e293b" strokeWidth={0.8} />
            <text x={12} y={9} textAnchor="middle" fontSize={8} fontWeight={800} fill="#0f172a">
              CH1
            </text>
          </g>
        )}
        {isCh2 && (
          <g transform={`translate(${j.x - 12}, ${j.y + 6})`} pointerEvents="none">
            <rect width={24} height={12} rx={3} fill="#06b6d4" stroke="#1e293b" strokeWidth={0.8} />
            <text x={12} y={9} textAnchor="middle" fontSize={8} fontWeight={800} fill="#0f172a">
              CH2
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      className="tds7-svg"
      onContextMenu={(e) => e.preventDefault()}
    >
      <defs>
        <linearGradient id="alu-frame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="45%" stopColor="#b8c2ce" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="panel-bg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#edf2f7" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
        <linearGradient id="chrome-handle" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      {/* Outer Suitcase Aluminum Frame */}
      <rect x={8} y={14} width={BOARD_W - 16} height={BOARD_H - 36} rx={18} fill="url(#alu-frame)" stroke="#64748b" strokeWidth={2.5} />
      {/* Top Metal Hinges */}
      <rect x={230} y={4} width={110} height={14} rx={3} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
      <rect x={1260} y={4} width={110} height={14} rx={3} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
      {/* Bottom Latches & Chrome Handle */}
      <rect x={315} y={BOARD_H - 22} width={86} height={18} rx={4} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
      <rect x={1195} y={BOARD_H - 22} width={86} height={18} rx={4} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
      <path
        d="M 655 1054 Q 800 1076 945 1054"
        fill="none"
        stroke="url(#chrome-handle)"
        strokeWidth={14}
        strokeLinecap="round"
      />
      {/* Corner Aluminum Protectors */}
      {[
        [10, 16],
        [BOARD_W - 44, 16],
        [10, BOARD_H - 56],
        [BOARD_W - 44, BOARD_H - 56],
      ].map(([cx, cy], i) => (
        <rect key={i} x={cx} y={cy} width={34} height={34} rx={8} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
      ))}

      {/* Inner Silkscreen Faceplate */}
      <rect x={44} y={38} width={BOARD_W - 88} height={BOARD_H - 76} rx={6} fill="url(#panel-bg)" stroke="#334155" strokeWidth={2} />

      {/* Panel Corner Screws */}
      {[
        [56, 50],
        [BOARD_W - 56, 50],
        [56, BOARD_H - 50],
        [BOARD_W - 56, BOARD_H - 50],
        [800, 48],
      ].map(([sx, sy], i) => (
        <g key={i}>
          <circle cx={sx} cy={sy} r={5} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
          <line x1={sx - 3} y1={sy - 2} x2={sx + 3} y2={sy + 2} stroke="#475569" strokeWidth={1} />
        </g>
      ))}

      {/* Serial Number Label */}
      <g transform="translate(64, 42)">
        <rect width={220} height={18} rx={2} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
        <text x={8} y={13} fontSize={10.5} fill="#475569" fontFamily="monospace">
          编号 TDS-7JLS2024
        </text>
      </g>

      {/* Main Silkscreen Section Borders */}
      {/* Top Row horizontal divider */}
      <line x1={48} y1={276} x2={BOARD_W - 48} y2={276} stroke="#334155" strokeWidth={1.5} />
      <line x1={204} y1={60} x2={204} y2={276} stroke="#334155" strokeWidth={1.4} />
      <line x1={962} y1={60} x2={962} y2={276} stroke="#334155" strokeWidth={1.4} />
      <line x1={1294} y1={60} x2={1294} y2={276} stroke="#334155" strokeWidth={1.4} />
      <line x1={962} y1={148} x2={1294} y2={148} stroke="#334155" strokeWidth={1.2} />
      <line x1={1294} y1={196} x2={BOARD_W - 48} y2={196} stroke="#334155" strokeWidth={1.2} />
      <rect x={48} y={60} width={BOARD_W - 96} height={926} rx={3} fill="none" stroke="#334155" strokeWidth={1.6} />

      {/* 1. AC Speaker */}
      <g>
        <text x={126} y={82} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1e293b">
          交流喇叭
        </text>
        <circle cx={131} cy={148} r={42} fill="#e2e8f0" stroke="#334155" strokeWidth={1.5} />
        {[-22, -11, 0, 11, 22].map((dy) =>
          [-22, -11, 0, 11, 22].map((dx) =>
            dx * dx + dy * dy <= 700 ? (
              <circle
                key={`${dx}_${dy}`}
                cx={131 + dx}
                cy={148 + dy}
                r={2.1}
                fill={snapshot.speakerFreq > 0 ? '#0f172a' : '#334155'}
              />
            ) : null
          )
        )}
        <text x={131} y={222} textAnchor="middle" fontSize={11} fontWeight={700} fill="#334155">
          IN
        </text>
      </g>

      {/* 2. 7-Segment Displays */}
      <g>
        <text x={582} y={77} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1e293b" letterSpacing={8}>
          七段数码管显示
        </text>
        {SEGMENT_PAIR_CENTERS.map(({ digits, cx }) => {
          const [dLeft, dRight] = digits;
          const leftData = snapshot.seg7Digits[dLeft - 1];
          const rightData = snapshot.seg7Digits[dRight - 1];
          return (
            <g key={`${dLeft}_${dRight}`}>
              <rect
                x={cx - 58}
                y={84}
                width={116}
                height={74}
                rx={4}
                fill="#1f2329"
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              <SevenSegDigit x={cx - 48} y={88} segments={leftData.segments} />
              <SevenSegDigit x={cx + 6} y={88} segments={rightData.segments} />
              <text
                x={cx}
                y={155}
                textAnchor="middle"
                fontSize={7.5}
                fill="#94a3b8"
                fontFamily="monospace"
              >
                LG5022BH-03
              </text>
              <text x={cx - 26} y={176} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#1e293b">
                LED{dLeft}
              </text>
              <text x={cx + 26} y={176} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#1e293b">
                LED{dRight}
              </text>
            </g>
          );
        })}

        {/* Labels for 7-segment jacks */}
        {ALL_JACKS.filter((j) => j.kind === 'seg7_raw' || j.kind === 'seg7_bcd').map((j) => (
          <text
            key={`lbl_${j.id}`}
            x={j.x}
            y={j.y - 10}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={700}
            fill="#334155"
          >
            {j.shortLabel}
          </text>
        ))}
      </g>

      {/* 3. 8-Channel Logic Analyzer */}
      <g>
        <text x={1128} y={78} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={2}>
          八路逻辑分析仪
        </text>
        {/* 10-pin IDC shrouded socket */}
        <rect x={978} y={90} width={58} height={36} rx={3} fill="#1e2229" stroke="#0f172a" strokeWidth={1.5} />
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i}>
            <rect x={985 + i * 10} y={98} width={4} height={4} fill="#cbd5e1" />
            <rect x={985 + i * 10} y={114} width={4} height={4} fill="#cbd5e1" />
          </g>
        ))}
        {ALL_JACKS.filter((j) => j.kind === 'la_ch').map((j) => (
          <text
            key={`lbl_${j.id}`}
            x={j.x + 11}
            y={j.y + 3.5}
            textAnchor="start"
            fontSize={9.5}
            fontWeight={700}
            fill="#334155"
          >
            {j.shortLabel}
          </text>
        ))}
      </g>

      {/* 4. 12 LED Level Indicators (L11..L0) */}
      <g>
        <text x={1128} y={166} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={2}>
          LED 电平显示
        </text>
        {Array.from({ length: 12 }, (_, pos) => {
          const ledNum = 11 - pos;
          const x = 977 + pos * 27.5;
          const on = snapshot.ledStates[ledNum] === 1;
          const baseColor = ledNum >= 8 ? '#dc2626' : ledNum >= 4 ? '#eab308' : '#16a34a';
          const glowColor = ledNum >= 8 ? '#ff4d4d' : ledNum >= 4 ? '#fde047' : '#4ade80';
          return (
            <g key={ledNum}>
              {on && <circle cx={x} cy={190} r={13} fill={glowColor} opacity={0.38} />}
              <circle
                cx={x}
                cy={190}
                r={7.2}
                fill={on ? glowColor : baseColor}
                stroke="#334155"
                strokeWidth={1.2}
                opacity={on ? 1 : 0.48}
              />
              <circle cx={x - 2} cy={188} r={2} fill="#fff" opacity={0.55} />
              <text x={x} y={216} textAnchor="middle" fontSize={10} fontWeight={700} fill="#1e293b">
                L{ledNum}
              </text>
            </g>
          );
        })}
      </g>

      {/* 5. Power Switch & Self-Test Panel */}
      <g>
        <text x={1422} y={78} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b">
          电源开关
        </text>
        {/* Power LED (Red) */}
        {panelInputs.powerOn && <circle cx={1326} cy={94} r={10} fill="#ff4d4d" opacity={0.4} />}
        <circle
          cx={1326}
          cy={94}
          r={5.8}
          fill={panelInputs.powerOn ? '#ff3b3b' : '#7f1d1d'}
          stroke="#334155"
          strokeWidth={1}
        />
        <text x={1326} y={110} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#334155">
          电源
        </text>

        {/* Self-Test LED (Yellow) */}
        {panelInputs.powerOn && panelInputs.selfTest && (
          <circle cx={1368} cy={94} r={10} fill="#fde047" opacity={0.45} />
        )}
        <circle
          cx={1368}
          cy={94}
          r={5.8}
          fill={panelInputs.powerOn && panelInputs.selfTest ? '#facc15' : '#713f12'}
          stroke="#334155"
          strokeWidth={1}
        />
        <text x={1368} y={110} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#334155">
          自检
        </text>

        {/* +12V / -12V Jumper Headers */}
        <g style={{ cursor: 'pointer' }} onClick={onToggleP12}>
          <rect x={1314} y={120} width={24} height={12} rx={2} fill={panelInputs.p12Enabled ? '#dc2626' : '#94a3b8'} stroke="#1e293b" strokeWidth={1} />
          <text x={1326} y={139} textAnchor="middle" fontSize={8.5} fill="#334155">
            {panelInputs.p12Enabled ? '通' : '断'}
          </text>
          <text x={1326} y={172} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#1e293b">
            +12V
          </text>
        </g>
        <g style={{ cursor: 'pointer' }} onClick={onToggleN12}>
          <rect x={1356} y={120} width={24} height={12} rx={2} fill={panelInputs.n12Enabled ? '#dc2626' : '#94a3b8'} stroke="#1e293b" strokeWidth={1} />
          <text x={1368} y={139} textAnchor="middle" fontSize={8.5} fill="#334155">
            {panelInputs.n12Enabled ? '通' : '断'}
          </text>
          <text x={1368} y={172} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#1e293b">
            -12V
          </text>
        </g>

        {/* Main Metal Power Toggle Switch */}
        <g style={{ cursor: 'pointer' }} onClick={onTogglePower}>
          <rect x={1402} y={88} width={38} height={64} rx={4} fill="#cbd5e1" stroke="#334155" strokeWidth={1.6} />
          <circle cx={1421} cy={120} r={10} fill="#64748b" stroke="#1e293b" strokeWidth={1.2} />
          <rect
            x={1415}
            y={panelInputs.powerOn ? 94 : 120}
            width={12}
            height={26}
            rx={4}
            fill={panelInputs.powerOn ? '#16a34a' : '#1e293b'}
            stroke="#0f172a"
            strokeWidth={1.2}
          />
          <text x={1421} y={168} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={panelInputs.powerOn ? '#15803d' : '#dc2626'}>
            {panelInputs.powerOn ? '已通电' : '已断电'}
          </text>
        </g>

        {/* Self-Test Slide Switch */}
        <g style={{ cursor: 'pointer' }} onClick={onToggleSelfTest}>
          <text x={1466} y={102} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">
            自检开关
          </text>
          <rect x={1458} y={110} width={18} height={36} rx={3} fill="#991b1b" stroke="#1e293b" strokeWidth={1.2} />
          <rect
            x={1460}
            y={panelInputs.selfTest ? 112 : 128}
            width={14}
            height={16}
            rx={2}
            fill="#1e293b"
          />
          <text x={1498} y={122} fontSize={9.5} fontWeight={700} fill={panelInputs.selfTest ? '#d97706' : '#475569'}>
            自检
          </text>
          <text x={1498} y={142} fontSize={9.5} fontWeight={700} fill={!panelInputs.selfTest ? '#15803d' : '#475569'}>
            正常
          </text>
        </g>

        <text x={1422} y={189} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#b91c1c">
          注意：自检时不可以做实验！！！
        </text>
      </g>

      {/* 6. Alarm Circuit */}
      <g>
        <text x={1422} y={214} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b">
          报警电路
        </text>
        {snapshot.alarmTriggered && (
          <circle cx={1330} cy={238} r={14} fill="#ff2e2e" opacity={0.55} />
        )}
        <circle
          cx={1330}
          cy={238}
          r={7.5}
          fill={snapshot.alarmTriggered ? '#ff3333' : '#7f1d1d'}
          stroke="#1e293b"
          strokeWidth={1.2}
        />
        <text x={1330} y={260} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">
          报警
        </text>
        {/* Black buzzer & yellow relay matching photo */}
        <circle cx={1382} cy={244} r={14} fill="#1e2229" stroke="#0f172a" strokeWidth={1.5} />
        <circle cx={1382} cy={244} r={4.5} fill="#090d12" />
        <rect x={1426} y={224} width={64} height={38} rx={3} fill="#d9a441" stroke="#926b22" strokeWidth={1.4} />
      </g>

      {/* Middle Area Dividers */}
      <line x1={48} y1={492} x2={1232} y2={492} stroke="#94a3b8" strokeWidth={1} />
      <line x1={1232} y1={276} x2={1232} y2={718} stroke="#334155" strokeWidth={1.4} />
      <line x1={48} y1={718} x2={BOARD_W - 48} y2={718} stroke="#334155" strokeWidth={1.6} />

      {/* IC Sockets (16 Fixed + 2 DIP40 ZIF) */}
      {SOCKETS.map((sock) =>
        renderSocketGraphics(
          sock,
          socketChips[sock.id] ?? null,
          Boolean(snapshot.poweredSockets[sock.id]),
          Boolean(socketHasWarning[sock.id]),
          onSocketClick
        )
      )}

      {/* Power Rail Labels (+5V / GND) */}
      {POWER_RAILS.map((r) => (
        <text
          key={`pr_${r.id}`}
          x={r.x}
          y={r.y - 12}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={800}
          fill={r.kind === 'pwr5' ? '#dc2626' : '#1e293b'}
        >
          {r.kind === 'pwr5' ? '+5V' : 'GND'}
        </text>
      ))}

      {/* Middle-Lower Strip: Fixed Freq + Discrete + SPDT */}
      <line x1={48} y1={824} x2={BOARD_W - 48} y2={824} stroke="#334155" strokeWidth={1.6} />
      <line x1={558} y1={718} x2={558} y2={824} stroke="#334155" strokeWidth={1.4} />
      <line x1={1138} y1={718} x2={1138} y2={824} stroke="#334155" strokeWidth={1.4} />
      <line x1={1326} y1={718} x2={1326} y2={824} stroke="#334155" strokeWidth={1.4} />

      {/* Fixed Frequency Generator */}
      <g>
        <text x={303} y={744} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={8}>
          固定频率源
        </text>
        {FIXED_FREQ_DEFS.map((f, i) => (
          <text
            key={f.id}
            x={92 + i * 54}
            y={772}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fill="#1e293b"
          >
            {f.label}
          </text>
        ))}
      </g>

      {/* Discrete Components */}
      <g>
        {/* 9013 NPN Transistor symbol */}
        <circle cx={602} cy={767} r={12} fill="none" stroke="#1e293b" strokeWidth={1.4} />
        <line x1={598} y1={759} x2={598} y2={775} stroke="#1e293b" strokeWidth={2} />
        <line x1={586} y1={766} x2={598} y2={766} stroke="#1e293b" strokeWidth={1.4} />
        <line x1={598} y1={763} x2={616} y2={742} stroke="#1e293b" strokeWidth={1.4} />
        <line x1={598} y1={770} x2={616} y2={792} stroke="#1e293b" strokeWidth={1.4} />
        <text x={576} y={757} fontSize={10} fontWeight={700} fill="#334155">b</text>
        <text x={625} y={745} fontSize={10} fontWeight={700} fill="#334155">c</text>
        <text x={625} y={798} fontSize={10} fontWeight={700} fill="#334155">e</text>
        <text x={635} y={771} fontSize={9.5} fontWeight={700} fill="#1e293b" transform="rotate(-90 635 771)" textAnchor="middle">
          9013
        </text>

        {DISCRETE_PARTS.map((part, idx) => {
          const x = 656 + idx * 44;
          return (
            <g key={part.id}>
              <line x1={x} y1={742} x2={x} y2={792} stroke="#1e293b" strokeWidth={1.3} />
              {part.kind === 'resistor' && (
                <rect x={x - 4} y={755} width={8} height={24} fill="#f8fafc" stroke="#1e293b" strokeWidth={1.3} />
              )}
              {part.kind === 'capacitor' && (
                <g>
                  <rect x={x - 6} y={763} width={12} height={8} fill="#e2e8f0" />
                  <line x1={x - 6} y1={763} x2={x + 6} y2={763} stroke="#1e293b" strokeWidth={2} />
                  <line x1={x - 6} y1={771} x2={x + 6} y2={771} stroke="#1e293b" strokeWidth={2} />
                </g>
              )}
              {part.kind === 'diode' && (
                <g>
                  <polygon points={`${x - 5},760 ${x + 5},760 ${x},772`} fill="#1e293b" />
                  <line x1={x - 6} y1={772} x2={x + 6} y2={772} stroke="#1e293b" strokeWidth={2} />
                </g>
              )}
              <text
                x={x + 21}
                y={767}
                fontSize={9}
                fontWeight={700}
                fill="#1e293b"
                transform={`rotate(-90 ${x + 21} 767)`}
                textAnchor="middle"
              >
                {part.label}
              </text>
            </g>
          );
        })}

        {/* 4 SPDT Switches */}
        <text x={1232} y={732} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#1e293b">
          单刀双掷开关
        </text>
        {SPDT_X_CENTERS.map((cx, idx) => {
          const isUp = panelInputs.spdtStates[idx];
          return (
            <g
              key={idx}
              style={{ cursor: 'pointer' }}
              onClick={() => onToggleSpdt(idx as 0 | 1 | 2 | 3)}
            >
              <rect x={cx - 3} y={750} width={16} height={36} rx={2} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
              <rect
                x={cx - 1}
                y={isUp ? 752 : 769}
                width={12}
                height={15}
                rx={1.5}
                fill="#1e293b"
              />
            </g>
          );
        })}
      </g>

      {/* Bottom Row Dividers */}
      <line x1={468} y1={824} x2={468} y2={986} stroke="#334155" strokeWidth={1.4} />
      <line x1={576} y1={824} x2={576} y2={986} stroke="#334155" strokeWidth={1.4} />
      <line x1={740} y1={824} x2={740} y2={986} stroke="#334155" strokeWidth={1.4} />
      <line x1={1182} y1={824} x2={1182} y2={986} stroke="#334155" strokeWidth={1.4} />
      <line x1={1298} y1={824} x2={1298} y2={986} stroke="#334155" strokeWidth={1.4} />

      {/* Potentiometers (1K, 4.7K, 100K) + Crystal */}
      <g>
        <rect x={68} y={840} width={38} height={24} rx={3} fill="#d1d5db" stroke="#64748b" strokeWidth={1.4} />
        <text x={87} y={856} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#475569">
          1.000MHz
        </text>
        <text x={335} y={852} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={5}>
          电位器组
        </text>
        {POT_DEFS.map((pot, idx) => {
          const ratio = panelInputs.pots[idx] ?? 0.5;
          const angle = -135 + ratio * 270;
          return (
            <g key={pot.id}>
              {/* Resistor symbol connecting the 3 jacks */}
              <line x1={pot.cx + 44} y1={882} x2={pot.cx + 44} y2={942} stroke="#1e293b" strokeWidth={1.3} />
              <rect x={pot.cx + 22} y={892} width={10} height={36} fill="#f8fafc" stroke="#1e293b" strokeWidth={1.3} />
              <line x1={pot.cx + 32} y1={912} x2={pot.cx + 44} y2={912} stroke="#1e293b" strokeWidth={1.4} />
              {/* Rotary Knob */}
              <g style={{ cursor: 'pointer' }} onClick={() => onStepPot(idx as 0 | 1 | 2)}>
                <circle cx={pot.cx - 8} cy={912} r={22} fill="#d6c5a3" stroke="#786b51" strokeWidth={1.8} />
                <circle cx={pot.cx - 8} cy={912} r={16} fill="#e7d9bc" stroke="#a69677" strokeWidth={1} />
                <line
                  x1={pot.cx - 8}
                  y1={912}
                  x2={(pot.cx - 8) + Math.sin((angle * Math.PI) / 180) * 14}
                  y2={912 - Math.cos((angle * Math.PI) / 180) * 14}
                  stroke="#334155"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </g>
              <text x={pot.cx - 8} y={954} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#1e293b">
                {pot.label}
              </text>
            </g>
          );
        })}
        <text x={140} y={976} fontSize={12.5} fontWeight={800} fontStyle="italic" fill="#1e293b">
          清华科教
        </text>
      </g>

      {/* DC Buzzer */}
      <g>
        <text x={522} y={848} textAnchor="middle" fontSize={13.5} fontWeight={700} fill="#1e293b">
          直流
        </text>
        <text x={522} y={865} textAnchor="middle" fontSize={13.5} fontWeight={700} fill="#1e293b">
          蜂鸣器
        </text>
        {snapshot.buzzerOn && <circle cx={502} cy={910} r={24} fill="#f59e0b" opacity={0.38} />}
        <circle cx={502} cy={910} r={17} fill="#1e2229" stroke="#0f172a" strokeWidth={1.6} />
        <circle cx={502} cy={910} r={5} fill="#090d12" />
        <text x={556} y={895} fontSize={12} fontWeight={800} fill="#dc2626">+</text>
        <text x={556} y={932} fontSize={12} fontWeight={800} fill="#1e293b">-</text>
      </g>

      {/* Logic Probe */}
      <g>
        <text x={658} y={850} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={3}>
          逻辑笔
        </text>
        {/* High (Red) */}
        <text x={614} y={874} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">高</text>
        {powered && activeProbeLevel === 1 && <circle cx={614} cy={894} r={12} fill="#ff4d4d" opacity={0.45} />}
        <circle
          cx={614}
          cy={894}
          r={7}
          fill={powered && activeProbeLevel === 1 ? '#ff3333' : '#991b1b'}
          stroke="#334155"
          strokeWidth={1.2}
          opacity={powered && activeProbeLevel === 1 ? 1 : 0.45}
        />
        {/* Low (Green) */}
        <text x={656} y={874} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">低</text>
        {powered && activeProbeLevel === 0 && <circle cx={656} cy={894} r={12} fill="#4ade80" opacity={0.45} />}
        <circle
          cx={656}
          cy={894}
          r={7}
          fill={powered && activeProbeLevel === 0 ? '#22c55e' : '#166534'}
          stroke="#334155"
          strokeWidth={1.2}
          opacity={powered && activeProbeLevel === 0 ? 1 : 0.45}
        />
        {/* Hi-Z (Yellow) */}
        <text x={698} y={874} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">高阻态</text>
        {powered && activeProbeLevel === 'Z' && <circle cx={698} cy={894} r={12} fill="#fde047" opacity={0.45} />}
        <circle
          cx={698}
          cy={894}
          r={7}
          fill={powered && activeProbeLevel === 'Z' ? '#facc15' : '#854d0e'}
          stroke="#334155"
          strokeWidth={1.2}
          opacity={powered && activeProbeLevel === 'Z' ? 1 : 0.45}
        />
        <text x={656} y={920} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">
          · IN
        </text>
      </g>

      {/* 12 Logic Level Switches (K11..K0) */}
      <g>
        <text x={962} y={848} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={5}>
          逻辑电平开关
        </text>
        {Array.from({ length: 12 }, (_, pos) => {
          const kNum = 11 - pos;
          const x = 768 + pos * 35.5;
          const isOn = panelInputs.switches[kNum] === 1;
          return (
            <g key={kNum}>
              {/* LED above switch */}
              {powered && isOn && <circle cx={x} cy={895} r={9} fill="#ff4d4d" opacity={0.45} />}
              <circle
                cx={x}
                cy={895}
                r={5.2}
                fill={powered && isOn ? '#ff3333' : '#7f1d1d'}
                stroke="#334155"
                strokeWidth={1}
                opacity={powered && isOn ? 1 : 0.45}
              />
              {/* Toggle Switch Body */}
              <g style={{ cursor: 'pointer' }} onClick={() => onToggleSwitch(kNum)}>
                <rect x={x - 10} y={912} width={20} height={42} rx={3} fill="#cbd5e1" stroke="#334155" strokeWidth={1.4} />
                <rect x={x - 6} y={916} width={12} height={34} rx={1.5} fill="#475569" />
                <rect
                  x={x - 5.5}
                  y={isOn ? 917 : 933}
                  width={11}
                  height={16}
                  rx={1.5}
                  fill={isOn ? '#dc2626' : '#0f172a'}
                  stroke="#f8fafc"
                  strokeWidth={0.6}
                />
              </g>
              <text x={x} y={969} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#1e293b">
                K{kNum}
              </text>
            </g>
          );
        })}
      </g>

      {/* 2 Single Pulses */}
      <g>
        <text x={1240} y={848} textAnchor="middle" fontSize={13.5} fontWeight={700} fill="#1e293b">
          单 脉 冲
        </text>
        <text x={1206} y={886} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">┌┐</text>
        <text x={1230} y={886} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">┐┌</text>
        <text x={1258} y={886} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">┌┐</text>
        <text x={1282} y={886} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">┐┌</text>
        {[0, 1].map((idx) => {
          const bx = idx === 0 ? 1204 : 1256;
          const pressed = panelInputs.pulses[idx];
          return (
            <g
              key={idx}
              style={{ cursor: 'pointer' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onPulseDown(idx as 0 | 1);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onPulseUp(idx as 0 | 1);
              }}
              onPointerLeave={() => {
                if (pressed) onPulseUp(idx as 0 | 1);
              }}
            >
              <rect
                x={bx}
                y={898}
                width={28}
                height={56}
                rx={3}
                fill={pressed ? '#334155' : '#1e2229'}
                stroke={pressed ? '#f59e0b' : '#0f172a'}
                strokeWidth={1.6}
              />
              <rect
                x={bx + 5}
                y={pressed ? 912 : 906}
                width={18}
                height={36}
                rx={2}
                fill={pressed ? '#0f172a' : '#2d333b'}
              />
              <text x={bx + 14} y={969} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#334155">
                P{idx + 1}
              </text>
            </g>
          );
        })}
      </g>

      {/* 3-Digit BCD Thumbwheel Switches (Z Y X) */}
      <g>
        <text x={1420} y={848} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1e293b" letterSpacing={5}>
          拨码开关
        </text>
        {ALL_JACKS.filter((j) => j.kind === 'bcd').map((j) => (
          <text
            key={`lbl_${j.id}`}
            x={j.x + 9}
            y={j.y + 3.5}
            textAnchor="start"
            fontSize={9.5}
            fontWeight={700}
            fill="#334155"
          >
            {j.shortLabel}
          </text>
        ))}

        {/* Thumbwheel module Z Y X */}
        <rect x={1438} y={868} width={96} height={86} rx={4} fill="#1f2329" stroke="#0f172a" strokeWidth={1.5} />
        {[2, 1, 0].map((thumbIdx, col) => {
          const x = 1444 + col * 28;
          const letter = ['X', 'Y', 'Z'][thumbIdx];
          const val = panelInputs.bcdThumbs[thumbIdx];
          return (
            <g key={letter}>
              {/* + button */}
              <g style={{ cursor: 'pointer' }} onClick={() => onStepBcdThumb(thumbIdx as 0 | 1 | 2, 1)}>
                <rect x={x} y={874} width={22} height={16} rx={2} fill="#334155" stroke="#475569" strokeWidth={0.8} />
                <text x={x + 11} y={885} textAnchor="middle" fontSize={11} fontWeight={700} fill="#e2e8f0">+</text>
              </g>
              {/* Wheel window */}
              <rect x={x} y={894} width={22} height={32} rx={2} fill="#090d12" stroke="#475569" strokeWidth={1} />
              <text x={x + 11} y={917} textAnchor="middle" fontSize={19} fontWeight={800} fontFamily="monospace" fill="#f8fafc">
                {val}
              </text>
              {/* - button */}
              <g style={{ cursor: 'pointer' }} onClick={() => onStepBcdThumb(thumbIdx as 0 | 1 | 2, -1)}>
                <rect x={x} y={930} width={22} height={16} rx={2} fill="#334155" stroke="#475569" strokeWidth={0.8} />
                <text x={x + 11} y={941} textAnchor="middle" fontSize={12} fontWeight={700} fill="#e2e8f0">-</text>
              </g>
              <text x={x + 11} y={969} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">
                {letter}
              </text>
            </g>
          );
        })}
      </g>

      {/* Bottom Silkscreen Title Strip */}
      <text x={800} y={1020} textAnchor="middle" fontSize={22} fontWeight={800} fill="#1e293b" letterSpacing={4}>
        TDS-7 数字系统综合实验平台
      </text>
      <text x={1380} y={1020} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1e293b">
        北京华控通力科技有限公司
      </text>

      {/* Wires rendered BELOW interactive jack click hit targets? No — plugs on top, jacks clickable! */}
      <WireLayer
        wires={wires}
        draftStartJackId={draftStartJackId}
        cursorPos={cursorPos}
        draftColor={draftColor}
        selectedWireId={selectedWireId}
        hoveredWireId={hoveredWireId}
        hoveredJackId={hoveredJackId}
        eraseMode={tool === 'erase'}
        showSignalTint={showSignalTint}
        jackLevels={snapshot.jackLevels}
        onSelectWire={onSelectWire}
        onRemoveWire={onRemoveWire}
        onHoverWire={onHoverWire}
      />

      {/* Interactive Jack Nodes on top so clicking a wired jack still works smoothly */}
      <g className="jack-layer">{ALL_JACKS.map(renderJack)}</g>

      {/* Hover Tooltip inside SVG if hovering any jack */}
      {hoveredJackId && JACK_MAP[hoveredJackId] && (() => {
        const j = JACK_MAP[hoveredJackId];
        const lvl = snapshot.jackLevels[j.id];
        const lvlLabel = lvl === 1 ? '高电平 (1)' : lvl === 0 ? '低电平 (0)' : '悬空 (Z / TTL≈1)';
        let title = j.label;
        if (j.socketId && j.pinNumber != null && socketChips[j.socketId]) {
          const cid = socketChips[j.socketId]!;
          const spec = CHIP_SPECS[cid];
          const sock = SOCKETS.find((s) => s.id === j.socketId)!;
          const cPin = mapSocketPinToChipPin(spec.packageSize, sock.pkg, j.pinNumber);
          const pDef = cPin ? spec.pins.find((p) => p.pin === cPin) : undefined;
          if (pDef) title = `${cid} #${cPin} ${pDef.name} (${pDef.desc})`;
        }
        const tx = Math.min(BOARD_W - 310, Math.max(54, j.x - 120));
        const ty = j.y > 140 ? j.y - 46 : j.y + 18;
        return (
          <g transform={`translate(${tx}, ${ty})`} pointerEvents="none">
            <rect width={290} height={32} rx={5} fill="#0f172a" fillOpacity={0.94} stroke="#334155" strokeWidth={1} />
            <text x={10} y={13} fontSize={10.5} fontWeight={700} fill="#f8fafc">
              {title.slice(0, 34)}
            </text>
            <text x={10} y={26} fontSize={9.5} fill={lvl === 1 ? '#f87171' : lvl === 0 ? '#38bdf8' : '#facc15'}>
              当前状态：{powered ? lvlLabel : '实验箱未通电'}
              {snapshot.jackConflict[j.id] ? ' · 电平冲突!' : ''}
            </text>
          </g>
        );
      })()}
    </svg>
  );
};
