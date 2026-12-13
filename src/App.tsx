import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_H, BOARD_W, FIXED_FREQ_DEFS, JACK_MAP } from './board/tds7Layout';
import { ChipPickerModal } from './components/ChipPickerModal';
import { OscilloscopePanel, TIMEBASE_OPTIONS } from './components/OscilloscopePanel';
import { Tds7Board, type InteractionTool } from './components/Tds7Board';
import { TrainingSidebar } from './components/TrainingSidebar';
import { BASE_SOCKETS, EXPERIMENT_TASKS } from './presets/experiments';
import {
  captureWaveformBurst,
  cloneChipStates,
  createDefaultClockLevels,
  createInitialChipStates,
  stepSimulation,
} from './sim/engine';
import { runTaskVerification } from './sim/verifyRunner';
import type {
  Bit,
  ChipId,
  ChipInternalState,
  ExperimentTask,
  LogicLevel,
  PanelInputs,
  VerifyResult,
  WaveformPoint,
  Wire,
} from './types/lab';
import { labAudio } from './utils/audio';

const WIRE_COLORS = [
  { id: 'auto', label: '自动配线', hex: '#3b82f6' },
  { id: 'red', label: '红 (+5V)', hex: '#ef4444' },
  { id: 'black', label: '黑 (GND)', hex: '#1f2937' },
  { id: 'blue', label: '蓝', hex: '#3b82f6' },
  { id: 'green', label: '绿', hex: '#10b981' },
  { id: 'amber', label: '黄/橙', hex: '#f59e0b' },
  { id: 'purple', label: '紫', hex: '#a855f7' },
  { id: 'cyan', label: '青', hex: '#06b6d4' },
  { id: 'pink', label: '粉', hex: '#ec4899' },
];

const SIGNAL_CYCLE = ['#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899'];
const STORAGE_KEY = 'tds7_lab_workspace_v1';

const DEFAULT_PANEL_INPUTS: PanelInputs = {
  powerOn: true,
  selfTest: false,
  p12Enabled: true,
  n12Enabled: true,
  switches: Array(12).fill(0) as Bit[],
  pulses: [false, false],
  bcdThumbs: [0, 0, 0],
  spdtStates: [false, false, false, false],
  pots: [0.5, 0.5, 0.5],
};

function loadSavedState(): {
  wires: Wire[];
  socketChips: Record<string, ChipId | null>;
} | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.wires) && parsed?.socketChips) {
      return { wires: parsed.wires, socketChips: parsed.socketChips };
    }
  } catch {
    // ignore storage read error
  }
  return null;
}

export function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [wires, setWires] = useState<Wire[]>(() => saved?.wires ?? []);
  const [wireHistory, setWireHistory] = useState<Wire[][]>([]);
  const [socketChips, setSocketChips] = useState<Record<string, ChipId | null>>(
    () => saved?.socketChips ?? { ...BASE_SOCKETS }
  );
  const [panelInputs, setPanelInputs] = useState<PanelInputs>(DEFAULT_PANEL_INPUTS);

  // Simulation engine refs & snapshot
  const chipStatesRef = useRef<Record<string, ChipInternalState>>(
    createInitialChipStates(saved?.socketChips ?? BASE_SOCKETS)
  );
  const clockLevelsRef = useRef<Record<string, Bit>>(createDefaultClockLevels());
  const simTickRef = useRef(0);
  const simTimeNsRef = useRef(0);

  const [snapshot, setSnapshot] = useState(() => {
    const init = stepSimulation({
      wires: saved?.wires ?? [],
      socketChips: saved?.socketChips ?? BASE_SOCKETS,
      panelInputs: DEFAULT_PANEL_INPUTS,
      chipStates: chipStatesRef.current,
      clockLevels: clockLevelsRef.current,
      tick: 0,
      timeNs: 0,
    });
    chipStatesRef.current = init.nextChipStates;
    return init.snapshot;
  });

  // UI & Interaction states
  const [tool, setTool] = useState<InteractionTool>('wire');
  const [colorChoice, setColorChoice] = useState<string>('auto');
  const colorSeqRef = useRef(0);
  const [draftStartJackId, setDraftStartJackId] = useState<string | null>(null);
  const pointerDownJackRef = useRef<string | null>(null);
  const pointerDownTimeRef = useRef<number>(0);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);
  const [hoveredJackId, setHoveredJackId] = useState<string | null>(null);
  const [showSignalTint, setShowSignalTint] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  // Modals & Drawers
  const [editingSocketId, setEditingSocketId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTaskId, setActiveTaskId] = useState<string>('exp4_90_mod60');
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  // Oscilloscope state
  const [scopeOpen, setScopeOpen] = useState(false);
  const [scopeCh1Jack, setScopeCh1Jack] = useState<string | null>('clk_1K');
  const [scopeCh2Jack, setScopeCh2Jack] = useState<string | null>(null);
  const [scopeTimebase, setScopeTimebase] = useState<number>(500_000);
  const [scopeRunning, setScopeRunning] = useState(true);
  const [scopeTrigSrc, setScopeTrigSrc] = useState<'ch1' | 'ch2'>('ch1');
  const [scopeTrigEdge, setScopeTrigEdge] = useState<'rising' | 'falling'>('rising');
  const [scopeCaptureMode, setScopeCaptureMode] = useState<'auto_burst' | 'live_roll'>('auto_burst');
  const liveSamplesRef = useRef<WaveformPoint[]>([]);
  const [liveSamplesVer, setLiveSamplesVer] = useState(0);

  // Pan & Zoom state
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ wires, socketChips }));
    } catch {
      // ignore storage quota
    }
  }, [wires, socketChips]);

  // Core step runner
  const runSimStep = useCallback(
    (
      nextWires: Wire[] = wires,
      nextSockets: Record<string, ChipId | null> = socketChips,
      nextInputs: PanelInputs = panelInputs,
      dtNs = 0
    ) => {
      simTickRef.current += 1;
      simTimeNsRef.current += dtNs;
      const res = stepSimulation({
        wires: nextWires,
        socketChips: nextSockets,
        panelInputs: nextInputs,
        chipStates: chipStatesRef.current,
        clockLevels: clockLevelsRef.current,
        tick: simTickRef.current,
        timeNs: simTimeNsRef.current,
      });
      chipStatesRef.current = res.nextChipStates;
      setSnapshot(res.snapshot);

      // Push live waveform points for live_roll oscilloscope mode
      if (scopeRunning) {
        const readPt = (t: number, lvls: Record<string, LogicLevel>): WaveformPoint => ({
          timeNs: t,
          ch1: scopeCh1Jack ? lvls[scopeCh1Jack] ?? 'Z' : 'Z',
          ch2: scopeCh2Jack ? lvls[scopeCh2Jack] ?? 'Z' : 'Z',
          la: Array.from({ length: 8 }, (_, idx) => lvls[`la_ch${idx + 1}`] ?? 'Z'),
        });
        for (const g of res.glitchPoints) {
          liveSamplesRef.current.push(readPt(simTimeNsRef.current + g.offsetNs, g.jackLevels));
        }
        liveSamplesRef.current.push(readPt(simTimeNsRef.current + 25, res.snapshot.jackLevels));
        if (liveSamplesRef.current.length > 450) {
          liveSamplesRef.current = liveSamplesRef.current.slice(-450);
        }
        setLiveSamplesVer((v) => v + 1);
      }

      labAudio.updateContinuous({
        buzzerOn: res.snapshot.buzzerOn,
        alarmOn: res.snapshot.alarmTriggered,
        speakerFreq: res.snapshot.speakerFreq,
      });
    },
    [wires, socketChips, panelInputs, scopeRunning, scopeCh1Jack, scopeCh2Jack]
  );

  // Re-evaluate immediately whenever wires, chips, or panelInputs change
  useEffect(() => {
    runSimStep(wires, socketChips, panelInputs, 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wires, socketChips, panelInputs]);

  // Real-time clock ticks (1Hz, 10Hz, 100Hz visual toggling)
  useEffect(() => {
    if (!panelInputs.powerOn || panelInputs.selfTest) return;

    const wiredSet = new Set<string>();
    for (const w of wires) {
      wiredSet.add(w.from);
      wiredSet.add(w.to);
    }

    const need1Hz = wiredSet.has('clk_1HZ');
    const need10Hz = wiredSet.has('clk_10HZ');
    const need100Hz = wiredSet.has('clk_100HZ');
    const needFastVisual = ['clk_1K', 'clk_50K', 'clk_100K', 'clk_250K', 'clk_500K', 'clk_1M'].some((id) =>
      wiredSet.has(id)
    );

    const timers: number[] = [];

    if (need1Hz) {
      timers.push(
        window.setInterval(() => {
          clockLevelsRef.current['clk_1HZ'] = clockLevelsRef.current['clk_1HZ'] === 1 ? 0 : 1;
          runSimStep(wires, socketChips, panelInputs, 500_000_000);
        }, 500)
      );
    }

    if (need10Hz) {
      timers.push(
        window.setInterval(() => {
          clockLevelsRef.current['clk_10HZ'] = clockLevelsRef.current['clk_10HZ'] === 1 ? 0 : 1;
          runSimStep(wires, socketChips, panelInputs, 50_000_000);
        }, 50)
      );
    }

    if (need100Hz || needFastVisual) {
      // Visual pulse step so LEDs/quiz buzzer react smoothly to 100Hz/1KHz without freezing the browser
      timers.push(
        window.setInterval(() => {
          if (need100Hz) {
            clockLevelsRef.current['clk_100HZ'] = clockLevelsRef.current['clk_100HZ'] === 1 ? 0 : 1;
          }
          for (const id of ['clk_1K', 'clk_50K', 'clk_100K', 'clk_250K', 'clk_500K', 'clk_1M']) {
            if (wiredSet.has(id)) {
              clockLevelsRef.current[id] = clockLevelsRef.current[id] === 1 ? 0 : 1;
            }
          }
          runSimStep(wires, socketChips, panelInputs, 10_000_000);
        }, 40)
      );
    }

    return () => timers.forEach((t) => window.clearInterval(t));
  }, [wires, socketChips, panelInputs, runSimStep]);

  // Keyboard shortcuts (Esc cancels draft wire or tool, Delete removes selected wire, Ctrl+Z undoes)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDraftStartJackId(null);
        setSelectedWireId(null);
        setTool('wire');
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWireId) {
        if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
        removeWire(selectedWireId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoWire();
      } else if (e.key.toLowerCase() === 'w' && !e.ctrlKey && !e.metaKey) {
        setTool('wire');
      } else if (e.key.toLowerCase() === 'd' && !e.ctrlKey && !e.metaKey) {
        setTool('erase');
      } else if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey) {
        setTool('probe');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Wire helpers
  const pickWireColor = (fromId: string, toId: string): string => {
    if (colorChoice !== 'auto') {
      return WIRE_COLORS.find((c) => c.id === colorChoice)?.hex ?? '#3b82f6';
    }
    const a = JACK_MAP[fromId];
    const b = JACK_MAP[toId];
    if (a?.kind === 'pwr5' || b?.kind === 'pwr5' || a?.kind === 'pwr12p' || b?.kind === 'pwr12p') {
      return '#ef4444';
    }
    if (a?.kind === 'gnd' || b?.kind === 'gnd' || a?.kind === 'pwr12n' || b?.kind === 'pwr12n') {
      return '#1f2937';
    }
    const c = SIGNAL_CYCLE[colorSeqRef.current % SIGNAL_CYCLE.length];
    colorSeqRef.current += 1;
    return c;
  };

  const addWire = (from: string, to: string) => {
    if (from === to) return;
    // Prevent exact duplicate wire between same two jacks
    const dup = wires.some(
      (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from)
    );
    if (dup) return;
    setWireHistory((h) => [...h.slice(-29), wires]);
    const color = pickWireColor(from, to);
    setWires((prev) => [...prev, { id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, from, to, color }]);
    labAudio.playClick();
  };

  const removeWire = (wireId: string) => {
    setWireHistory((h) => [...h.slice(-29), wires]);
    setWires((prev) => prev.filter((w) => w.id !== wireId));
    if (selectedWireId === wireId) setSelectedWireId(null);
    labAudio.playClick();
  };

  const undoWire = () => {
    setWireHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setWires(last);
      return h.slice(0, -1);
    });
  };

  // Convert pointer event to SVG board coordinates
  const clientToBoard = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_W,
      y: ((clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const handleJackPointerDown = (jackId: string, e: React.PointerEvent) => {
    e.stopPropagation();
    if (e.button === 2) {
      // Right-click unplugs top wire attached to this jack
      const attached = [...wires].reverse().find((w) => w.from === jackId || w.to === jackId);
      if (attached) removeWire(attached.id);
      setDraftStartJackId(null);
      return;
    }

    if (tool === 'erase') {
      const attached = [...wires].reverse().find((w) => w.from === jackId || w.to === jackId);
      if (attached) removeWire(attached.id);
      return;
    }

    if (tool === 'scope_ch1') {
      setScopeCh1Jack(jackId);
      setScopeOpen(true);
      setTool('wire');
      labAudio.playClick();
      return;
    }

    if (tool === 'scope_ch2') {
      setScopeCh2Jack(jackId);
      setScopeOpen(true);
      setTool('wire');
      labAudio.playClick();
      return;
    }

    if (tool === 'probe') {
      labAudio.playClick();
      return;
    }

    // Wire mode: supports both click-click and drag-drop
    pointerDownJackRef.current = jackId;
    pointerDownTimeRef.current = performance.now();
    if (!draftStartJackId) {
      setDraftStartJackId(jackId);
      const pt = clientToBoard(e.clientX, e.clientY);
      if (pt) setCursorPos(pt);
    } else if (draftStartJackId === jackId) {
      setDraftStartJackId(null);
    } else {
      addWire(draftStartJackId, jackId);
      setDraftStartJackId(null);
    }
  };

  const handleJackPointerUp = (jackId: string, e: React.PointerEvent) => {
    e.stopPropagation();
    if (tool !== 'wire') return;
    // Complete drag-and-drop wire if user dragged from start jack to a different jack
    if (
      draftStartJackId &&
      pointerDownJackRef.current === draftStartJackId &&
      draftStartJackId !== jackId &&
      performance.now() - pointerDownTimeRef.current > 120
    ) {
      addWire(draftStartJackId, jackId);
      setDraftStartJackId(null);
    }
    pointerDownJackRef.current = null;
  };

  // Board mouse move / pan handlers
  const handleViewportPointerDown = (e: React.PointerEvent) => {
    if (e.button === 1 || (e.button === 0 && e.target === viewportRef.current)) {
      isPanningRef.current = true;
      panStartRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    } else if (e.button === 0 && draftStartJackId) {
      setDraftStartJackId(null);
    }
    setSelectedWireId(null);
  };

  const handleViewportPointerMove = (e: React.PointerEvent) => {
    if (isPanningRef.current) {
      setPan({
        x: panStartRef.current.px + (e.clientX - panStartRef.current.mx),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.my),
      });
      return;
    }
    if (draftStartJackId) {
      const pt = clientToBoard(e.clientX, e.clientY);
      if (pt) setCursorPos(pt);
    }
  };

  const handleViewportPointerUp = () => {
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((z) => Math.min(2.6, Math.max(0.55, Number((z * factor).toFixed(3)))));
  };

  // Logic probe override when in 'probe' mode and hovering a jack
  const probeOverrideLevel: LogicLevel | null =
    tool === 'probe' && hoveredJackId ? snapshot.jackLevels[hoveredJackId] ?? 'Z' : null;

  // Wired clock IDs for oscilloscope display
  const wiredClockIds = useMemo(() => {
    const s = new Set<string>();
    for (const w of wires) {
      if (w.from.startsWith('clk_')) s.add(w.from);
      if (w.to.startsWith('clk_')) s.add(w.to);
    }
    return [...s];
  }, [wires]);

  // Compute oscilloscope samples
  const scopeSamples = useMemo(() => {
    if (!scopeOpen) return [];
    if (scopeCaptureMode === 'live_roll') {
      void liveSamplesVer;
      return liveSamplesRef.current;
    }
    return captureWaveformBurst({
      wires,
      socketChips,
      panelInputs,
      baseChipStates: cloneChipStates(chipStatesRef.current),
      baseClockLevels: clockLevelsRef.current,
      ch1Jack: scopeCh1Jack,
      ch2Jack: scopeCh2Jack,
      windowNs: scopeTimebase * 10,
    });
  }, [
    scopeOpen,
    scopeCaptureMode,
    liveSamplesVer,
    wires,
    socketChips,
    panelInputs,
    scopeCh1Jack,
    scopeCh2Jack,
    scopeTimebase,
  ]);

  const handleAutoScale = () => {
    // Pick best timebase based on fastest wired clock <= 1MHz
    const wiredClocks = FIXED_FREQ_DEFS.filter((f) => wiredClockIds.includes(f.id));
    if (wiredClocks.length === 0) {
      setScopeCaptureMode('live_roll');
      setScopeTimebase(100_000_000);
      return;
    }
    const target = wiredClocks[wiredClocks.length - 1]; // slowest wired clock for full context
    if (target.hz <= 10) {
      setScopeCaptureMode('live_roll');
      setScopeTimebase(target.hz === 1 ? 500_000_000 : 20_000_000);
      return;
    }
    setScopeCaptureMode('auto_burst');
    const idealPerDiv = (1e9 / target.hz) * 0.6;
    const closest = TIMEBASE_OPTIONS.reduce((best, opt) =>
      Math.abs(opt.nsPerDiv - idealPerDiv) < Math.abs(best.nsPerDiv - idealPerDiv) ? opt : best
    );
    setScopeTimebase(closest.nsPerDiv);
  };

  // Experiment Task Handlers
  const handlePrepChipsOnly = (task: ExperimentTask) => {
    setWireHistory((h) => [...h.slice(-29), wires]);
    setWires([]);
    setSocketChips({ ...task.recommendedSockets });
    chipStatesRef.current = createInitialChipStates(task.recommendedSockets);
    if (task.presetInputs) {
      setPanelInputs({ ...DEFAULT_PANEL_INPUTS, ...task.presetInputs });
    }
    setVerifyResult(null);
    labAudio.playClick();
  };

  const handleLoadReferenceWires = (task: ExperimentTask) => {
    setWireHistory((h) => [...h.slice(-29), wires]);
    setSocketChips({ ...task.recommendedSockets });
    chipStatesRef.current = createInitialChipStates(task.recommendedSockets);
    const nextWires: Wire[] = task.presetWires.map((w, i) => ({
      id: `preset_${task.id}_${i}`,
      from: w.from,
      to: w.to,
      color: w.color ?? '#3b82f6',
    }));
    setWires(nextWires);
    if (task.presetInputs) {
      setPanelInputs({ ...DEFAULT_PANEL_INPUTS, ...task.presetInputs });
    } else {
      setPanelInputs({ ...DEFAULT_PANEL_INPUTS });
    }
    if (task.scopeSuggestion) {
      if (task.scopeSuggestion.ch1) setScopeCh1Jack(task.scopeSuggestion.ch1);
      if (task.scopeSuggestion.ch2) setScopeCh2Jack(task.scopeSuggestion.ch2);
      if (task.scopeSuggestion.timebaseNsPerDiv) {
        setScopeTimebase(task.scopeSuggestion.timebaseNsPerDiv);
      }
    }
    setVerifyResult(null);
    labAudio.playClick();
  };

  const handleRunVerify = (task: ExperimentTask) => {
    const res = runTaskVerification({
      task,
      wires,
      socketChips,
      basePanelInputs: panelInputs,
    });
    setVerifyResult(res);
  };

  const activeDraftColor =
    colorChoice === 'auto'
      ? SIGNAL_CYCLE[colorSeqRef.current % SIGNAL_CYCLE.length]
      : WIRE_COLORS.find((c) => c.id === colorChoice)?.hex ?? '#3b82f6';

  return (
    <div className="workbench">
      {/* Top Control Toolbar */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-title">
            <span className="brand-chip">TDS-7</span>
            <span>数字电路实验箱 1:1 仿真训练台</span>
          </div>
          <div className={`status-pill ${panelInputs.powerOn && !panelInputs.selfTest ? 'on' : 'off'}`}>
            <span className="dot" />
            {!panelInputs.powerOn
              ? '已断电（安全接线）'
              : panelInputs.selfTest
              ? '自检锁定（请拨回正常）'
              : '供电正常 (+5V)'}
          </div>
          {snapshot.alarmTriggered && (
            <div className="alarm-banner">
              ⚠ 报警电路触发：{snapshot.alarmReason}
            </div>
          )}
        </div>

        <div className="topbar-tools">
          {/* Interaction Tools */}
          <div className="tool-group">
            <button
              className={`tool-btn ${tool === 'wire' ? 'active' : ''}`}
              onClick={() => setTool('wire')}
              title="点击两个插孔或直接拖拽连线 (快捷键 W)"
            >
              🔌 接线
            </button>
            <button
              className={`tool-btn ${tool === 'erase' ? 'active danger' : ''}`}
              onClick={() => {
                setDraftStartJackId(null);
                setTool('erase');
              }}
              title="点击导线或插孔拆线，也可随时右键导线直接拆掉 (快捷键 D)"
            >
              ✂ 拆线
            </button>
            <button
              className={`tool-btn ${tool === 'probe' ? 'active probe' : ''}`}
              onClick={() => {
                setDraftStartJackId(null);
                setTool('probe');
              }}
              title="悬停任意引脚直接用面板逻辑笔读高低电平 (快捷键 P)"
            >
              📍 逻辑笔点测
            </button>
          </div>

          {/* Wire Color Swatches */}
          <div className="color-group" title="选择导线颜色（默认自动识别 +5V红 / GND黑 / 信号线分色）">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.id}
                className={`color-dot ${colorChoice === c.id ? 'active' : ''} ${c.id === 'auto' ? 'auto' : ''}`}
                style={c.id === 'auto' ? undefined : { background: c.hex }}
                onClick={() => {
                  setColorChoice(c.id);
                  setTool('wire');
                }}
                title={c.label}
              >
                {c.id === 'auto' ? '智' : ''}
              </button>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="tool-group">
            <button
              className="tool-btn"
              onClick={undoWire}
              disabled={wireHistory.length === 0}
              title="撤销上一步连线/拆线 (Ctrl+Z)"
            >
              ↶ 撤销
            </button>
            <button
              className={`tool-btn ${showSignalTint ? 'active' : ''}`}
              onClick={() => setShowSignalTint((v) => !v)}
              title="高亮显示导线实时电平（红=1，蓝=0，虚线=悬空）"
            >
              💡 电平透视
            </button>
            <button
              className={`tool-btn ${audioOn ? 'active' : ''}`}
              onClick={() => {
                const next = !audioOn;
                labAudio.enabled = next;
                setAudioOn(next);
                if (next) labAudio.playClick();
                else labAudio.stopAll();
              }}
              title="开启蜂鸣器、报警器与按键音效"
            >
              {audioOn ? '🔊 音效开' : '🔇 静音'}
            </button>
            <button
              className={`tool-btn ${scopeOpen ? 'active scope' : ''}`}
              onClick={() => setScopeOpen((v) => !v)}
              title="打开/收起 UNI-T UTD7102C 双踪示波器 & 逻辑分析仪"
            >
              📈 示波器
            </button>
            <button
              className={`tool-btn ${sidebarOpen ? 'active' : ''}`}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              📖 实验手册
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area: Board Viewport + Sidebar */}
      <div className="main-split">
        <div className="board-column">
          <div
            ref={viewportRef}
            className="board-viewport"
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerUp}
            onWheel={handleWheel}
          >
            <div
              className="board-stage"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <Tds7Board
                svgRef={svgRef}
                wires={wires}
                socketChips={socketChips}
                panelInputs={panelInputs}
                snapshot={snapshot}
                tool={tool}
                draftStartJackId={draftStartJackId}
                cursorPos={cursorPos}
                draftColor={activeDraftColor}
                selectedWireId={selectedWireId}
                hoveredWireId={hoveredWireId}
                hoveredJackId={hoveredJackId}
                probeOverrideLevel={probeOverrideLevel}
                scopeCh1Jack={scopeCh1Jack}
                scopeCh2Jack={scopeCh2Jack}
                showSignalTint={showSignalTint}
                onJackPointerDown={handleJackPointerDown}
                onJackPointerUp={handleJackPointerUp}
                onJackHover={setHoveredJackId}
                onSocketClick={(sid) => setEditingSocketId(sid)}
                onSelectWire={(wid) => setSelectedWireId(wid)}
                onRemoveWire={removeWire}
                onHoverWire={setHoveredWireId}
                onTogglePower={() => {
                  labAudio.playClick();
                  setPanelInputs((p) => ({ ...p, powerOn: !p.powerOn }));
                }}
                onToggleSelfTest={() => {
                  labAudio.playClick();
                  setPanelInputs((p) => ({ ...p, selfTest: !p.selfTest }));
                }}
                onToggleP12={() => {
                  labAudio.playClick();
                  setPanelInputs((p) => ({ ...p, p12Enabled: !p.p12Enabled }));
                }}
                onToggleN12={() => {
                  labAudio.playClick();
                  setPanelInputs((p) => ({ ...p, n12Enabled: !p.n12Enabled }));
                }}
                onToggleSwitch={(kIndex) => {
                  labAudio.playClick();
                  setPanelInputs((p) => {
                    const nextSw = [...p.switches];
                    nextSw[kIndex] = nextSw[kIndex] === 1 ? 0 : 1;
                    return { ...p, switches: nextSw };
                  });
                }}
                onPulseDown={(idx) => {
                  labAudio.playClick();
                  setPanelInputs((p) => {
                    const nextPulses: [boolean, boolean] = [...p.pulses] as [boolean, boolean];
                    nextPulses[idx] = true;
                    return { ...p, pulses: nextPulses };
                  });
                }}
                onPulseUp={(idx) => {
                  setPanelInputs((p) => {
                    const nextPulses: [boolean, boolean] = [...p.pulses] as [boolean, boolean];
                    nextPulses[idx] = false;
                    return { ...p, pulses: nextPulses };
                  });
                }}
                onStepBcdThumb={(thumbIdx, delta) => {
                  labAudio.playClick();
                  setPanelInputs((p) => {
                    const nextBcd: [number, number, number] = [...p.bcdThumbs] as [number, number, number];
                    nextBcd[thumbIdx] = (nextBcd[thumbIdx] + delta + 10) % 10;
                    return { ...p, bcdThumbs: nextBcd };
                  });
                }}
                onToggleSpdt={(idx) => {
                  labAudio.playClick();
                  setPanelInputs((p) => {
                    const nextSpdt: [boolean, boolean, boolean, boolean] = [...p.spdtStates] as [
                      boolean,
                      boolean,
                      boolean,
                      boolean,
                    ];
                    nextSpdt[idx] = !nextSpdt[idx];
                    return { ...p, spdtStates: nextSpdt };
                  });
                }}
                onStepPot={(idx) => {
                  labAudio.playClick();
                  setPanelInputs((p) => {
                    const nextPots: [number, number, number] = [...p.pots] as [number, number, number];
                    nextPots[idx] = Number(((nextPots[idx] + 0.125) % 1.05).toFixed(2));
                    return { ...p, pots: nextPots };
                  });
                }}
              />
            </div>

            {/* Bottom-left Floating Hint & Zoom HUD */}
            <div className="hud-hint">
              {tool === 'scope_ch1'
                ? '正在夹接示波器 CH1 探头：请点击实验箱任意插孔'
                : tool === 'scope_ch2'
                ? '正在夹接示波器 CH2 探头：请点击实验箱任意插孔'
                : draftStartJackId
                ? `已选起点 ${JACK_MAP[draftStartJackId]?.shortLabel}：请点击目标插孔完成接线（Esc 取消）`
                : '提示：左键点击或拖拽两孔连线 · 右键导线直接拔线 · 点击芯片可查看引脚图/换片 · 滚轮缩放'}
            </div>

            <div className="zoom-hud">
              <button onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}>－</button>
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.15).toFixed(2))))}>＋</button>
            </div>
          </div>

          {/* Docked UNI-T UTD7102C Oscilloscope Panel */}
          <OscilloscopePanel
            open={scopeOpen}
            onClose={() => setScopeOpen(false)}
            ch1Jack={scopeCh1Jack}
            ch2Jack={scopeCh2Jack}
            onPickCh1={() => setTool('scope_ch1')}
            onPickCh2={() => setTool('scope_ch2')}
            onClearCh1={() => setScopeCh1Jack(null)}
            onClearCh2={() => setScopeCh2Jack(null)}
            timebaseNsPerDiv={scopeTimebase}
            onChangeTimebase={setScopeTimebase}
            running={scopeRunning}
            onToggleRun={() => setScopeRunning((r) => !r)}
            triggerSource={scopeTrigSrc}
            onChangeTriggerSource={setScopeTrigSrc}
            triggerEdge={scopeTrigEdge}
            onChangeTriggerEdge={setScopeTrigEdge}
            captureMode={scopeCaptureMode}
            onChangeCaptureMode={setScopeCaptureMode}
            samples={scopeSamples}
            onAutoScale={handleAutoScale}
            powered={panelInputs.powerOn && !panelInputs.selfTest}
            wiredClockIds={wiredClockIds}
          />
        </div>

        {/* Collapsible Experiment Guide & Diagnostics Sidebar */}
        <TrainingSidebar
          open={sidebarOpen}
          tasks={EXPERIMENT_TASKS}
          activeTaskId={activeTaskId}
          onSelectTask={(id) => {
            setActiveTaskId(id);
            setVerifyResult(null);
          }}
          onPrepChipsOnly={handlePrepChipsOnly}
          onLoadReferenceWires={handleLoadReferenceWires}
          onRunVerify={handleRunVerify}
          verifyResult={verifyResult}
          diagnostics={snapshot.diagnostics}
          wireCount={wires.length}
          onClearAllWires={() => {
            setWireHistory((h) => [...h.slice(-29), wires]);
            setWires([]);
            setVerifyResult(null);
          }}
        />
      </div>

      {/* IC Socket Chip Picker & Pinout Modal */}
      <ChipPickerModal
        socketId={editingSocketId}
        currentChip={editingSocketId ? socketChips[editingSocketId] ?? null : null}
        onSelectChip={(sockId, chipId) => {
          setSocketChips((prev) => ({ ...prev, [sockId]: chipId }));
          if (chipId) {
            chipStatesRef.current[sockId] = createInitialChipStates({ [sockId]: chipId })[sockId];
          } else {
            delete chipStatesRef.current[sockId];
          }
          setEditingSocketId(null);
          labAudio.playClick();
        }}
        onClose={() => setEditingSocketId(null)}
      />
    </div>
  );
}

export default App;
