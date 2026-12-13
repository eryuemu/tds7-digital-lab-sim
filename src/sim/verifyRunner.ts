import { FIXED_FREQ_DEFS } from '../board/tds7Layout';
import type {
  ChipId,
  ExperimentTask,
  PanelInputs,
  VerifyContext,
  VerifyResult,
  Wire,
} from '../types/lab';
import {
  cloneChipStates,
  createDefaultClockLevels,
  createInitialChipStates,
  stepSimulation,
} from './engine';

export function runTaskVerification(params: {
  task: ExperimentTask;
  wires: Wire[];
  socketChips: Record<string, ChipId | null>;
  basePanelInputs: PanelInputs;
}): VerifyResult {
  const { task, wires, socketChips, basePanelInputs } = params;
  if (!task.verify) {
    return {
      passed: true,
      summary: '该实验暂无自动验收脚本，请通过面板开关、数码管、LED 与示波器自主验证！',
      details: [],
    };
  }

  if (!basePanelInputs.powerOn || basePanelInputs.selfTest) {
    return {
      passed: false,
      summary: '请先打开右上角“电源开关”，并确保“自检/正常”开关处于“正常”位置！',
      details: [],
    };
  }

  const panelInputs: PanelInputs = {
    ...basePanelInputs,
    switches: [...basePanelInputs.switches],
    pulses: [false, false],
    bcdThumbs: [...basePanelInputs.bcdThumbs] as [number, number, number],
    spdtStates: [...basePanelInputs.spdtStates] as [boolean, boolean, boolean, boolean],
    pots: [...basePanelInputs.pots] as [number, number, number],
  };

  let chipStates = createInitialChipStates(socketChips);
  const clockLevels = createDefaultClockLevels();
  let tick = 0;
  let timeNs = 0;

  let latest = stepSimulation({
    wires,
    socketChips,
    panelInputs,
    chipStates,
    clockLevels,
    tick,
    timeNs,
  });
  chipStates = cloneChipStates(latest.nextChipStates);

  const settle = () => {
    tick++;
    latest = stepSimulation({
      wires,
      socketChips,
      panelInputs,
      chipStates,
      clockLevels,
      tick,
      timeNs,
    });
    chipStates = cloneChipStates(latest.nextChipStates);
  };

  const ctx: VerifyContext = {
    setSwitch: (index, val) => {
      panelInputs.switches[index] = val;
      settle();
    },
    pressPulse: (pulseIdx) => {
      panelInputs.pulses[pulseIdx] = true;
      timeNs += 100_000;
      settle();
      panelInputs.pulses[pulseIdx] = false;
      timeNs += 100_000;
      settle();
    },
    tickClockSteps: (steps, freqHz = 1) => {
      const targetClk = FIXED_FREQ_DEFS.find((f) => f.hz === freqHz) ?? FIXED_FREQ_DEFS[8];
      const halfNs = Math.round(1e9 / (targetClk.hz * 2));
      for (let i = 0; i < steps; i++) {
        clockLevels[targetClk.id] = clockLevels[targetClk.id] === 1 ? 0 : 1;
        timeNs += halfNs;
        settle();
        clockLevels[targetClk.id] = clockLevels[targetClk.id] === 1 ? 0 : 1;
        timeNs += halfNs;
        settle();
      }
    },
    readJack: (jackId) => latest.snapshot.jackLevels[jackId] ?? 'Z',
    readDigit: (digitNum) => latest.snapshot.seg7Digits[digitNum - 1]?.valueLabel ?? '',
    snapshot: () => latest.snapshot,
  };

  const result = task.verify(ctx);
  if (latest.snapshot.alarmTriggered) {
    return {
      passed: false,
      summary: `检测到电路报警：${latest.snapshot.alarmReason}`,
      details: result.details,
    };
  }
  return result;
}
