import type { ChipId, JackDef, SocketDef, SocketPackage } from '../types/lab';

export const BOARD_W = 1600;
export const BOARD_H = 1080;

export const FIXED_FREQ_DEFS = [
  { id: 'clk_1M', label: '1M', hz: 1_000_000 },
  { id: 'clk_500K', label: '500K', hz: 500_000 },
  { id: 'clk_250K', label: '250K', hz: 250_000 },
  { id: 'clk_100K', label: '100K', hz: 100_000 },
  { id: 'clk_50K', label: '50K', hz: 50_000 },
  { id: 'clk_1K', label: '1K', hz: 1_000 },
  { id: 'clk_100HZ', label: '100HZ', hz: 100 },
  { id: 'clk_10HZ', label: '10HZ', hz: 10 },
  { id: 'clk_1HZ', label: '1HZ', hz: 1 },
] as const;

export const DISCRETE_PARTS = [
  { id: 'r_300', kind: 'resistor' as const, label: '300', value: 300 },
  { id: 'r_5k1_a', kind: 'resistor' as const, label: '5.1K', value: 5100 },
  { id: 'r_5k1_b', kind: 'resistor' as const, label: '5.1K', value: 5100 },
  { id: 'r_10k', kind: 'resistor' as const, label: '10K', value: 10000 },
  { id: 'r_100k', kind: 'resistor' as const, label: '100K', value: 100000 },
  { id: 'c_01u_a', kind: 'capacitor' as const, label: '0.1uF', value: 0.1e-6 },
  { id: 'c_01u_b', kind: 'capacitor' as const, label: '0.1uF', value: 0.1e-6 },
  { id: 'c_10u', kind: 'capacitor' as const, label: '10uF', value: 10e-6 },
  { id: 'd_4007_a', kind: 'diode' as const, label: '1N4007', value: 0.7 },
  { id: 'd_4007_b', kind: 'diode' as const, label: '1N4007', value: 0.7 },
] as const;

export const SOCKETS: SocketDef[] = [
  // Top row fixed sockets (8 columns)
  { id: 'U_T1', label: '上排1 (DIP14)', row: 'top', col: 1, pkg: 'DIP14', x: 126, y: 392 },
  { id: 'U_T2', label: '上排2 (DIP14)', row: 'top', col: 2, pkg: 'DIP14', x: 268, y: 392 },
  { id: 'U_T3', label: '上排3 (DIP14)', row: 'top', col: 3, pkg: 'DIP14', x: 396, y: 392 },
  { id: 'U_T4', label: '上排4 (DIP14)', row: 'top', col: 4, pkg: 'DIP14', x: 536, y: 392 },
  { id: 'U_T5', label: '上排5 (DIP14)', row: 'top', col: 5, pkg: 'DIP14', x: 668, y: 392 },
  { id: 'U_T6', label: '上排6 (DIP16)', row: 'top', col: 6, pkg: 'DIP16', x: 818, y: 392 },
  { id: 'U_T7', label: '上排7 (DIP16)', row: 'top', col: 7, pkg: 'DIP16', x: 960, y: 392 },
  { id: 'U_T8', label: '上排8 (DIP20)', row: 'top', col: 8, pkg: 'DIP20', x: 1124, y: 392 },

  // Bottom row fixed sockets (8 columns)
  { id: 'U_B1', label: '下排1 (DIP14)', row: 'bottom', col: 1, pkg: 'DIP14', x: 126, y: 594 },
  { id: 'U_B2', label: '下排2 (DIP14)', row: 'bottom', col: 2, pkg: 'DIP14', x: 268, y: 594 },
  { id: 'U_B3', label: '下排3 (DIP14)', row: 'bottom', col: 3, pkg: 'DIP14', x: 396, y: 594 },
  { id: 'U_B4', label: '下排4 (DIP14)', row: 'bottom', col: 4, pkg: 'DIP14', x: 536, y: 594 },
  { id: 'U_B5', label: '下排5 (DIP16)', row: 'bottom', col: 5, pkg: 'DIP16', x: 668, y: 594 },
  { id: 'U_B6', label: '下排6 (DIP16)', row: 'bottom', col: 6, pkg: 'DIP16', x: 818, y: 594 },
  { id: 'U_B7', label: '下排7 (DIP16)', row: 'bottom', col: 7, pkg: 'DIP16', x: 960, y: 594 },
  { id: 'U_B8', label: '下排8 (DIP20)', row: 'bottom', col: 8, pkg: 'DIP20', x: 1124, y: 594 },

  // Right column ZIF sockets (DIP40)
  { id: 'U_ZIF1', label: '活动插座1 (DIP40)', row: 'top', col: 9, pkg: 'DIP40', x: 1388, y: 378, isZif: true },
  { id: 'U_ZIF2', label: '活动插座2 (DIP40)', row: 'bottom', col: 9, pkg: 'DIP40', x: 1388, y: 566, isZif: true },
];

export const DEFAULT_SOCKET_CHIPS: Record<string, ChipId | null> = {
  U_T1: '74LS00',
  U_T2: '74LS20',
  U_T3: '74LS86',
  U_T4: '74LS51',
  U_T5: '74LS04',
  U_T6: '74LS160',
  U_T7: '74LS161',
  U_T8: null,

  U_B1: '74LS74',
  U_B2: '74LS114',
  U_B3: '74LS90',
  U_B4: '74LS90',
  U_B5: '74LS48',
  U_B6: '74LS47',
  U_B7: '74LS112',
  U_B8: null,

  U_ZIF1: '74LS73',
  U_ZIF2: '74LS00',
};

export function packagePinCount(pkg: SocketPackage): number {
  switch (pkg) {
    case 'DIP14':
      return 14;
    case 'DIP16':
      return 16;
    case 'DIP20':
      return 20;
    case 'DIP40':
      return 40;
  }
}

/**
 * Maps a physical chip pin (1..chipPinCount) onto a socket pin (1..socketPinCount).
 * For DIP14/DIP16 chips inside a DIP20 or DIP40 socket (left-aligned with notch left),
 * pins 1..half map to 1..half, and pins half+1..N map to (socketN - half + 1)..socketN.
 */
export function mapChipPinToSocketPin(
  chipPinCount: 14 | 16,
  socketPkg: SocketPackage,
  chipPin: number
): number {
  const socketN = packagePinCount(socketPkg);
  if (chipPinCount === socketN) return chipPin;
  const half = chipPinCount / 2;
  if (chipPin <= half) return chipPin;
  return socketN - (chipPinCount - chipPin);
}

export function mapSocketPinToChipPin(
  chipPinCount: 14 | 16,
  socketPkg: SocketPackage,
  socketPin: number
): number | null {
  const socketN = packagePinCount(socketPkg);
  if (chipPinCount === socketN) return socketPin;
  const half = chipPinCount / 2;
  if (socketPin >= 1 && socketPin <= half) return socketPin;
  const topStart = socketN - half + 1;
  if (socketPin >= topStart && socketPin <= socketN) {
    return half + (socketPin - topStart) + 1;
  }
  return null;
}

function buildSocketPinJacks(sock: SocketDef): JackDef[] {
  const n = packagePinCount(sock.pkg);
  const half = n / 2;
  const step = sock.pkg === 'DIP40' ? 14 : sock.pkg === 'DIP20' ? 14 : 15.5;
  const totalSpan = (n - 1) * 0.5 * step; // spacing between adjacent pins
  const leftX = sock.x - totalSpan / 2;
  const innerOff = sock.isZif ? 46 : 54;
  const outerOff = sock.isZif ? 70 : 80;
  const jacks: JackDef[] = [];

  for (let p = 1; p <= half; p++) {
    const px = leftX + (p - 1) * step;
    const isOdd = p % 2 === 1;
    const py = sock.y + (isOdd ? outerOff : innerOff);
    jacks.push({
      id: `${sock.id}_p${p}`,
      label: `${sock.label} 第${p}脚`,
      shortLabel: `${p}`,
      module: sock.label,
      kind: 'ic_pin',
      x: px,
      y: py,
      socketId: sock.id,
      pinNumber: p,
    });
  }

  for (let p = half + 1; p <= n; p++) {
    // Top row runs right-to-left: p = half+1 at right, p = n at left
    const idxFromLeft = n - p;
    const px = leftX + idxFromLeft * step;
    const isOdd = p % 2 === 1;
    const py = sock.y - (isOdd ? innerOff : outerOff);
    jacks.push({
      id: `${sock.id}_p${p}`,
      label: `${sock.label} 第${p}脚`,
      shortLabel: `${p}`,
      module: sock.label,
      kind: 'ic_pin',
      x: px,
      y: py,
      socketId: sock.id,
      pinNumber: p,
    });
  }

  return jacks;
}

export const SEGMENT_PAIR_CENTERS = [
  { digits: [8, 7] as const, cx: 292, raw: true },
  { digits: [6, 5] as const, cx: 486, raw: false },
  { digits: [4, 3] as const, cx: 680, raw: false },
  { digits: [2, 1] as const, cx: 874, raw: false },
];

export const POWER_RAILS = [
  { id: 'gnd_t1', label: 'GND (上排1-2间)', kind: 'gnd' as const, x: 197, y: 392 },
  { id: 'gnd_b1', label: 'GND (下排1-2间)', kind: 'gnd' as const, x: 197, y: 594 },
  { id: 'vcc_t1', label: '+5V (上排3-4间)', kind: 'pwr5' as const, x: 466, y: 392 },
  { id: 'vcc_b1', label: '+5V (下排3-4间)', kind: 'pwr5' as const, x: 466, y: 594 },
  { id: 'gnd_t2', label: 'GND (上排5-6间)', kind: 'gnd' as const, x: 742, y: 392 },
  { id: 'gnd_b2', label: 'GND (下排5-6间)', kind: 'gnd' as const, x: 742, y: 594 },
  { id: 'vcc_t2', label: '+5V (上排7-8间)', kind: 'pwr5' as const, x: 1034, y: 392 },
  { id: 'vcc_b2', label: '+5V (下排7-8间)', kind: 'pwr5' as const, x: 1034, y: 594 },
  { id: 'gnd_t3', label: 'GND (上排8-ZIF间)', kind: 'gnd' as const, x: 1218, y: 392 },
  { id: 'gnd_b3', label: 'GND (下排8-ZIF间)', kind: 'gnd' as const, x: 1218, y: 594 },
  { id: 'vcc_z1', label: '+5V (右下1)', kind: 'pwr5' as const, x: 1318, y: 700 },
  { id: 'vcc_z2', label: '+5V (右下2)', kind: 'pwr5' as const, x: 1348, y: 700 },
  { id: 'gnd_z1', label: 'GND (右下1)', kind: 'gnd' as const, x: 1456, y: 700 },
  { id: 'gnd_z2', label: 'GND (右下2)', kind: 'gnd' as const, x: 1486, y: 700 },
];

export const SPDT_X_CENTERS = [1166, 1212, 1258, 1304];

export const POT_DEFS = [
  { id: 'pot_1k', label: '1K', cx: 142 },
  { id: 'pot_4k7', label: '4.7K', cx: 266 },
  { id: 'pot_100k', label: '100K', cx: 390 },
] as const;

function buildAllJacks(): JackDef[] {
  const list: JackDef[] = [];

  // 1. AC Speaker
  list.push({
    id: 'speaker_in',
    label: '交流喇叭 IN',
    shortLabel: 'IN',
    module: '交流喇叭',
    kind: 'speaker',
    x: 131,
    y: 238,
  });

  // 2. 7-Segment Displays (LED8..LED1)
  // LED8 & LED7 raw segments: top [h2,g2,f2,e2,h1,g1,f1,e1], bottom [d2,c2,b2,a2,d1,c1,b1,a1]
  const rawTop = ['h2', 'g2', 'f2', 'e2', 'h1', 'g1', 'f1', 'e1'];
  const rawBot = ['d2', 'c2', 'b2', 'a2', 'd1', 'c1', 'b1', 'a1'];
  rawTop.forEach((seg, i) => {
    const x = 212 + i * 23;
    list.push({
      id: `seg_raw_${seg}`,
      label: `数码管 ${seg.endsWith('2') ? 'LED8' : 'LED7'} ${seg[0]}段（共阳低有效）`,
      shortLabel: seg,
      module: '七段数码管显示',
      kind: 'seg7_raw',
      x,
      y: 212,
      meta: { digit: seg.endsWith('2') ? 8 : 7, seg: seg[0] },
    });
  });
  rawBot.forEach((seg, i) => {
    const x = 212 + i * 23;
    list.push({
      id: `seg_raw_${seg}`,
      label: `数码管 ${seg.endsWith('2') ? 'LED8' : 'LED7'} ${seg[0]}段（共阳低有效）`,
      shortLabel: seg,
      module: '七段数码管显示',
      kind: 'seg7_raw',
      x,
      y: 248,
      meta: { digit: seg.endsWith('2') ? 8 : 7, seg: seg[0] },
    });
  });

  // LED6..LED1 BCD decoded pairs
  SEGMENT_PAIR_CENTERS.slice(1).forEach(({ digits, cx }) => {
    const [leftD, rightD] = digits;
    [
      { d: leftD, baseX: cx - 44 },
      { d: rightD, baseX: cx + 16 },
    ].forEach(({ d, baseX }) => {
      list.push(
        {
          id: `seg_d${d}_D`,
          label: `数码管 LED${d} D${d} (MSB/8位)`,
          shortLabel: `D${d}`,
          module: '七段数码管显示',
          kind: 'seg7_bcd',
          x: baseX,
          y: 212,
          meta: { digit: d, bit: 3 },
        },
        {
          id: `seg_d${d}_C`,
          label: `数码管 LED${d} C${d} (4位)`,
          shortLabel: `C${d}`,
          module: '七段数码管显示',
          kind: 'seg7_bcd',
          x: baseX + 28,
          y: 212,
          meta: { digit: d, bit: 2 },
        },
        {
          id: `seg_d${d}_B`,
          label: `数码管 LED${d} B${d} (2位)`,
          shortLabel: `B${d}`,
          module: '七段数码管显示',
          kind: 'seg7_bcd',
          x: baseX,
          y: 248,
          meta: { digit: d, bit: 1 },
        },
        {
          id: `seg_d${d}_A`,
          label: `数码管 LED${d} A${d} (LSB/1位)`,
          shortLabel: `A${d}`,
          module: '七段数码管显示',
          kind: 'seg7_bcd',
          x: baseX + 28,
          y: 248,
          meta: { digit: d, bit: 0 },
        }
      );
    });
  });

  // 3. 8-channel Logic Analyzer (CH1..CH8)
  for (let i = 0; i < 4; i++) {
    const x = 1074 + i * 56;
    const chTop = i * 2 + 1;
    const chBot = i * 2 + 2;
    list.push(
      {
        id: `la_ch${chTop}`,
        label: `八路逻辑分析仪 CH${chTop}`,
        shortLabel: `CH${chTop}`,
        module: '八路逻辑分析仪',
        kind: 'la_ch',
        x,
        y: 94,
        meta: { ch: chTop - 1 },
      },
      {
        id: `la_ch${chBot}`,
        label: `八路逻辑分析仪 CH${chBot}`,
        shortLabel: `CH${chBot}`,
        module: '八路逻辑分析仪',
        kind: 'la_ch',
        x,
        y: 126,
        meta: { ch: chBot - 1 },
      }
    );
  }

  // 4. 12 LEDs (L11 down to L0 left-to-right)
  for (let pos = 0; pos < 12; pos++) {
    const ledNum = 11 - pos;
    const x = 977 + pos * 27.5;
    list.push({
      id: `led_L${ledNum}`,
      label: `LED 电平显示 L${ledNum} (${ledNum >= 8 ? '红' : ledNum >= 4 ? '黄' : '绿'})`,
      shortLabel: `L${ledNum}`,
      module: 'LED电平显示',
      kind: 'led',
      x,
      y: 242,
      meta: { index: ledNum },
    });
  }

  // 5. +12V / -12V power jacks
  list.push(
    { id: 'pwr_p12', label: '+12V 电源输出', shortLabel: '+12V', module: '电源开关', kind: 'pwr12p', x: 1326, y: 152 },
    { id: 'pwr_n12', label: '-12V 电源输出', shortLabel: '-12V', module: '电源开关', kind: 'pwr12n', x: 1368, y: 152 }
  );

  // 6. IC Sockets & Power Rails
  SOCKETS.forEach((sock) => {
    list.push(...buildSocketPinJacks(sock));
  });
  POWER_RAILS.forEach((r) => {
    list.push({
      id: r.id,
      label: r.label,
      shortLabel: r.kind === 'pwr5' ? '+5V' : 'GND',
      module: '芯片电源插孔',
      kind: r.kind,
      x: r.x,
      y: r.y,
    });
  });

  // 7. Fixed Frequency Generator
  FIXED_FREQ_DEFS.forEach((f, i) => {
    list.push({
      id: f.id,
      label: `固定频率源 ${f.label}`,
      shortLabel: f.label,
      module: '固定频率源',
      kind: 'clock',
      x: 92 + i * 54,
      y: 788,
      meta: { hz: f.hz },
    });
  });

  // 8. Discrete Components Area
  // 9013 NPN Transistor: b (left), c (top-right), e (bottom-right)
  list.push(
    { id: 'q9013_b', label: '9013 三极管 基极 b', shortLabel: 'b', module: '分立元件', kind: 'discrete', x: 586, y: 766, meta: { part: '9013', term: 'b' } },
    { id: 'q9013_c', label: '9013 三极管 集电极 c', shortLabel: 'c', module: '分立元件', kind: 'discrete', x: 616, y: 742, meta: { part: '9013', term: 'c' } },
    { id: 'q9013_e', label: '9013 三极管 发射极 e', shortLabel: 'e', module: '分立元件', kind: 'discrete', x: 616, y: 792, meta: { part: '9013', term: 'e' } }
  );
  DISCRETE_PARTS.forEach((part, idx) => {
    const x = 656 + idx * 44;
    list.push(
      {
        id: `${part.id}_t`,
        label: `分立元件 ${part.label} 上端`,
        shortLabel: `${part.label}+`,
        module: '分立元件',
        kind: 'discrete',
        x,
        y: 742,
        meta: { part: part.id, side: 'top' },
      },
      {
        id: `${part.id}_b`,
        label: `分立元件 ${part.label} 下端`,
        shortLabel: `${part.label}-`,
        module: '分立元件',
        kind: 'discrete',
        x,
        y: 792,
        meta: { part: part.id, side: 'bot' },
      }
    );
  });

  // 4 SPDT Switches
  SPDT_X_CENTERS.forEach((cx, idx) => {
    const jx = cx - 14;
    list.push(
      {
        id: `spdt_${idx + 1}_a`,
        label: `单刀双掷开关 S${idx + 1} 上触点`,
        shortLabel: `S${idx + 1}A`,
        module: '单刀双掷开关',
        kind: 'spdt',
        x: jx,
        y: 742,
        meta: { idx, term: 'a' },
      },
      {
        id: `spdt_${idx + 1}_com`,
        label: `单刀双掷开关 S${idx + 1} 公共端`,
        shortLabel: `S${idx + 1}C`,
        module: '单刀双掷开关',
        kind: 'spdt',
        x: jx,
        y: 767,
        meta: { idx, term: 'com' },
      },
      {
        id: `spdt_${idx + 1}_b`,
        label: `单刀双掷开关 S${idx + 1} 下触点`,
        shortLabel: `S${idx + 1}B`,
        module: '单刀双掷开关',
        kind: 'spdt',
        x: jx,
        y: 792,
        meta: { idx, term: 'b' },
      }
    );
  });

  // 9. Potentiometers (1K, 4.7K, 100K)
  POT_DEFS.forEach((pot, idx) => {
    const jx = pot.cx + 44;
    list.push(
      { id: `${pot.id}_t`, label: `电位器 ${pot.label} 上端`, shortLabel: 'T', module: '电位器组', kind: 'pot', x: jx, y: 882, meta: { idx, term: 't' } },
      { id: `${pot.id}_w`, label: `电位器 ${pot.label} 滑动端`, shortLabel: 'W', module: '电位器组', kind: 'pot', x: jx, y: 912, meta: { idx, term: 'w' } },
      { id: `${pot.id}_b`, label: `电位器 ${pot.label} 下端`, shortLabel: 'B', module: '电位器组', kind: 'pot', x: jx, y: 942, meta: { idx, term: 'b' } }
    );
  });

  // 10. DC Buzzer
  list.push(
    { id: 'buzzer_pos', label: '直流蜂鸣器 + (高电平响)', shortLabel: '+', module: '直流蜂鸣器', kind: 'buzzer_pos', x: 544, y: 892 },
    { id: 'buzzer_neg', label: '直流蜂鸣器 - (接地端)', shortLabel: '-', module: '直流蜂鸣器', kind: 'buzzer_neg', x: 544, y: 928 }
  );

  // 11. Logic Probe
  list.push({
    id: 'probe_in',
    label: '逻辑笔 IN 输入孔',
    shortLabel: 'IN',
    module: '逻辑笔',
    kind: 'probe',
    x: 656,
    y: 936,
  });

  // 12. 12 Logic Level Switches (K11 down to K0)
  for (let pos = 0; pos < 12; pos++) {
    const kNum = 11 - pos;
    const x = 768 + pos * 35.5;
    list.push({
      id: `sw_K${kNum}`,
      label: `逻辑电平开关 K${kNum}`,
      shortLabel: `K${kNum}`,
      module: '逻辑电平开关',
      kind: 'switch',
      x,
      y: 868,
      meta: { index: kNum },
    });
  }

  // 13. 2 Single Pulse Buttons
  list.push(
    { id: 'pulse1_pos', label: '单脉冲1 正脉冲 ┌┐ (常态0 按下变1)', shortLabel: 'P1+', module: '单脉冲', kind: 'pulse_pos', x: 1206, y: 868, meta: { index: 0 } },
    { id: 'pulse1_neg', label: '单脉冲1 负脉冲 ┐┌ (常态1 按下变0)', shortLabel: 'P1-', module: '单脉冲', kind: 'pulse_neg', x: 1230, y: 868, meta: { index: 0 } },
    { id: 'pulse2_pos', label: '单脉冲2 正脉冲 ┌┐ (常态0 按下变1)', shortLabel: 'P2+', module: '单脉冲', kind: 'pulse_pos', x: 1258, y: 868, meta: { index: 1 } },
    { id: 'pulse2_neg', label: '单脉冲2 负脉冲 ┐┌ (常态1 按下变0)', shortLabel: 'P2-', module: '单脉冲', kind: 'pulse_neg', x: 1282, y: 868, meta: { index: 1 } }
  );

  // 14. BCD Thumbwheel Switches (Z, Y, X)
  // Left-to-right cols: Z (idx 2), Y (idx 1), X (idx 0); rows top-to-bottom: bit 3..0
  const bcdCols = [
    { name: 'Z', thumbIdx: 2, x: 1326 },
    { name: 'Y', thumbIdx: 1, x: 1368 },
    { name: 'X', thumbIdx: 0, x: 1410 },
  ];
  bcdCols.forEach(({ name, thumbIdx, x }) => {
    for (let bit = 3; bit >= 0; bit--) {
      const row = 3 - bit;
      list.push({
        id: `bcd_${name}${bit}`,
        label: `拨码开关 ${name}${bit} (${1 << bit}位)`,
        shortLabel: `${name}${bit}`,
        module: '拨码开关',
        kind: 'bcd',
        x,
        y: 866 + row * 28,
        meta: { thumbIdx, bit },
      });
    }
  });

  return list;
}

export const ALL_JACKS: JackDef[] = buildAllJacks();
export const JACK_MAP: Record<string, JackDef> = Object.fromEntries(ALL_JACKS.map((j) => [j.id, j]));
export const SOCKET_MAP: Record<string, SocketDef> = Object.fromEntries(SOCKETS.map((s) => [s.id, s]));
