import { describe, expect, it } from 'vitest';
import { BASE_SOCKETS, EXPERIMENT_TASKS } from '../presets/experiments';
import {
  captureWaveformBurst,
  createDefaultClockLevels,
  createInitialChipStates,
  stepSimulation,
} from '../sim/engine';
import { runTaskVerification } from '../sim/verifyRunner';
import type { Bit, PanelInputs, Wire } from '../types/lab';

function makePanelInputs(overrides: Partial<PanelInputs> = {}): PanelInputs {
  return {
    powerOn: true,
    selfTest: false,
    p12Enabled: true,
    n12Enabled: true,
    switches: Array(12).fill(0) as Bit[],
    pulses: [false, false],
    bcdThumbs: [0, 0, 0],
    spdtStates: [false, false, false, false],
    pots: [0.5, 0.5, 0.5],
    ...overrides,
  };
}

function toWires(items: Array<{ from: string; to: string; color?: string }>): Wire[] {
  return items.map((w, i) => ({
    id: `w_${i}`,
    from: w.from,
    to: w.to,
    color: w.color ?? '#ef4444',
  }));
}

describe('TDS-7 Digital Simulation Engine & Experiment Presets', () => {
  it('verifies all experiment tasks that have automated verification scripts', () => {
    for (const task of EXPERIMENT_TASKS) {
      if (!task.verify) continue;
      const res = runTaskVerification({
        task,
        wires: toWires(task.presetWires),
        socketChips: task.recommendedSockets,
        basePanelInputs: makePanelInputs(task.presetInputs),
      });
      expect(res.passed, `Task ${task.id} failed: ${res.summary} | ${res.details.join('; ')}`).toBe(true);
    }
  });

  it('requires +5V and GND to power IC chips and reports missing power diagnostic', () => {
    const wires = toWires([
      { from: 'sw_K0', to: 'U_T1_p1' },
      { from: 'sw_K1', to: 'U_T1_p2' },
      { from: 'U_T1_p3', to: 'led_L0' },
    ]);
    const res = stepSimulation({
      wires,
      socketChips: BASE_SOCKETS,
      panelInputs: makePanelInputs(),
      chipStates: createInitialChipStates(BASE_SOCKETS),
      clockLevels: createDefaultClockLevels(),
      tick: 0,
      timeNs: 0,
    });
    expect(res.snapshot.poweredSockets['U_T1']).toBe(false);
    expect(res.snapshot.jackLevels['U_T1_p3']).toBe('Z');
    expect(res.snapshot.diagnostics.some((d) => d.id === 'unpowered_U_T1')).toBe(true);
  });

  it('triggers alarm when +5V is shorted to GND or chip power is reversed', () => {
    const shortRes = stepSimulation({
      wires: toWires([{ from: 'vcc_t1', to: 'gnd_t1' }]),
      socketChips: BASE_SOCKETS,
      panelInputs: makePanelInputs(),
      chipStates: createInitialChipStates(BASE_SOCKETS),
      clockLevels: createDefaultClockLevels(),
      tick: 0,
      timeNs: 0,
    });
    expect(shortRes.snapshot.alarmTriggered).toBe(true);

    const revRes = stepSimulation({
      wires: toWires([
        { from: 'U_B3_p5', to: 'gnd_b1' }, // 74LS90 VCC(5) wired to GND
        { from: 'U_B3_p10', to: 'vcc_b1' }, // 74LS90 GND(10) wired to +5V
      ]),
      socketChips: BASE_SOCKETS,
      panelInputs: makePanelInputs(),
      chipStates: createInitialChipStates(BASE_SOCKETS),
      clockLevels: createDefaultClockLevels(),
      tick: 0,
      timeNs: 0,
    });
    expect(revRes.snapshot.alarmTriggered).toBe(true);
  });

  it('captures async reset narrow glitch pulse on 74LS160 mod-7 reset circuit for oscilloscope', () => {
    const task = EXPERIMENT_TASKS.find((t) => t.id === 'exp4_160_mod7_reset')!;
    const wires = toWires(task.presetWires);
    const points = captureWaveformBurst({
      wires,
      socketChips: task.recommendedSockets,
      panelInputs: makePanelInputs(),
      baseChipStates: createInitialChipStates(task.recommendedSockets),
      baseClockLevels: createDefaultClockLevels(),
      ch1Jack: 'U_T6_p2', // CP (1kHz)
      ch2Jack: 'U_T6_p1', // RD_n async reset feedback
      windowNs: 10_000_000, // 10ms = 10 periods of 1kHz
    });
    const hasLowGlitchOnRd = points.some((p) => p.ch2 === 0);
    const hasHighOnRd = points.some((p) => p.ch2 === 1);
    expect(hasHighOnRd).toBe(true);
    expect(hasLowGlitchOnRd).toBe(true);
  });

  it('handles 74LS47 driving raw common-anode LED7 display', () => {
    const task = EXPERIMENT_TASKS.find((t) => t.id === 'exp4_47_raw7seg')!;
    const wires = toWires(task.presetWires);
    const clk = createDefaultClockLevels();
    let states = createInitialChipStates(task.recommendedSockets);
    let snap = stepSimulation({
      wires,
      socketChips: task.recommendedSockets,
      panelInputs: makePanelInputs(),
      chipStates: states,
      clockLevels: clk,
      tick: 0,
      timeNs: 0,
    }).snapshot;
    expect(snap.seg7Digits[6].valueLabel).toBe('0');

    // Pulse 1Hz 3 times -> displays '3'
    for (let i = 0; i < 3; i++) {
      clk.clk_1HZ = 1;
      let step = stepSimulation({
        wires,
        socketChips: task.recommendedSockets,
        panelInputs: makePanelInputs(),
        chipStates: states,
        clockLevels: clk,
        tick: i * 2 + 1,
        timeNs: 0,
      });
      states = step.nextChipStates;
      clk.clk_1HZ = 0;
      step = stepSimulation({
        wires,
        socketChips: task.recommendedSockets,
        panelInputs: makePanelInputs(),
        chipStates: states,
        clockLevels: clk,
        tick: i * 2 + 2,
        timeNs: 0,
      });
      states = step.nextChipStates;
      snap = step.snapshot;
    }
    expect(snap.seg7Digits[6].valueLabel).toBe('3');
  });
});
