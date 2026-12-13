import {
  ALL_JACKS,
  DISCRETE_PARTS,
  FIXED_FREQ_DEFS,
  JACK_MAP,
  SOCKET_MAP,
  mapChipPinToSocketPin,
  mapSocketPinToChipPin,
} from '../board/tds7Layout';
import type {
  Bit,
  ChipId,
  ChipInternalState,
  DiagnosticItem,
  LogicLevel,
  PanelInputs,
  SimulationSnapshot,
  WaveformPoint,
  Wire,
} from '../types/lab';
import { CHIP_SPECS, TABLE_48_SEGMENTS, createInitialChipState, evaluateChipStep } from './chips';

const BUILTIN_BCD_SEGMENTS: [boolean, boolean, boolean, boolean, boolean, boolean, boolean][] = [
  [true, true, true, true, true, true, false], // 0
  [false, true, true, false, false, false, false], // 1
  [true, true, false, true, true, false, true], // 2
  [true, true, true, true, false, false, true], // 3
  [false, true, true, false, false, true, true], // 4
  [true, false, true, true, false, true, true], // 5
  [true, false, true, true, true, true, true], // 6
  [true, true, true, false, false, false, false], // 7
  [true, true, true, true, true, true, true], // 8
  [true, true, true, true, false, true, true], // 9
  [true, true, true, false, true, true, true], // A (10)
  [false, false, true, true, true, true, true], // b (11)
  [true, false, false, true, true, true, false], // C (12)
  [false, true, true, true, true, false, true], // d (13)
  [true, false, false, true, true, true, true], // E (14)
  [false, false, false, false, false, false, false], // Blank (15)
];

const BLANK_SEGMENTS: [boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
  false,
  false,
  false,
  false,
  false,
  false,
  false,
  false,
];

const ALL_JACK_IDS = ALL_JACKS.map((j) => j.id);
const JACK_COUNT = ALL_JACK_IDS.length;
const JACK_INDEX = new Map<string, number>(ALL_JACK_IDS.map((id, i) => [id, i]));

const PWR5_INDICES = ALL_JACKS.flatMap((j, i) => (j.kind === 'pwr5' ? [i] : []));
const GND_INDICES = ALL_JACKS.flatMap((j, i) => (j.kind === 'gnd' ? [i] : []));
const PWR12P_IDX = JACK_INDEX.get('pwr_p12')!;
const PWR12N_IDX = JACK_INDEX.get('pwr_n12')!;
const SW_INDICES = Array.from({ length: 12 }, (_, k) => JACK_INDEX.get(`sw_K${k}`)!);
const PULSE_POS_INDICES = [JACK_INDEX.get('pulse1_pos')!, JACK_INDEX.get('pulse2_pos')!];
const PULSE_NEG_INDICES = [JACK_INDEX.get('pulse1_neg')!, JACK_INDEX.get('pulse2_neg')!];
const BCD_INDICES = (['X', 'Y', 'Z'] as const).map((name) =>
  Array.from({ length: 4 }, (_, bit) => JACK_INDEX.get(`bcd_${name}${bit}`)!)
);
const CLK_INDICES = FIXED_FREQ_DEFS.map((f) => ({
  id: f.id,
  label: f.label,
  hz: f.hz,
  idx: JACK_INDEX.get(f.id)!,
}));

const DISCRETE_RESISTOR_PAIRS = DISCRETE_PARTS.filter((p) => p.kind === 'resistor').map((p) => [
  JACK_INDEX.get(`${p.id}_t`)!,
  JACK_INDEX.get(`${p.id}_b`)!,
]);
const DISCRETE_DIODE_PAIRS = DISCRETE_PARTS.filter((p) => p.kind === 'diode').map((p) => [
  JACK_INDEX.get(`${p.id}_t`)!,
  JACK_INDEX.get(`${p.id}_b`)!,
]);
const POT_TRIPLES = ['pot_1k', 'pot_4k7', 'pot_100k'].map((id) => [
  JACK_INDEX.get(`${id}_t`)!,
  JACK_INDEX.get(`${id}_w`)!,
  JACK_INDEX.get(`${id}_b`)!,
]);
const Q9013_B = JACK_INDEX.get('q9013_b')!;
const Q9013_C = JACK_INDEX.get('q9013_c')!;
const Q9013_E = JACK_INDEX.get('q9013_e')!;

interface FastNetTopology {
  rootOf: Int32Array;
  multiJackRoots: number[];
  jacksByRoot: Map<number, number[]>;
}

function buildTopology(wires: Wire[], panelInputs: PanelInputs): FastNetTopology {
  const parent = new Int32Array(JACK_COUNT);
  for (let i = 0; i < JACK_COUNT; i++) parent[i] = i;

  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (c !== r) {
      const n = parent[c];
      parent[c] = r;
      c = n;
    }
    return r;
  };
  const union = (a: number | undefined, b: number | undefined) => {
    if (a === undefined || b === undefined) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (const w of wires) {
    union(JACK_INDEX.get(w.from), JACK_INDEX.get(w.to));
  }
  for (let i = 0; i < 4; i++) {
    const com = JACK_INDEX.get(`spdt_${i + 1}_com`);
    const thr = JACK_INDEX.get(`spdt_${i + 1}_${panelInputs.spdtStates[i] ? 'a' : 'b'}`);
    union(com, thr);
  }

  const rootOf = new Int32Array(JACK_COUNT);
  const countByRoot = new Int32Array(JACK_COUNT);
  for (let i = 0; i < JACK_COUNT; i++) {
    const r = find(i);
    rootOf[i] = r;
    countByRoot[r]++;
  }

  const multiJackRoots: number[] = [];
  const jacksByRoot = new Map<number, number[]>();
  for (let i = 0; i < JACK_COUNT; i++) {
    const r = rootOf[i];
    if (countByRoot[r] > 1) {
      let arr = jacksByRoot.get(r);
      if (!arr) {
        arr = [];
        jacksByRoot.set(r, arr);
        multiJackRoots.push(r);
      }
      arr.push(i);
    }
  }

  return { rootOf, multiJackRoots, jacksByRoot };
}

export interface StepInput {
  wires: Wire[];
  socketChips: Record<string, ChipId | null>;
  panelInputs: PanelInputs;
  chipStates: Record<string, ChipInternalState>;
  clockLevels: Record<string, Bit>;
  tick: number;
  timeNs: number;
}

export interface StepOutput {
  snapshot: SimulationSnapshot;
  nextChipStates: Record<string, ChipInternalState>;
  glitchPoints: Array<{
    offsetNs: number;
    jackLevels: Record<string, LogicLevel>;
  }>;
}

export function createDefaultClockLevels(): Record<string, Bit> {
  return Object.fromEntries(FIXED_FREQ_DEFS.map((f) => [f.id, 0 as Bit]));
}

export function createInitialChipStates(
  socketChips: Record<string, ChipId | null>
): Record<string, ChipInternalState> {
  const states: Record<string, ChipInternalState> = {};
  for (const [sockId, chipId] of Object.entries(socketChips)) {
    if (chipId) {
      states[sockId] = createInitialChipState(chipId);
    }
  }
  return states;
}

export function cloneChipStates(
  states: Record<string, ChipInternalState>
): Record<string, ChipInternalState> {
  const copy: Record<string, ChipInternalState> = {};
  for (const [k, v] of Object.entries(states)) {
    copy[k] = {
      q: [...v.q],
      prevClk: [...v.prevClk],
      outputs: v.outputs ? { ...v.outputs } : {},
      glitchMask: v.glitchMask,
    };
  }
  return copy;
}

// Fast internal numeric encoding: 0=0, 1=1, 2='Z'
type NumLevel = 0 | 1 | 2;

function resolveNetsFast(
  topo: FastNetTopology,
  panelInputs: PanelInputs,
  clockLevels: Record<string, Bit>,
  chipOutputs: Record<string, Record<number, LogicLevel>>,
  socketChips: Record<string, ChipId | null>,
  poweredSockets: Record<string, boolean>,
  collectConflictDetails: boolean
): {
  rootLevels: Uint8Array;
  conflictRoots: Uint8Array;
  powerShortReason: string | null;
  conflictNetDrivers: Array<{ jackIds: string[]; drivers: string[] }>;
} {
  const powered = panelInputs.powerOn && !panelInputs.selfTest;
  const { rootOf } = topo;

  const hasHigh = new Uint8Array(JACK_COUNT);
  const hasLow = new Uint8Array(JACK_COUNT);
  // Bitmask per root: 1=5V, 2=GND, 4=+12V, 8=-12V
  const railMask = new Uint8Array(JACK_COUNT);
  const highDrivers = collectConflictDetails ? new Map<number, string[]>() : null;
  const lowDrivers = collectConflictDetails ? new Map<number, string[]>() : null;

  const addDriver = (jackIdx: number, bit: Bit, label?: string, railBit = 0) => {
    const r = rootOf[jackIdx];
    if (bit === 1) {
      hasHigh[r] = 1;
      if (highDrivers && label) {
        const arr = highDrivers.get(r) ?? [];
        arr.push(label);
        highDrivers.set(r, arr);
      }
    } else {
      hasLow[r] = 1;
      if (lowDrivers && label) {
        const arr = lowDrivers.get(r) ?? [];
        arr.push(label);
        lowDrivers.set(r, arr);
      }
    }
    if (railBit) railMask[r] |= railBit;
  };

  if (powered) {
    for (const idx of PWR5_INDICES) addDriver(idx, 1, '+5V', 1);
    for (const idx of GND_INDICES) addDriver(idx, 0, 'GND', 2);
    if (panelInputs.p12Enabled) addDriver(PWR12P_IDX, 1, '+12V', 4);
    if (panelInputs.n12Enabled) addDriver(PWR12N_IDX, 0, '-12V', 8);

    for (let k = 0; k < 12; k++) {
      addDriver(SW_INDICES[k], panelInputs.switches[k] ?? 0, collectConflictDetails ? `开关K${k}` : undefined);
    }

    for (let p = 0; p < 2; p++) {
      const pressed = panelInputs.pulses[p];
      addDriver(PULSE_POS_INDICES[p], pressed ? 1 : 0, collectConflictDetails ? `单脉冲${p + 1}(+)` : undefined);
      addDriver(PULSE_NEG_INDICES[p], pressed ? 0 : 1, collectConflictDetails ? `单脉冲${p + 1}(-)` : undefined);
    }

    for (let idx = 0; idx < 3; idx++) {
      const digit = panelInputs.bcdThumbs[idx] ?? 0;
      for (let bit = 0; bit < 4; bit++) {
        addDriver(BCD_INDICES[idx][bit], ((digit >> bit) & 1) as Bit);
      }
    }

    for (const c of CLK_INDICES) {
      addDriver(c.idx, clockLevels[c.id] ?? 0, collectConflictDetails ? `时钟${c.label}` : undefined);
    }

    for (const [sockId, chipId] of Object.entries(socketChips)) {
      if (!chipId || !poweredSockets[sockId]) continue;
      const sock = SOCKET_MAP[sockId];
      const spec = CHIP_SPECS[chipId];
      const outs = chipOutputs[sockId];
      if (!sock || !spec || !outs) continue;
      for (const [pinStr, level] of Object.entries(outs)) {
        if (level !== 0 && level !== 1) continue;
        const chipPin = Number(pinStr);
        const sockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, chipPin);
        const jIdx = JACK_INDEX.get(`${sockId}_p${sockPin}`);
        if (jIdx === undefined) continue;
        const pinLabel = collectConflictDetails
          ? `${sockId}(${chipId}).${spec.pins.find((p) => p.pin === chipPin)?.name ?? chipPin}`
          : undefined;
        addDriver(jIdx, level, pinLabel);
      }
    }
  }

  let powerShortReason: string | null = null;
  for (const r of topo.multiJackRoots) {
    const m = railMask[r];
    if (!m) continue;
    if ((m & 1) && (m & 2)) {
      powerShortReason = '+5V 与 GND 直接短路！请立即断电并检查连线。';
      break;
    }
    if ((m & 4) && (m & (1 | 2 | 8))) {
      powerShortReason = '+12V 电源发生短路！请检查电源连线。';
      break;
    }
    if ((m & 8) && (m & (1 | 2))) {
      powerShortReason = '-12V 电源发生短路！请检查电源连线。';
      break;
    }
  }

  const rootLevels = new Uint8Array(JACK_COUNT);
  rootLevels.fill(2); // 'Z'
  const conflictRoots = new Uint8Array(JACK_COUNT);
  const conflictNetDrivers: Array<{ jackIds: string[]; drivers: string[] }> = [];

  for (let r = 0; r < JACK_COUNT; r++) {
    if (rootOf[r] !== r) continue;
    const h = hasHigh[r];
    const l = hasLow[r];
    if (h && l) {
      rootLevels[r] = 0;
      conflictRoots[r] = 1;
      if (collectConflictDetails) {
        const jIndices = topo.jacksByRoot.get(r) ?? [r];
        conflictNetDrivers.push({
          jackIds: jIndices.map((idx) => ALL_JACK_IDS[idx]),
          drivers: [
            ...(highDrivers?.get(r) ?? []).map((d) => `${d}=1`),
            ...(lowDrivers?.get(r) ?? []).map((d) => `${d}=0`),
          ],
        });
      }
    } else if (h) {
      rootLevels[r] = 1;
    } else if (l) {
      rootLevels[r] = 0;
    }
  }

  if (powered) {
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (const [t, b] of DISCRETE_RESISTOR_PAIRS) {
        const rt = rootOf[t];
        const rb = rootOf[b];
        if (rootLevels[rt] !== 2 && rootLevels[rb] === 2) {
          rootLevels[rb] = rootLevels[rt];
          changed = true;
        } else if (rootLevels[rb] !== 2 && rootLevels[rt] === 2) {
          rootLevels[rt] = rootLevels[rb];
          changed = true;
        }
      }
      for (const [t, w, b] of POT_TRIPLES) {
        const rt = rootOf[t];
        const rw = rootOf[w];
        const rb = rootOf[b];
        if (rootLevels[rt] !== 2 && rootLevels[rw] === 2) {
          rootLevels[rw] = rootLevels[rt];
          changed = true;
        } else if (rootLevels[rb] !== 2 && rootLevels[rw] === 2) {
          rootLevels[rw] = rootLevels[rb];
          changed = true;
        }
        if (rootLevels[rw] !== 2 && rootLevels[rt] === 2) {
          rootLevels[rt] = rootLevels[rw];
          changed = true;
        }
        if (rootLevels[rw] !== 2 && rootLevels[rb] === 2) {
          rootLevels[rb] = rootLevels[rw];
          changed = true;
        }
      }
      for (const [a, k] of DISCRETE_DIODE_PAIRS) {
        const ra = rootOf[a];
        const rk = rootOf[k];
        if (rootLevels[ra] === 1 && rootLevels[rk] === 2) {
          rootLevels[rk] = 1;
          changed = true;
        } else if (rootLevels[rk] === 0 && rootLevels[ra] === 2) {
          rootLevels[ra] = 0;
          changed = true;
        }
      }
      const rb = rootOf[Q9013_B];
      const rc = rootOf[Q9013_C];
      const re = rootOf[Q9013_E];
      if (rootLevels[rb] === 1 && rootLevels[re] === 0 && rootLevels[rc] === 2) {
        rootLevels[rc] = 0;
        changed = true;
      }
      if (!changed) break;
    }
  }

  return { rootLevels, conflictRoots, powerShortReason, conflictNetDrivers };
}

function toLogicLevel(n: NumLevel | number): LogicLevel {
  return n === 0 ? 0 : n === 1 ? 1 : 'Z';
}

function buildJackLevelRecords(topo: FastNetTopology, rootLevels: Uint8Array): Record<string, LogicLevel> {
  const out: Record<string, LogicLevel> = {};
  for (let i = 0; i < JACK_COUNT; i++) {
    out[ALL_JACK_IDS[i]] = toLogicLevel(rootLevels[topo.rootOf[i]]);
  }
  return out;
}

export function stepSimulation(input: StepInput): StepOutput {
  const { wires, socketChips, panelInputs, clockLevels, tick, timeNs } = input;
  const powered = panelInputs.powerOn && !panelInputs.selfTest;
  const topo = buildTopology(wires, panelInputs);

  const emptyOutputs: Record<string, Record<number, LogicLevel>> = {};
  const initialPowerCheck = resolveNetsFast(
    topo,
    panelInputs,
    clockLevels,
    emptyOutputs,
    socketChips,
    {},
    false
  );

  const poweredSockets: Record<string, boolean> = {};
  const reversePowerWarnings: DiagnosticItem[] = [];

  for (const [sockId, chipId] of Object.entries(socketChips)) {
    if (!chipId || !powered) {
      poweredSockets[sockId] = false;
      continue;
    }
    const sock = SOCKET_MAP[sockId];
    const spec = CHIP_SPECS[chipId];
    if (!sock || !spec) {
      poweredSockets[sockId] = false;
      continue;
    }
    const vccSockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.vccPin);
    const gndSockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.gndPin);
    const vccIdx = JACK_INDEX.get(`${sockId}_p${vccSockPin}`)!;
    const gndIdx = JACK_INDEX.get(`${sockId}_p${gndSockPin}`)!;
    const vccLevel = initialPowerCheck.rootLevels[topo.rootOf[vccIdx]];
    const gndLevel = initialPowerCheck.rootLevels[topo.rootOf[gndIdx]];

    if (vccLevel === 0 && gndLevel === 1) {
      poweredSockets[sockId] = false;
      reversePowerWarnings.push({
        id: `rev_pwr_${sockId}`,
        severity: 'error',
        title: `${sockId} (${chipId}) 电源正负极接反！`,
        detail: `${chipId} 第 ${spec.vccPin} 脚应接 +5V，第 ${spec.gndPin} 脚应接 GND，当前接反！`,
        socketId: sockId,
      });
    } else {
      poweredSockets[sockId] = vccLevel === 1 && gndLevel === 0;
    }
  }

  const nextChipStates = cloneChipStates(input.chipStates);
  const activeSocketSpecs: Array<{
    sockId: string;
    chipId: ChipId;
    pinJacks: Array<{ chipPin: number; jackIdx: number }>;
  }> = [];

  for (const [sockId, chipId] of Object.entries(socketChips)) {
    if (!chipId) continue;
    if (!nextChipStates[sockId]) {
      nextChipStates[sockId] = createInitialChipState(chipId);
    }
    if (!poweredSockets[sockId]) continue;
    const sock = SOCKET_MAP[sockId];
    const spec = CHIP_SPECS[chipId];
    const pinJacks = spec.pins.map((pinDef) => {
      const sockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, pinDef.pin);
      return { chipPin: pinDef.pin, jackIdx: JACK_INDEX.get(`${sockId}_p${sockPin}`)! };
    });
    activeSocketSpecs.push({ sockId, chipId, pinJacks });
  }

  const chipOutputs: Record<string, Record<number, LogicLevel>> = {};
  let needsInitialSettle = false;
  for (const { sockId } of activeSocketSpecs) {
    const prevOut = nextChipStates[sockId]?.outputs;
    if (prevOut && Object.keys(prevOut).length > 0) {
      chipOutputs[sockId] = { ...prevOut };
    } else {
      needsInitialSettle = true;
    }
  }

  const glitchPoints: Array<{ offsetNs: number; jackLevels: Record<string, LogicLevel> }> = [];
  let latestResolved = initialPowerCheck;
  let capturedGlitchThisStep = false;

  const evalAllChips = (allowClockEdge: boolean, resolved: ReturnType<typeof resolveNetsFast>) => {
    let anyChanged = false;
    let sawAsyncGlitch = false;

    for (const { sockId, chipId, pinJacks } of activeSocketSpecs) {
      const pinInputs: Record<number, Bit> = {};
      let externalBiLow = false;

      for (const { chipPin, jackIdx } of pinJacks) {
        const raw = resolved.rootLevels[topo.rootOf[jackIdx]];
        pinInputs[chipPin] = raw === 0 ? 0 : 1;
        if ((chipId === '74LS48' || chipId === '74LS47') && chipPin === 4) {
          if (raw === 0 && chipOutputs[sockId]?.[4] !== 0) externalBiLow = true;
        }
      }

      const prevState = nextChipStates[sockId];
      const res = evaluateChipStep(chipId, pinInputs, prevState, allowClockEdge, externalBiLow);
      res.nextState.outputs = res.outputs;
      nextChipStates[sockId] = res.nextState;
      if (res.asyncResetGlitch) sawAsyncGlitch = true;

      const oldOut = chipOutputs[sockId] ?? {};
      for (const k in res.outputs) {
        if (oldOut[k] !== res.outputs[k]) {
          anyChanged = true;
          break;
        }
      }
      if (!anyChanged) {
        for (const k in oldOut) {
          if (oldOut[k] !== res.outputs[k]) {
            anyChanged = true;
            break;
          }
        }
      }
      chipOutputs[sockId] = res.outputs;
    }

    return { anyChanged, sawAsyncGlitch };
  };

  if (needsInitialSettle) {
    for (let s = 0; s < 8; s++) {
      latestResolved = resolveNetsFast(
        topo,
        panelInputs,
        clockLevels,
        chipOutputs,
        socketChips,
        poweredSockets,
        false
      );
      const { anyChanged } = evalAllChips(false, latestResolved);
      if (!anyChanged) break;
    }
  }

  // Reset unpowered chip states
  for (const [sockId, chipId] of Object.entries(socketChips)) {
    if (chipId && !poweredSockets[sockId]) {
      nextChipStates[sockId] = createInitialChipState(chipId);
    }
  }

  const MAX_DELTA = 24;
  for (let iter = 0; iter < MAX_DELTA; iter++) {
    latestResolved = resolveNetsFast(
      topo,
      panelInputs,
      clockLevels,
      chipOutputs,
      socketChips,
      poweredSockets,
      false
    );
    const { anyChanged, sawAsyncGlitch } = evalAllChips(true, latestResolved);

    if (sawAsyncGlitch && !capturedGlitchThisStep) {
      capturedGlitchThisStep = true;
      glitchPoints.push({
        offsetNs: 12,
        jackLevels: buildJackLevelRecords(topo, latestResolved.rootLevels),
      });
    }

    if (!anyChanged) break;
  }

  latestResolved = resolveNetsFast(
    topo,
    panelInputs,
    clockLevels,
    chipOutputs,
    socketChips,
    poweredSockets,
    true
  );

  const jackLevels: Record<string, LogicLevel> = {};
  const jackFloating: Record<string, boolean> = {};
  const jackConflict: Record<string, boolean> = {};
  for (let i = 0; i < JACK_COUNT; i++) {
    const r = topo.rootOf[i];
    const lvl = toLogicLevel(latestResolved.rootLevels[r]);
    const id = ALL_JACK_IDS[i];
    jackLevels[id] = lvl;
    jackFloating[id] = lvl === 'Z';
    jackConflict[id] = latestResolved.conflictRoots[r] === 1;
  }

  // LEDs L0..L11
  const ledStates: Bit[] = [];
  for (let i = 0; i < 12; i++) {
    ledStates.push(powered && jackLevels[`led_L${i}`] === 1 ? 1 : 0);
  }

  // 7-Segment displays LED1..LED8
  const seg7Digits: SimulationSnapshot['seg7Digits'] = [];
  for (let d = 1; d <= 8; d++) {
    if (!powered) {
      seg7Digits.push({ segments: [...BLANK_SEGMENTS], valueLabel: '' });
      continue;
    }
    if (d === 7 || d === 8) {
      const suffix = d === 7 ? '1' : '2';
      const segOrder = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
      const lit = segOrder.map((s) => jackLevels[`seg_raw_${s}${suffix}`] === 0) as [
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
      ];
      seg7Digits.push({ segments: lit, valueLabel: decodeSegmentsToChar(lit) });
    } else {
      const bitVal = (name: 'A' | 'B' | 'C' | 'D'): Bit =>
        jackLevels[`seg_d${d}_${name}`] === 0 ? 0 : 1;
      const bcd = bitVal('A') + (bitVal('B') << 1) + (bitVal('C') << 2) + (bitVal('D') << 3);
      const pattern = BUILTIN_BCD_SEGMENTS[bcd];
      const segs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
        pattern[0],
        pattern[1],
        pattern[2],
        pattern[3],
        pattern[4],
        pattern[5],
        pattern[6],
        false,
      ];
      const label =
        bcd <= 9 ? String(bcd) : bcd < 15 ? ['A', 'b', 'C', 'd', 'E'][bcd - 10] : '';
      seg7Digits.push({ segments: segs, valueLabel: label });
    }
  }

  const probeState: LogicLevel = powered ? jackLevels['probe_in'] ?? 'Z' : 'Z';
  const buzzerOn =
    powered && jackLevels['buzzer_pos'] === 1 && jackLevels['buzzer_neg'] === 0;

  let speakerFreq = 0;
  if (powered) {
    const spRoot = topo.rootOf[JACK_INDEX.get('speaker_in')!];
    for (const c of CLK_INDICES) {
      if (topo.rootOf[c.idx] === spRoot) {
        speakerFreq = c.hz;
        break;
      }
    }
    if (speakerFreq === 0 && jackLevels['speaker_in'] === 1) {
      speakerFreq = 880;
    }
  }

  const diagnostics: DiagnosticItem[] = [];
  if (panelInputs.selfTest) {
    diagnostics.push({
      id: 'self_test_warning',
      severity: 'warning',
      title: '自检开关处于“自检”位置',
      detail: '面板提示：自检时不可以做实验！请将右上角拨动开关切回“正常”。',
    });
  }
  if (latestResolved.powerShortReason) {
    diagnostics.push({
      id: 'pwr_short',
      severity: 'error',
      title: '电源短路报警',
      detail: latestResolved.powerShortReason,
    });
  }
  diagnostics.push(...reversePowerWarnings);

  for (const c of latestResolved.conflictNetDrivers) {
    diagnostics.push({
      id: `conflict_${c.jackIds[0]}`,
      severity: 'error',
      title: '输出电平冲突（总线争用）',
      detail: `同一节点同时存在高/低电平驱动：${c.drivers.join(' vs ')}`,
      jackIds: c.jackIds,
    });
  }

  const wiredJacks = new Set<string>();
  for (const w of wires) {
    wiredJacks.add(w.from);
    wiredJacks.add(w.to);
  }

  for (const [sockId, chipId] of Object.entries(socketChips)) {
    if (!chipId) continue;
    const sock = SOCKET_MAP[sockId];
    const spec = CHIP_SPECS[chipId];
    if (!sock || !spec) continue;

    let hasSignalWires = false;
    for (const jid of wiredJacks) {
      const j = JACK_MAP[jid];
      if (!j || j.socketId !== sockId || j.pinNumber == null) continue;
      const chipPin = mapSocketPinToChipPin(spec.packageSize, sock.pkg, j.pinNumber);
      if (chipPin !== null && chipPin !== spec.vccPin && chipPin !== spec.gndPin) {
        hasSignalWires = true;
        break;
      }
    }

    if (hasSignalWires && powered && !poweredSockets[sockId]) {
      const vccSockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.vccPin);
      const gndSockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.gndPin);
      diagnostics.push({
        id: `unpowered_${sockId}`,
        severity: 'warning',
        title: `${sockId} (${chipId}) 未接通电源或地`,
        detail: `你连接了该芯片的信号线，但第${vccSockPin}脚(VCC→+5V)或第${gndSockPin}脚(GND→地)尚未接好。`,
        socketId: sockId,
      });
    }

    if (hasSignalWires && poweredSockets[sockId]) {
      const floatingNames: string[] = [];
      for (const pinDef of spec.pins) {
        if (pinDef.dir !== 'in') continue;
        const sockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, pinDef.pin);
        if (jackFloating[`${sockId}_p${sockPin}`]) {
          floatingNames.push(`${pinDef.pin}:${pinDef.name}`);
        }
      }
      if (floatingNames.length > 0 && floatingNames.length <= 6) {
        diagnostics.push({
          id: `float_${sockId}`,
          severity: 'info',
          title: `${sockId} (${chipId}) 有输入端悬空`,
          detail: `悬空引脚（TTL 近似高电平 1）：${floatingNames.join('、')}。实验指导书要求多余输入端应接 +5V/GND 或并联，不可悬空。`,
          socketId: sockId,
        });
      }
    }
  }

  const alarmTriggered = Boolean(
    latestResolved.powerShortReason || reversePowerWarnings.length > 0
  );

  return {
    snapshot: {
      tick,
      timeNs,
      alarmTriggered,
      alarmReason: latestResolved.powerShortReason ?? reversePowerWarnings[0]?.title,
      jackLevels,
      jackFloating,
      jackConflict,
      ledStates,
      seg7Digits,
      probeState,
      buzzerOn,
      speakerFreq,
      diagnostics,
      poweredSockets,
      chipStates: nextChipStates,
    },
    nextChipStates,
    glitchPoints,
  };
}

function decodeSegmentsToChar(
  lit: [boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean]
): string {
  const key = lit.slice(0, 7).map((b) => (b ? '1' : '0')).join('');
  for (let i = 0; i < 10; i++) {
    const p = TABLE_48_SEGMENTS[i].join('');
    const p2 = BUILTIN_BCD_SEGMENTS[i].map((b) => (b ? '1' : '0')).join('');
    if (key === p || key === p2) return String(i);
  }
  if (key === '0000000') return '';
  return '?';
}

export function captureWaveformBurst(params: {
  wires: Wire[];
  socketChips: Record<string, ChipId | null>;
  panelInputs: PanelInputs;
  baseChipStates: Record<string, ChipInternalState>;
  baseClockLevels: Record<string, Bit>;
  ch1Jack: string | null;
  ch2Jack: string | null;
  windowNs: number;
  maxPoints?: number;
}): WaveformPoint[] {
  const {
    wires,
    socketChips,
    panelInputs,
    baseChipStates,
    baseClockLevels,
    ch1Jack,
    ch2Jack,
    windowNs,
    maxPoints = 600,
  } = params;

  if (!panelInputs.powerOn || panelInputs.selfTest) {
    return [
      { timeNs: 0, ch1: 'Z', ch2: 'Z', la: Array(8).fill('Z') },
      { timeNs: windowNs, ch1: 'Z', ch2: 'Z', la: Array(8).fill('Z') },
    ];
  }

  const topo = buildTopology(wires, panelInputs);
  const activeClocks = FIXED_FREQ_DEFS.filter((f) => {
    const idx = JACK_INDEX.get(f.id)!;
    const r = topo.rootOf[idx];
    return (topo.jacksByRoot.get(r)?.length ?? 1) > 1;
  });

  const events: Array<{ timeNs: number; clockId: string }> = [];
  for (const clk of activeClocks) {
    const halfPeriodNs = 1e9 / (clk.hz * 2);
    if (halfPeriodNs <= 0) continue;
    const count = Math.floor(windowNs / halfPeriodNs);
    if (count > 2400) continue;
    for (let k = 1; k <= count; k++) {
      events.push({ timeNs: Math.round(k * halfPeriodNs), clockId: clk.id });
    }
  }
  events.sort((a, b) => a.timeNs - b.timeNs);

  let simStates = cloneChipStates(baseChipStates);
  const simClocks = { ...baseClockLevels };
  const points: WaveformPoint[] = [];

  const readPoint = (t: number, levels: Record<string, LogicLevel>): WaveformPoint => ({
    timeNs: t,
    ch1: ch1Jack ? levels[ch1Jack] ?? 'Z' : 'Z',
    ch2: ch2Jack ? levels[ch2Jack] ?? 'Z' : 'Z',
    la: Array.from({ length: 8 }, (_, idx) => levels[`la_ch${idx + 1}`] ?? 'Z'),
  });

  const initStep = stepSimulation({
    wires,
    socketChips,
    panelInputs,
    chipStates: simStates,
    clockLevels: simClocks,
    tick: 0,
    timeNs: 0,
  });
  simStates = initStep.nextChipStates;
  points.push(readPoint(0, initStep.snapshot.jackLevels));

  let i = 0;
  while (i < events.length && points.length < maxPoints) {
    const t = events[i].timeNs;
    while (i < events.length && events[i].timeNs === t) {
      const cid = events[i].clockId;
      simClocks[cid] = simClocks[cid] === 1 ? 0 : 1;
      i++;
    }
    const res = stepSimulation({
      wires,
      socketChips,
      panelInputs,
      chipStates: simStates,
      clockLevels: simClocks,
      tick: i,
      timeNs: t,
    });
    simStates = res.nextChipStates;

    for (const g of res.glitchPoints) {
      points.push(readPoint(t + g.offsetNs, g.jackLevels));
    }
    points.push(readPoint(t + 25, res.snapshot.jackLevels));
  }

  const last = points[points.length - 1];
  if (!last || last.timeNs < windowNs) {
    points.push({
      timeNs: windowNs,
      ch1: last ? last.ch1 : 'Z',
      ch2: last ? last.ch2 : 'Z',
      la: last ? [...last.la] : Array(8).fill('Z'),
    });
  }

  return points;
}
