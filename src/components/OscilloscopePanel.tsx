import React, { useMemo, useState } from 'react';
import { FIXED_FREQ_DEFS, JACK_MAP } from '../board/tds7Layout';
import type { LogicLevel, WaveformPoint } from '../types/lab';

export const TIMEBASE_OPTIONS = [
  { label: '500ns/div', nsPerDiv: 500 },
  { label: '1us/div', nsPerDiv: 1_000 },
  { label: '5us/div', nsPerDiv: 5_000 },
  { label: '10us/div', nsPerDiv: 10_000 },
  { label: '50us/div', nsPerDiv: 50_000 },
  { label: '200us/div', nsPerDiv: 200_000 },
  { label: '500us/div', nsPerDiv: 500_000 },
  { label: '1ms/div', nsPerDiv: 1_000_000 },
  { label: '5ms/div', nsPerDiv: 5_000_000 },
  { label: '20ms/div', nsPerDiv: 20_000_000 },
  { label: '100ms/div', nsPerDiv: 100_000_000 },
  { label: '500ms/div', nsPerDiv: 500_000_000 },
];

interface OscilloscopePanelProps {
  open: boolean;
  onClose: () => void;
  ch1Jack: string | null;
  ch2Jack: string | null;
  onPickCh1: () => void;
  onPickCh2: () => void;
  onClearCh1: () => void;
  onClearCh2: () => void;
  timebaseNsPerDiv: number;
  onChangeTimebase: (nsPerDiv: number) => void;
  running: boolean;
  onToggleRun: () => void;
  triggerSource: 'ch1' | 'ch2';
  onChangeTriggerSource: (src: 'ch1' | 'ch2') => void;
  triggerEdge: 'rising' | 'falling';
  onChangeTriggerEdge: (edge: 'rising' | 'falling') => void;
  captureMode: 'auto_burst' | 'live_roll';
  onChangeCaptureMode: (mode: 'auto_burst' | 'live_roll') => void;
  samples: WaveformPoint[];
  onAutoScale: () => void;
  powered: boolean;
  wiredClockIds: string[];
}

function measureChannelFreq(samples: WaveformPoint[], ch: 'ch1' | 'ch2'): string {
  const edges: number[] = [];
  let prev: LogicLevel | undefined;
  for (const pt of samples) {
    const v = pt[ch];
    if (prev === 0 && v === 1) {
      edges.push(pt.timeNs);
    }
    if (v === 0 || v === 1) prev = v;
  }
  if (edges.length < 2) return '--';
  const periodNs = (edges[edges.length - 1] - edges[0]) / (edges.length - 1);
  if (periodNs <= 0) return '--';
  const hz = 1e9 / periodNs;
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(3)} MHz`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(2)} kHz`;
  return `${hz.toFixed(2)} Hz`;
}

function buildStepPolyline(
  samples: WaveformPoint[],
  getVal: (p: WaveformPoint) => LogicLevel,
  tStart: number,
  tSpan: number,
  width: number,
  yHigh: number,
  yLow: number,
  yMid: number
): string {
  if (samples.length === 0 || tSpan <= 0) return '';
  const levelToY = (v: LogicLevel) => (v === 1 ? yHigh : v === 0 ? yLow : yMid);

  const pts: string[] = [];
  let prevY = levelToY(getVal(samples[0]));
  const x0 = Math.max(0, Math.min(width, ((samples[0].timeNs - tStart) / tSpan) * width));
  pts.push(`${x0.toFixed(1)},${prevY.toFixed(1)}`);

  for (let i = 1; i < samples.length; i++) {
    const p = samples[i];
    const x = Math.max(0, Math.min(width, ((p.timeNs - tStart) / tSpan) * width));
    const y = levelToY(getVal(p));
    // Vertical step at transition timestamp
    pts.push(`${x.toFixed(1)},${prevY.toFixed(1)}`);
    if (y !== prevY) {
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    prevY = y;
  }
  return pts.join(' ');
}

export const OscilloscopePanel: React.FC<OscilloscopePanelProps> = ({
  open,
  onClose,
  ch1Jack,
  ch2Jack,
  onPickCh1,
  onPickCh2,
  onClearCh1,
  onClearCh2,
  timebaseNsPerDiv,
  onChangeTimebase,
  running,
  onToggleRun,
  triggerSource,
  onChangeTriggerSource,
  triggerEdge,
  onChangeTriggerEdge,
  captureMode,
  onChangeCaptureMode,
  samples,
  onAutoScale,
  powered,
  wiredClockIds,
}) => {
  const [tab, setTab] = useState<'scope' | 'la'>('scope');
  const [ch1Enabled, setCh1Enabled] = useState(true);
  const [ch2Enabled, setCh2Enabled] = useState(true);

  const windowNs = timebaseNsPerDiv * 10;

  // Apply trigger alignment in auto_burst mode so waves sit stably on the screen
  const alignedSamples = useMemo(() => {
    if (samples.length === 0) return samples;
    if (captureMode === 'live_roll') {
      const endT = samples[samples.length - 1].timeNs;
      const startT = Math.max(0, endT - windowNs);
      return samples.filter((s) => s.timeNs >= startT);
    }

    // Find first matching trigger edge in first half of buffer
    let trigTime = samples[0].timeNs;
    let prev: LogicLevel | undefined;
    for (const pt of samples) {
      const val = pt[triggerSource];
      const matched =
        triggerEdge === 'rising' ? prev === 0 && val === 1 : prev === 1 && val === 0;
      if (matched) {
        trigTime = pt.timeNs;
        break;
      }
      if (val === 0 || val === 1) prev = val;
    }

    // Shift so trigger edge sits at ~10% of screen width (1 div from left)
    const offset = trigTime - windowNs * 0.1;
    const sliced = samples
      .filter((s) => s.timeNs >= offset && s.timeNs <= offset + windowNs)
      .map((s) => ({ ...s, timeNs: s.timeNs - offset }));

    if (sliced.length >= 2) return sliced;
    return samples;
  }, [samples, captureMode, windowNs, triggerSource, triggerEdge]);

  const tStart = alignedSamples.length > 0 && captureMode === 'live_roll'
    ? Math.max(0, alignedSamples[alignedSamples.length - 1].timeNs - windowNs)
    : 0;

  const screenW = 600;
  const screenH = 260;

  const ch1Freq = useMemo(() => measureChannelFreq(samples, 'ch1'), [samples]);
  const ch2Freq = useMemo(() => measureChannelFreq(samples, 'ch2'), [samples]);

  const formatJackName = (jid: string | null) => {
    if (!jid) return '未接探头';
    const j = JACK_MAP[jid];
    if (!j) return jid;
    return j.socketId && j.pinNumber ? `${j.socketId}·#${j.pinNumber}` : j.shortLabel;
  };

  if (!open) return null;

  const activeLaCount = Array.from({ length: 8 }, (_, i) =>
    samples.some((s) => s.la[i] === 0 || s.la[i] === 1)
  ).filter(Boolean).length;

  return (
    <div className="scope-shell">
      {/* Top Bezel Header matching UNI-T UTD7102C */}
      <div className="scope-header">
        <div className="scope-brand">
          <span className="unit-badge">UNI-T</span>
          <span className="unit-model">UTD7102C</span>
          <span className="unit-sub">100MHz · 1GS/s 双踪数字示波器 & 8路逻辑分析仪</span>
        </div>
        <div className="scope-tabs">
          <button
            className={`scope-tab ${tab === 'scope' ? 'active' : ''}`}
            onClick={() => setTab('scope')}
          >
            双踪示波器 (CH1/CH2)
          </button>
          <button
            className={`scope-tab ${tab === 'la' ? 'active' : ''}`}
            onClick={() => setTab('la')}
          >
            八路逻辑分析仪 ({activeLaCount}/8 接入)
          </button>
          <button className="scope-close" onClick={onClose} title="收起示波器">
            收起 ✕
          </button>
        </div>
      </div>

      <div className="scope-body">
        {/* CRT / LCD Graticule Screen */}
        <div className="scope-screen-wrap">
          <div className="scope-status-bar">
            <span className={`trig-pill ${running ? 'run' : 'stop'}`}>
              {running ? 'RUN 运行' : 'STOP 暂停'}
            </span>
            <span>时基: {TIMEBASE_OPTIONS.find((t) => t.nsPerDiv === timebaseNsPerDiv)?.label ?? `${timebaseNsPerDiv}ns`}</span>
            <span>触发: {triggerSource.toUpperCase()} {triggerEdge === 'rising' ? '↑上升沿' : '↓下降沿'}</span>
            <span>模式: {captureMode === 'auto_burst' ? '自动扫描(高频)' : '实时滚动(1Hz/脉冲)'}</span>
            {!powered && <span className="warn-txt">实验箱未通电</span>}
          </div>

          <svg viewBox={`0 0 ${screenW} ${screenH}`} className="scope-svg">
            <rect width={screenW} height={screenH} fill="#07111a" />
            {/* 10x8 Graticule */}
            {Array.from({ length: 9 }, (_, i) => {
              const x = ((i + 1) * screenW) / 10;
              return (
                <line
                  key={`vx_${i}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={screenH}
                  stroke={i === 4 ? '#2b475c' : '#132636'}
                  strokeDasharray={i === 4 ? undefined : '3 3'}
                  strokeWidth={1}
                />
              );
            })}
            {Array.from({ length: 7 }, (_, i) => {
              const y = ((i + 1) * screenH) / 8;
              return (
                <line
                  key={`hy_${i}`}
                  x1={0}
                  y1={y}
                  x2={screenW}
                  y2={y}
                  stroke={i === 3 ? '#2b475c' : '#132636'}
                  strokeDasharray={i === 3 ? undefined : '3 3'}
                  strokeWidth={1}
                />
              );
            })}

            {tab === 'scope' ? (
              <g>
                {/* CH1 Trace (Yellow) */}
                {ch1Enabled && ch1Jack && (
                  <polyline
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={2.2}
                    strokeLinejoin="miter"
                    points={buildStepPolyline(
                      alignedSamples,
                      (p) => p.ch1,
                      tStart,
                      windowNs,
                      screenW,
                      36,
                      112,
                      74
                    )}
                  />
                )}
                {/* CH2 Trace (Cyan) */}
                {ch2Enabled && ch2Jack && (
                  <polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth={2.2}
                    strokeLinejoin="miter"
                    points={buildStepPolyline(
                      alignedSamples,
                      (p) => p.ch2,
                      tStart,
                      windowNs,
                      screenW,
                      150,
                      226,
                      188
                    )}
                  />
                )}

                {/* Channel labels on left */}
                <text x={8} y={32} fontSize={11} fontWeight={700} fill="#facc15">
                  CH1 {formatJackName(ch1Jack)} ({ch1Freq})
                </text>
                <text x={8} y={146} fontSize={11} fontWeight={700} fill="#22d3ee">
                  CH2 {formatJackName(ch2Jack)} ({ch2Freq})
                </text>
                {!ch1Jack && !ch2Jack && (
                  <text x={screenW / 2} y={screenH / 2} textAnchor="middle" fontSize={13} fill="#64748b">
                    点击右侧「夹接 CH1 / CH2 探头」，再点击实验箱任意插孔即可观察波形
                  </text>
                )}
              </g>
            ) : (
              <g>
                {Array.from({ length: 8 }, (_, chIdx) => {
                  const rowH = screenH / 8;
                  const yTop = chIdx * rowH + 6;
                  const yBot = (chIdx + 1) * rowH - 5;
                  const yMid = (yTop + yBot) / 2;
                  const colors = ['#facc15', '#22d3ee', '#4ade80', '#f472b6', '#fb923c', '#a78bfa', '#38bdf8', '#f87171'];
                  return (
                    <g key={chIdx}>
                      <line x1={0} y1={(chIdx + 1) * rowH} x2={screenW} y2={(chIdx + 1) * rowH} stroke="#0f2130" strokeWidth={1} />
                      <text x={6} y={yMid + 4} fontSize={10} fontWeight={700} fill={colors[chIdx]}>
                        CH{chIdx + 1}
                      </text>
                      <polyline
                        fill="none"
                        stroke={colors[chIdx]}
                        strokeWidth={1.8}
                        points={buildStepPolyline(
                          alignedSamples,
                          (p) => p.la[chIdx] ?? 'Z',
                          tStart,
                          windowNs,
                          screenW,
                          yTop,
                          yBot,
                          yMid
                        )}
                      />
                    </g>
                  );
                })}
              </g>
            )}
          </svg>
        </div>

        {/* Right Side Control Knobs & Buttons (UTD7102C style) */}
        <div className="scope-controls">
          <div className="scope-btn-row">
            <button className="unit-btn auto" onClick={onAutoScale}>
              AUTO 自动
            </button>
            <button
              className={`unit-btn ${running ? 'running' : 'stopped'}`}
              onClick={onToggleRun}
            >
              {running ? 'RUN / STOP' : '已暂停 ▶'}
            </button>
          </div>

          <div className="scope-group">
            <div className="scope-group-title">探头连接（点按钮后去点面板插孔）</div>
            <div className="probe-row">
              <button
                className={`probe-btn ch1 ${ch1Enabled ? 'on' : ''}`}
                onClick={onPickCh1}
              >
                夹接 CH1: {ch1Jack ? formatJackName(ch1Jack) : '未接'}
              </button>
              <button className="mini-clear" onClick={() => setCh1Enabled((v) => !v)} title="显示/隐藏 CH1">
                {ch1Enabled ? '显' : '隐'}
              </button>
              {ch1Jack && (
                <button className="mini-clear" onClick={onClearCh1} title="拔下 CH1">
                  ×
                </button>
              )}
            </div>
            <div className="probe-row">
              <button
                className={`probe-btn ch2 ${ch2Enabled ? 'on' : ''}`}
                onClick={onPickCh2}
              >
                夹接 CH2: {ch2Jack ? formatJackName(ch2Jack) : '未接'}
              </button>
              <button className="mini-clear" onClick={() => setCh2Enabled((v) => !v)} title="显示/隐藏 CH2">
                {ch2Enabled ? '显' : '隐'}
              </button>
              {ch2Jack && (
                <button className="mini-clear" onClick={onClearCh2} title="拔下 CH2">
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="scope-group">
            <div className="scope-group-title">水平时基 & 采样模式</div>
            <select
              className="scope-select"
              value={timebaseNsPerDiv}
              onChange={(e) => onChangeTimebase(Number(e.target.value))}
            >
              {TIMEBASE_OPTIONS.map((opt) => (
                <option key={opt.nsPerDiv} value={opt.nsPerDiv}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="scope-btn-row" style={{ marginTop: 6 }}>
              <button
                className={`unit-btn sm ${captureMode === 'auto_burst' ? 'active-opt' : ''}`}
                onClick={() => onChangeCaptureMode('auto_burst')}
                title="适合 1KHz~1MHz 高频时钟与示波器毛刺观察"
              >
                高频触发
              </button>
              <button
                className={`unit-btn sm ${captureMode === 'live_roll' ? 'active-opt' : ''}`}
                onClick={() => onChangeCaptureMode('live_roll')}
                title="适合 1Hz/10Hz 或手动单脉冲按键实时记录"
              >
                实时滚动
              </button>
            </div>
          </div>

          <div className="scope-group">
            <div className="scope-group-title">触发源 & 边沿</div>
            <div className="scope-btn-row">
              <button
                className={`unit-btn sm ${triggerSource === 'ch1' ? 'active-opt' : ''}`}
                onClick={() => onChangeTriggerSource('ch1')}
              >
                CH1
              </button>
              <button
                className={`unit-btn sm ${triggerSource === 'ch2' ? 'active-opt' : ''}`}
                onClick={() => onChangeTriggerSource('ch2')}
              >
                CH2
              </button>
              <button
                className="unit-btn sm"
                onClick={() => onChangeTriggerEdge(triggerEdge === 'rising' ? 'falling' : 'rising')}
              >
                {triggerEdge === 'rising' ? '↑ 上升沿' : '↓ 下降沿'}
              </button>
            </div>
          </div>

          {wiredClockIds.length > 0 && (
            <div className="scope-hint">
              已接入时钟源：{wiredClockIds.map((id) => FIXED_FREQ_DEFS.find((f) => f.id === id)?.label ?? id).join(', ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
