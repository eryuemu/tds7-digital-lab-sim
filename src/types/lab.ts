export type Bit = 0 | 1;
export type LogicLevel = 0 | 1 | 'Z' | 'X';

export type ChipId =
  | '74LS00'
  | '74LS04'
  | '74LS20'
  | '74LS51'
  | '74LS86'
  | '74LS74'
  | '74LS114'
  | '74LS112'
  | '74LS73'
  | '74LS160'
  | '74LS161'
  | '74LS90'
  | '74LS48'
  | '74LS47';

export type SocketPackage = 'DIP14' | 'DIP16' | 'DIP20' | 'DIP40';

export type PinDirection = 'in' | 'out' | 'io' | 'pwr' | 'gnd' | 'nc';

export interface PinDef {
  pin: number;
  name: string;
  dir: PinDirection;
  desc: string;
  activeLow?: boolean;
  clockEdge?: 'rising' | 'falling';
}

export interface ChipSpec {
  id: ChipId;
  name: string;
  packageSize: 14 | 16;
  category: 'gate' | 'flipflop' | 'counter' | 'decoder';
  summary: string;
  pins: PinDef[];
  vccPin: number;
  gndPin: number;
}

export interface SocketDef {
  id: string;
  label: string;
  row: 'top' | 'bottom';
  col: number;
  pkg: SocketPackage;
  x: number;
  y: number;
  isZif?: boolean;
}

export type JackKind =
  | 'pwr5'
  | 'gnd'
  | 'pwr12p'
  | 'pwr12n'
  | 'switch'
  | 'pulse_pos'
  | 'pulse_neg'
  | 'bcd'
  | 'clock'
  | 'led'
  | 'seg7_raw'
  | 'seg7_bcd'
  | 'la_ch'
  | 'probe'
  | 'buzzer_pos'
  | 'buzzer_neg'
  | 'speaker'
  | 'spdt'
  | 'pot'
  | 'discrete'
  | 'ic_pin';

export interface JackDef {
  id: string;
  label: string;
  shortLabel: string;
  module: string;
  kind: JackKind;
  x: number;
  y: number;
  socketId?: string;
  pinNumber?: number;
  meta?: Record<string, string | number>;
}

export interface Wire {
  id: string;
  from: string;
  to: string;
  color: string;
}

export interface ChipInternalState {
  // Flip-flops / counters storage
  q: Bit[];
  prevClk: Array<Bit | undefined>;
  outputs?: Record<number, LogicLevel>;
  // Optional transient glitch capture (e.g. async reset detected on edge)
  glitchMask?: number;
}

export interface PanelInputs {
  powerOn: boolean;
  selfTest: boolean;
  p12Enabled: boolean;
  n12Enabled: boolean;
  switches: Bit[]; // K0..K11 (index 0 = K0, index 11 = K11)
  pulses: [boolean, boolean]; // [P1 pressed, P2 pressed]
  bcdThumbs: [number, number, number]; // [X, Y, Z] 0..9
  spdtStates: [boolean, boolean, boolean, boolean]; // false=down(B), true=up(A)
  pots: [number, number, number]; // 0..1 ratio for 1K, 4.7K, 100K
}

export interface DiagnosticItem {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  jackIds?: string[];
  socketId?: string;
}

export interface NetInfo {
  id: number;
  jackIds: string[];
  level: LogicLevel;
  drivenBy: string[];
  isFloating: boolean;
  hasConflict: boolean;
  hasPowerShort: boolean;
}

export interface SimulationSnapshot {
  tick: number;
  timeNs: number;
  alarmTriggered: boolean;
  alarmReason?: string;
  jackLevels: Record<string, LogicLevel>;
  jackFloating: Record<string, boolean>;
  jackConflict: Record<string, boolean>;
  ledStates: Bit[]; // L0..L11
  seg7Digits: {
    // Each digit 1..8 has 8 booleans [a,b,c,d,e,f,g,dp] (true = lit)
    segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean];
    valueLabel: string;
  }[]; // index 0 = LED1 .. index 7 = LED8
  probeState: LogicLevel;
  buzzerOn: boolean;
  speakerFreq: number;
  diagnostics: DiagnosticItem[];
  poweredSockets: Record<string, boolean>;
  chipStates: Record<string, ChipInternalState>;
}

export interface WaveformPoint {
  timeNs: number;
  ch1: LogicLevel;
  ch2: LogicLevel;
  la: LogicLevel[]; // 8 channels CH1..CH8
}

export interface ExperimentTask {
  id: string;
  expNum: string;
  title: string;
  subtitle: string;
  examFocus?: boolean;
  chipsNeeded: ChipId[];
  description: string;
  steps: string[];
  truthHint?: string;
  recommendedSockets: Record<string, ChipId | null>;
  presetWires: Array<{ from: string; to: string; color?: string }>;
  presetInputs?: Partial<PanelInputs>;
  scopeSuggestion?: { ch1?: string; ch2?: string; timebaseNsPerDiv?: number };
  verify?: (runVerify: VerifyContext) => VerifyResult;
}

export interface VerifyContext {
  setSwitch: (index: number, val: Bit) => void;
  pressPulse: (pulseIdx: 0 | 1) => void;
  tickClockSteps: (steps: number, freqHz?: number) => void;
  readJack: (jackId: string) => LogicLevel;
  readDigit: (digitNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8) => string;
  snapshot: () => SimulationSnapshot;
}

export interface VerifyResult {
  passed: boolean;
  summary: string;
  details: string[];
}
