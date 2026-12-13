import type { ChipId, ExperimentTask } from '../types/lab';

export const BASE_SOCKETS: Record<string, ChipId | null> = {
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

export const EXPERIMENT_TASKS: ExperimentTask[] = [
  {
    id: 'exp1_nand_gate',
    expNum: '实验一 (1)',
    title: '74LS20 四输入与非门及门控测试',
    subtitle: '熟悉 DIP14 芯片引脚、多余输入端处理与门控规律',
    chipsNeeded: ['74LS20'],
    description:
      '使用 74LS20 的一个 4 输入与非门完成表 1-1 逻辑功能测试：A=K2、B=K1、C=K0，多余端 1D(5脚) 接 +5V，输出 1Y(6脚) 接 L0。',
    steps: [
      '先接芯片电源：U_T2(74LS20) 的 14 脚接 +5V，7 脚接 GND。',
      '多余输入端不可悬空：第 5 脚 (1D) 接 +5V（第 3 脚 NC 为空脚）。',
      'K2→1(1A)、K1→2(1B)、K0→4(1C)，输出 6(1Y)→L0。',
      '拨动 K2/K1/K0 观察 L0：仅当 111 时 L0 灭(0)，其余全亮(1)。',
    ],
    truthHint: 'Y = !(A·B·C·1)；也可将 1(1A) 改接 1KHz、2(1B) 接 K0 用示波器做动态门控测试。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T2_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_T2_p5', to: 'vcc_t1', color: '#ef4444' },
      { from: 'sw_K2', to: 'U_T2_p1', color: '#3b82f6' },
      { from: 'sw_K1', to: 'U_T2_p2', color: '#10b981' },
      { from: 'sw_K0', to: 'U_T2_p4', color: '#f59e0b' },
      { from: 'U_T2_p6', to: 'led_L0', color: '#a855f7' },
    ],
    verify: ({ setSwitch, readJack }) => {
      const details: string[] = [];
      let passed = true;
      for (const [a, b, c] of [
        [1, 1, 1],
        [1, 0, 1],
        [0, 1, 0],
        [0, 0, 0],
        [1, 1, 0],
      ] as const) {
        setSwitch(2, a);
        setSwitch(1, b);
        setSwitch(0, c);
        const y = readJack('led_L0');
        const expected = a & b & c ? 0 : 1;
        const ok = y === expected;
        if (!ok) passed = false;
        details.push(`ABC=${a}${b}${c} → 实测 Y=${y}, 理论 ${expected} ${ok ? '✓' : '✗'}`);
      }
      return {
        passed,
        summary: passed ? '表 1-1 与非门逻辑功能全部通过！' : '输出与真值表不符，请检查电源和多余输入端。',
        details,
      };
    },
  },
  {
    id: 'exp1_aoi_74ls51',
    expNum: '实验一 (2)',
    title: '74LS51 与或非门实现 Z = !(AB + C)',
    subtitle: '掌握 2-2 / 3-3 与或非门引脚与多余端接法',
    chipsNeeded: ['74LS51'],
    description:
      '用 U_T4(74LS51) 门2（2-2与或非）实现 Z = !(A·B + C)：A=K2、B=K1、C=K0，将 2D(5脚) 接 +5V 使 C·1 = C，输出 2Y(6脚) 接 L0。',
    steps: [
      'U_T4(74LS51) 14 脚接 +5V，7 脚接 GND。',
      'K2→2(2A)，K1→3(2B)，K0→4(2C)，+5V→5(2D)。',
      '输出 6(2Y)→L0，对照表 1-2 验证输出。',
    ],
    truthHint: 'Z = !(A·B + C)：仅 ABC=000 或 010 或 100 时输出 1，其余为 0。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T4_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T4_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_T4_p5', to: 'vcc_t1', color: '#ef4444' },
      { from: 'sw_K2', to: 'U_T4_p2', color: '#3b82f6' },
      { from: 'sw_K1', to: 'U_T4_p3', color: '#10b981' },
      { from: 'sw_K0', to: 'U_T4_p4', color: '#f59e0b' },
      { from: 'U_T4_p6', to: 'led_L0', color: '#a855f7' },
    ],
    verify: ({ setSwitch, readJack }) => {
      const details: string[] = [];
      let passed = true;
      for (const [a, b, c] of [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
        [0, 1, 1],
        [1, 1, 0],
      ] as const) {
        setSwitch(2, a);
        setSwitch(1, b);
        setSwitch(0, c);
        const z = readJack('led_L0');
        const expected = (a & b) | c ? 0 : 1;
        const ok = z === expected;
        if (!ok) passed = false;
        details.push(`ABC=${a}${b}${c} → Z=${z} (理论 ${expected}) ${ok ? '✓' : '✗'}`);
      }
      return {
        passed,
        summary: passed ? '74LS51 与或非功能验证通过！' : '输出不匹配，请检查 2D(5脚) 是否接高电平。',
        details,
      };
    },
  },
  {
    id: 'exp2_parity_nand',
    expNum: '实验二 1(2)',
    title: '纯与非门两位奇偶校验（4 门方案）',
    subtitle: '仅用一片 74LS00 实现 Y = A ⊕ B',
    examFocus: true,
    chipsNeeded: ['74LS00'],
    description:
      '利用中间变量 N1=!(AB)、N2=!(A·N1)、N3=!(B·N1)、Y=!(N2·N3)，仅用 U_T1(74LS00) 的 4 个 2 输入与非门实现偶校验位输出。',
    steps: [
      'U_T1(74LS00)：14 脚接 +5V，7 脚接 GND。',
      '输入 A=K1，B=K0，输出 Y=L0。',
      '门1(N1)：K1→1，K0→2，输出 3→5 和 10。',
      '门2(N2)：K1→4，3→5，输出 6→12。',
      '门3(N3)：K0→9，3→10，输出 8→13。',
      '门4(Y)：6→12，8→13，输出 11→L0。',
    ],
    truthHint: '表 2-1：AB=00→0，01→1，10→1，11→0（A≠B 时亮）。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'sw_K1', to: 'U_T1_p1', color: '#3b82f6' },
      { from: 'sw_K0', to: 'U_T1_p2', color: '#10b981' },
      { from: 'sw_K1', to: 'U_T1_p4', color: '#3b82f6' },
      { from: 'U_T1_p3', to: 'U_T1_p5', color: '#f59e0b' },
      { from: 'sw_K0', to: 'U_T1_p9', color: '#10b981' },
      { from: 'U_T1_p3', to: 'U_T1_p10', color: '#f59e0b' },
      { from: 'U_T1_p6', to: 'U_T1_p12', color: '#06b6d4' },
      { from: 'U_T1_p8', to: 'U_T1_p13', color: '#06b6d4' },
      { from: 'U_T1_p11', to: 'led_L0', color: '#a855f7' },
    ],
    verify: ({ setSwitch, readJack }) => {
      const details: string[] = [];
      let passed = true;
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ] as const) {
        setSwitch(1, a);
        setSwitch(0, b);
        const y = readJack('led_L0');
        const expected = a ^ b;
        const ok = y === expected;
        if (!ok) passed = false;
        details.push(`AB=${a}${b} → Y=${y} (理论 ${expected}) ${ok ? '✓' : '✗'}`);
      }
      return {
        passed,
        summary: passed ? '两位奇偶校验（纯与非门）真值表全部通过！' : '输出与异或真值表不一致。',
        details,
      };
    },
  },
  {
    id: 'exp2_password_lock',
    expNum: '实验二 3',
    title: '数字密码锁（密码 1111，最少与非门）',
    subtitle: '74LS20 + 74LS00 实现开锁 F 与报警 Alarm',
    examFocus: true,
    chipsNeeded: ['74LS20', '74LS00'],
    description:
      '密码输入 A=K3、B=K2、C=K1、D=K0，开锁控制 E=K4；开锁输出 F=L0（绿灯），报警输出 Alarm=L8（红灯）。E=0 时两灯全灭；E=1 且 ABCD=1111 时 F=1；密码错误则 Alarm=1。',
    steps: [
      'U_T2(74LS20) 与 U_T1(74LS00) 各自 14 脚接 +5V，7 脚接 GND。',
      '74LS20 门1：K3→1, K2→2, K1→4, K0→5，输出 6 为 X=!(ABCD)。',
      '74LS20 门2：K4(E)→9, X(6)→10, 12/13→+5V，输出 8 为 !(E·X)。',
      '74LS00 门1 反相 X：U_T2_6→1,2，输出 3 为 !X=ABCD。',
      '74LS00 门2：!X(3)→4, K4(E)→5，输出 6 再经门3(9,10→8)反相送 L0(F)。',
      '74LS00 门4 反相 !(E·X)：U_T2_8→12,13，输出 11 送 L8(Alarm)。',
    ],
    truthHint: 'F = ABCD·E，Alarm = E·!(ABCD)；多余输入端 74LS20 的 12/13 脚接 +5V。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T2_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },
      // 74LS20 Gate 1: X = !(ABCD)
      { from: 'sw_K3', to: 'U_T2_p1', color: '#3b82f6' },
      { from: 'sw_K2', to: 'U_T2_p2', color: '#3b82f6' },
      { from: 'sw_K1', to: 'U_T2_p4', color: '#3b82f6' },
      { from: 'sw_K0', to: 'U_T2_p5', color: '#3b82f6' },
      // 74LS20 Gate 2: !(E*X)
      { from: 'sw_K4', to: 'U_T2_p9', color: '#f59e0b' },
      { from: 'U_T2_p6', to: 'U_T2_p10', color: '#06b6d4' },
      { from: 'U_T2_p12', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p13', to: 'vcc_t1', color: '#ef4444' },
      // 74LS00 Gate 1: !X
      { from: 'U_T2_p6', to: 'U_T1_p1', color: '#06b6d4' },
      { from: 'U_T2_p6', to: 'U_T1_p2', color: '#06b6d4' },
      // 74LS00 Gate 2: !(!X * E)
      { from: 'U_T1_p3', to: 'U_T1_p4', color: '#10b981' },
      { from: 'sw_K4', to: 'U_T1_p5', color: '#f59e0b' },
      // 74LS00 Gate 3: F = !(!( !X * E )) -> L0
      { from: 'U_T1_p6', to: 'U_T1_p9', color: '#10b981' },
      { from: 'U_T1_p6', to: 'U_T1_p10', color: '#10b981' },
      { from: 'U_T1_p8', to: 'led_L0', color: '#22c55e' },
      // 74LS00 Gate 4: Alarm -> L8
      { from: 'U_T2_p8', to: 'U_T1_p12', color: '#ec4899' },
      { from: 'U_T2_p8', to: 'U_T1_p13', color: '#ec4899' },
      { from: 'U_T1_p11', to: 'led_L8', color: '#ef4444' },
    ],
    verify: ({ setSwitch, readJack }) => {
      const cases = [
        { abcd: [1, 1, 1, 1], e: 1, f: 1, al: 0 },
        { abcd: [1, 1, 1, 0], e: 1, f: 0, al: 1 },
        { abcd: [1, 0, 1, 1], e: 1, f: 0, al: 1 },
        { abcd: [0, 0, 0, 0], e: 1, f: 0, al: 1 },
        { abcd: [1, 1, 1, 1], e: 0, f: 0, al: 0 },
        { abcd: [0, 1, 1, 0], e: 0, f: 0, al: 0 },
      ] as const;
      const details: string[] = [];
      let passed = true;
      for (const c of cases) {
        setSwitch(3, c.abcd[0]);
        setSwitch(2, c.abcd[1]);
        setSwitch(1, c.abcd[2]);
        setSwitch(0, c.abcd[3]);
        setSwitch(4, c.e);
        const f = readJack('led_L0');
        const al = readJack('led_L8');
        const ok = f === c.f && al === c.al;
        if (!ok) passed = false;
        details.push(`ABCD=${c.abcd.join('')} E=${c.e} → F=${f}, Alarm=${al} ${ok ? '✓' : '✗'}`);
      }
      return {
        passed,
        summary: passed ? '数字密码锁（密码 1111）全部测试通过！' : 'F 或 Alarm 输出不符，请排查连线。',
        details,
      };
    },
  },
  {
    id: 'exp2_voter_3',
    expNum: '实验二 5',
    title: '三人表决电路（74LS00 + 74LS20）',
    subtitle: 'F = AB + BC + AC，少数服从多数',
    chipsNeeded: ['74LS00', '74LS20'],
    description:
      '输入 A=K2、B=K1、C=K0，表决结果 F=L0。用 74LS00 产生 P=!(AB)、Q=!(BC)、R=!(AC)，再用 74LS20 作三输入与非（第4端接+5V）得到 F。',
    steps: [
      'U_T1(74LS00) 和 U_T2(74LS20) 接好 14(+5V) 和 7(GND)。',
      '74LS00 产生 P=!(AB)(3脚)、Q=!(BC)(6脚)、R=!(AC)(8脚)。',
      '3、6、8 脚接入 U_T2(74LS20) 的 1、2、4 脚，第 5 脚接 +5V。',
      '74LS20 输出 6 脚接 L0。',
    ],
    truthHint: '当 A、B、C 中有 2 个或 3 个为 1 时，F=1(L0亮)。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_T2_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'sw_K2', to: 'U_T1_p1', color: '#3b82f6' },
      { from: 'sw_K1', to: 'U_T1_p2', color: '#10b981' },
      { from: 'sw_K1', to: 'U_T1_p4', color: '#10b981' },
      { from: 'sw_K0', to: 'U_T1_p5', color: '#f59e0b' },
      { from: 'sw_K2', to: 'U_T1_p9', color: '#3b82f6' },
      { from: 'sw_K0', to: 'U_T1_p10', color: '#f59e0b' },
      { from: 'U_T1_p3', to: 'U_T2_p1', color: '#06b6d4' },
      { from: 'U_T1_p6', to: 'U_T2_p2', color: '#06b6d4' },
      { from: 'U_T1_p8', to: 'U_T2_p4', color: '#06b6d4' },
      { from: 'U_T2_p5', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p6', to: 'led_L0', color: '#a855f7' },
    ],
    verify: ({ setSwitch, readJack }) => {
      const details: string[] = [];
      let passed = true;
      for (let i = 0; i < 8; i++) {
        const a = ((i >> 2) & 1) as 0 | 1;
        const b = ((i >> 1) & 1) as 0 | 1;
        const c = (i & 1) as 0 | 1;
        setSwitch(2, a);
        setSwitch(1, b);
        setSwitch(0, c);
        const f = readJack('led_L0');
        const expected = a + b + c >= 2 ? 1 : 0;
        const ok = f === expected;
        if (!ok) passed = false;
        details.push(`ABC=${a}${b}${c} → F=${f} (理论 ${expected}) ${ok ? '✓' : '✗'}`);
      }
      return {
        passed,
        summary: passed ? '三人表决电路 8 组状态全部通过！' : '存在状态不匹配，请检查连线。',
        details,
      };
    },
  },
  {
    id: 'exp3_div2_scope',
    expNum: '实验三 2/3',
    title: 'D/JK 触发器二分频与示波器波形观察',
    subtitle: '74LS74 与 74LS114 在 1KHz 下的二分频及相位对比',
    chipsNeeded: ['74LS74', '74LS114'],
    description:
      'U_B1(74LS74) 接成 Q̄→D 上升沿二分频，U_B2(74LS114) 接成 J=K=1 下降沿二分频；输入接 1KHz 时钟源，可用 UNI-T UTD7102C 示波器观察 CP 与 Q 的 500Hz 相位关系。',
    steps: [
      'U_B1(74LS74) 和 U_B2(74LS114) 接 14(+5V)、7(GND)。',
      '74LS74：1SD̄(4)、1RD̄(1) 接 +5V，1Q̄(6) 接 1D(2)，1CP(3) 接 1KHz，1Q(5) 接 L0。',
      '74LS114：1J(3)、1K(2)、1SD̄(4)、RD̄(1) 全接 +5V，CP(13) 接 1KHz，1Q(5) 接 L1。',
      '打开右上/底部示波器，将 CH1 接 1K，CH2 接 U_B1_p5，点击 AUTO 观察分频波形。',
    ],
    truthHint: '74LS74 为上升沿触发，74LS114 为下降沿触发，两路输出均为 500Hz 方波但相位差半个周期。',
    recommendedSockets: { ...BASE_SOCKETS },
    scopeSuggestion: {
      ch1: 'clk_1K',
      ch2: 'U_B1_p5',
      timebaseNsPerDiv: 500_000, // 500us/div
    },
    presetWires: [
      { from: 'U_B1_p14', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B1_p7', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B1_p1', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B1_p4', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B1_p6', to: 'U_B1_p2', color: '#06b6d4' },
      { from: 'clk_1K', to: 'U_B1_p3', color: '#f59e0b' },
      { from: 'U_B1_p5', to: 'led_L0', color: '#22c55e' },

      { from: 'U_B2_p14', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B2_p7', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B2_p1', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B2_p4', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B2_p3', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B2_p2', to: 'vcc_b1', color: '#ef4444' },
      { from: 'clk_1K', to: 'U_B2_p13', color: '#f59e0b' },
      { from: 'U_B2_p5', to: 'led_L1', color: '#3b82f6' },
    ],
  },
  {
    id: 'exp3_quiz_buzzer',
    expNum: '实验三 5',
    title: '四人抢答器（74LS74 + 74LS20 + 蜂鸣器）',
    subtitle: '先按锁存并封锁时钟与蜂鸣提示，主持人开关复位',
    chipsNeeded: ['74LS74', '74LS20', '74LS00'],
    description:
      'K3~K0 代表 A/B/C/D 四位选手抢答开关，K4 为主持人复位(0复位，1允许抢答)。无人抢答时 1KHz 持续驱动触发器；一旦某位拨至 1，对应指示灯 L3~L0 点亮、直流蜂鸣器报警，同时 74LS20+74LS00 封锁后续脉冲使其他选手按键无效。',
    steps: [
      '装入两片 74LS74（U_B1 负责 A/B，U_T5 负责 C/D）以及 U_T2(74LS20)、U_T1(74LS00)。',
      '四路 SD̄ 均接 +5V，四路 RD̄ 并联接 K4（主持人复位端）。',
      'K3/K2/K1/K0 分别接 4 路 D 输入，Q1~Q4 分别接 L3~L0。',
      '4 路反相输出 Q̄1~Q̄4 接 74LS20(1,2,4,5)→6 脚；6 脚接直流蜂鸣器(+)（蜂鸣器(-)接地），并经 74LS00 门1反相去控制门2(与 1KHz 相与非)送入 4 个 CP 端。',
    ],
    truthHint: '先将 K4 拨至 0 清零再拨回 1 开始；任一选手拨 1 后即锁死，需将 K4 拨 0 复位下一轮。',
    recommendedSockets: {
      ...BASE_SOCKETS,
      U_T5: '74LS74',
    },
    presetInputs: {
      switches: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    },
    presetWires: [
      // Power
      { from: 'U_B1_p14', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B1_p7', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_T5_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T5_p7', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T2_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },

      // SD = 1, RD = K4
      { from: 'U_B1_p4', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B1_p10', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_T5_p4', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T5_p10', to: 'vcc_t1', color: '#ef4444' },
      { from: 'sw_K4', to: 'U_B1_p1', color: '#f59e0b' },
      { from: 'sw_K4', to: 'U_B1_p13', color: '#f59e0b' },
      { from: 'sw_K4', to: 'U_T5_p1', color: '#f59e0b' },
      { from: 'sw_K4', to: 'U_T5_p13', color: '#f59e0b' },

      // D inputs & LEDs
      { from: 'sw_K3', to: 'U_B1_p2', color: '#3b82f6' },
      { from: 'sw_K2', to: 'U_B1_p12', color: '#10b981' },
      { from: 'sw_K1', to: 'U_T5_p2', color: '#06b6d4' },
      { from: 'sw_K0', to: 'U_T5_p12', color: '#8b5cf6' },
      { from: 'U_B1_p5', to: 'led_L3', color: '#22c55e' },
      { from: 'U_B1_p9', to: 'led_L2', color: '#22c55e' },
      { from: 'U_T5_p5', to: 'led_L1', color: '#22c55e' },
      { from: 'U_T5_p9', to: 'led_L0', color: '#22c55e' },

      // Qn -> 74LS20(1,2,4,5) -> 6
      { from: 'U_B1_p6', to: 'U_T2_p1', color: '#ec4899' },
      { from: 'U_B1_p8', to: 'U_T2_p2', color: '#ec4899' },
      { from: 'U_T5_p6', to: 'U_T2_p4', color: '#ec4899' },
      { from: 'U_T5_p8', to: 'U_T2_p5', color: '#ec4899' },

      // Buzzer
      { from: 'U_T2_p6', to: 'buzzer_pos', color: '#ef4444' },
      { from: 'buzzer_neg', to: 'gnd_b1', color: '#1f2937' },

      // Gate clock: 74LS20(6) -> inv(74LS00 gate1) -> 74LS00 gate2 with 100HZ -> CPs
      { from: 'U_T2_p6', to: 'U_T1_p1', color: '#f97316' },
      { from: 'U_T2_p6', to: 'U_T1_p2', color: '#f97316' },
      { from: 'U_T1_p3', to: 'U_T1_p4', color: '#f97316' },
      { from: 'clk_100HZ', to: 'U_T1_p5', color: '#eab308' },
      { from: 'U_T1_p6', to: 'U_B1_p3', color: '#eab308' },
      { from: 'U_T1_p6', to: 'U_B1_p11', color: '#eab308' },
      { from: 'U_T1_p6', to: 'U_T5_p3', color: '#eab308' },
      { from: 'U_T1_p6', to: 'U_T5_p11', color: '#eab308' },
    ],
    verify: ({ setSwitch, tickClockSteps, readJack, snapshot }) => {
      // Reset round
      setSwitch(4, 0);
      setSwitch(3, 0);
      setSwitch(2, 0);
      setSwitch(1, 0);
      setSwitch(0, 0);
      setSwitch(4, 1);
      tickClockSteps(2, 100);
      const idleL2 = readJack('led_L2');
      // Player B (K2) presses
      setSwitch(2, 1);
      tickClockSteps(2, 100);
      const afterBL2 = readJack('led_L2');
      const buzz = snapshot().buzzerOn;
      // Player A (K3) tries to steal
      setSwitch(3, 1);
      tickClockSteps(2, 100);
      const afterAL3 = readJack('led_L3');
      const passed = idleL2 === 0 && afterBL2 === 1 && buzz && afterAL3 === 0;
      return {
        passed,
        summary: passed ? '四人抢答器抢先锁存与封锁功能通过！' : '抢答锁存或时钟封锁异常，请检查连线。',
        details: [
          `无人抢答 L2=${idleL2} (应为0)`,
          `B抢答后 L2=${afterBL2}, 蜂鸣器=${buzz ? '响' : '静'}`,
          `封锁后 A再按 L3=${afterAL3} (应被封锁保持0)`,
        ],
      };
    },
  },
  {
    id: 'exp4_160_mod7_load',
    expNum: '实验四 2(2)',
    title: '74LS160 同步置数法实现七进制 (0～6)',
    subtitle: '写 S6=0110，LD̄ = !(Q2·Q1)，无毛刺切换',
    examFocus: true,
    chipsNeeded: ['74LS160', '74LS00'],
    description:
      '74LS160 同步置数法实现七进制：D3~D0 全部接地(0000)，EP=ET=RD̄=1，Q2(12) 与 Q1(13) 经 74LS00 与非后反馈至 LD̄(9)。计到 0110 时下一个上升沿置入 0000，数码管 LED1 循环显示 0～6。',
    steps: [
      'U_T6(74LS160)：16 脚接 +5V，8 脚接 GND；U_T1(74LS00)：14(+5V)，7(GND)。',
      'RD̄(1)、EP(7)、ET(10) 接 +5V；D0~D3(3~6) 接 GND。',
      'Q2(12)、Q1(13) 接 74LS00 的 1、2 脚，输出 3 脚接 74LS160 的 LD̄(9)。',
      'CP(2) 接单脉冲1正脉冲（或 1HZ），Q3~Q0(11~14) 接数码管 LED1 的 D1~A1 及 L3~L0。',
    ],
    truthHint: '同步置数写 SN-1=S6(0110)，0111 状态完全不出现，无毛刺。',
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_T6_p16', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p8', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },

      { from: 'U_T6_p1', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p7', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p10', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p3', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T6_p4', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T6_p5', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T6_p6', to: 'gnd_t2', color: '#1f2937' },

      { from: 'U_T6_p12', to: 'U_T1_p1', color: '#3b82f6' },
      { from: 'U_T6_p13', to: 'U_T1_p2', color: '#3b82f6' },
      { from: 'U_T1_p3', to: 'U_T6_p9', color: '#06b6d4' },
      { from: 'pulse1_pos', to: 'U_T6_p2', color: '#f59e0b' },

      { from: 'U_T6_p11', to: 'seg_d1_D', color: '#a855f7' },
      { from: 'U_T6_p12', to: 'seg_d1_C', color: '#a855f7' },
      { from: 'U_T6_p13', to: 'seg_d1_B', color: '#a855f7' },
      { from: 'U_T6_p14', to: 'seg_d1_A', color: '#a855f7' },
      { from: 'U_T6_p11', to: 'led_L3', color: '#22c55e' },
      { from: 'U_T6_p12', to: 'led_L2', color: '#22c55e' },
      { from: 'U_T6_p13', to: 'led_L1', color: '#22c55e' },
      { from: 'U_T6_p14', to: 'led_L0', color: '#22c55e' },
    ],
    verify: ({ pressPulse, readDigit }) => {
      const seq: string[] = [];
      for (let i = 0; i < 8; i++) {
        seq.push(readDigit(1));
        pressPulse(0);
      }
      // Check that consecutive digits form mod-7 cycle 0->1->2->3->4->5->6->0
      let ok = true;
      for (let i = 0; i < seq.length - 1; i++) {
        const cur = Number(seq[i]);
        const nxt = Number(seq[i + 1]);
        if (Number.isNaN(cur) || Number.isNaN(nxt) || (cur + 1) % 7 !== nxt) {
          ok = false;
        }
      }
      return {
        passed: ok,
        summary: ok ? '74LS160 同步置数七进制 (0～6循环) 验收通过！' : '计数序列不是七进制，请检查 LD̄ 与 Q2·Q1。',
        details: [`实测脉冲序列：${seq.join(' → ')}`],
      };
    },
  },
  {
    id: 'exp4_160_mod7_reset',
    expNum: '实验四 2(3)',
    title: '74LS160 异步复位法实现七进制（含示波器毛刺）',
    subtitle: '写 S7=0111，RD̄ = !(Q2·Q1·Q0)，示波器可观测清零窄脉冲',
    chipsNeeded: ['74LS160', '74LS20'],
    description:
      '74LS160 异步复位法实现七进制：EP=ET=LD̄=1，Q2、Q1、Q0 经 74LS20 四输入与非门（第4输入接+5V）接回 RD̄(1)。计到 0111 瞬间立即异步清零回 0000，用示波器可在 RD̄ 上观测到几十纳秒的窄复位脉冲！',
    steps: [
      'U_T6(74LS160) 接 16(+5V)/8(GND)，U_T2(74LS20) 接 14(+5V)/7(GND)。',
      '74LS160 的 EP(7)、ET(10)、LD̄(9) 接 +5V。',
      'Q2(12)、Q1(13)、Q0(14) 接 74LS20 的 1、2、4 脚，5 脚接 +5V，输出 6 脚接 RD̄(1)。',
      'CP(2) 接 1KHz（示波器看毛刺）或先用单脉冲验证 0～6。',
    ],
    truthHint: '异步复位写 SN=S7(0111)，在 0111 处存在极短暂的过渡态，示波器 CH2 接 RD̄(1脚) 可看到向下窄尖峰。',
    recommendedSockets: { ...BASE_SOCKETS },
    scopeSuggestion: {
      ch1: 'U_T6_p2',
      ch2: 'U_T6_p1',
      timebaseNsPerDiv: 1_000_000, // 1ms/div
    },
    presetWires: [
      { from: 'U_T6_p16', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p8', to: 'gnd_t2', color: '#1f2937' },
      { from: 'U_T2_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p7', to: 'gnd_t1', color: '#1f2937' },

      { from: 'U_T6_p7', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p9', to: 'vcc_t2', color: '#ef4444' },
      { from: 'U_T6_p10', to: 'vcc_t2', color: '#ef4444' },

      { from: 'U_T6_p12', to: 'U_T2_p1', color: '#3b82f6' },
      { from: 'U_T6_p13', to: 'U_T2_p2', color: '#3b82f6' },
      { from: 'U_T6_p14', to: 'U_T2_p4', color: '#3b82f6' },
      { from: 'U_T2_p5', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T2_p6', to: 'U_T6_p1', color: '#ec4899' },

      { from: 'clk_1K', to: 'U_T6_p2', color: '#f59e0b' },
      { from: 'U_T6_p11', to: 'seg_d1_D', color: '#a855f7' },
      { from: 'U_T6_p12', to: 'seg_d1_C', color: '#a855f7' },
      { from: 'U_T6_p13', to: 'seg_d1_B', color: '#a855f7' },
      { from: 'U_T6_p14', to: 'seg_d1_A', color: '#a855f7' },
    ],
  },
  {
    id: 'exp4_90_mod60',
    expNum: '实验四 3(3)',
    title: '两片 74LS90 实现六十进制计数器（00～59）',
    subtitle: '本次实验验收核心！个位十进制 + 十位六进制 + 9→0进位',
    examFocus: true,
    chipsNeeded: ['74LS90', '74LS90'],
    description:
      '个位 U_B3(74LS90) 接成十进制（Q0→CP1，R0/S9全接GND），个位 Q3(11脚) 接十位 U_B4(74LS90) 的 CP0(14脚) 实现逢十进一（9→0下降沿触发）；十位接成六进制（R0A=Q2, R0B=Q1）。输出接 LED2(十位) 与 LED1(个位)，形成 00～59 循环显示。',
    steps: [
      '特别注意电源引脚！两片 74LS90 都是 5 脚接 +5V，10 脚接 GND（不是 14/7 脚！）。',
      '个位 U_B3：12(Q0)→1(CP1)，2/3/6/7(R0A/R0B/S9A/S9B) 全接 GND，14(CP0) 接 1HZ 或单脉冲。',
      '级联进位：个位 11(Q3) 接十位 U_B4 的 14(CP0)。',
      '十位 U_B4：12(Q0)→1(CP1)，2(R0A)→8(Q2)，3(R0B)→9(Q1)，6/7(S9A/S9B) 接 GND。',
      '数码管显示：个位 Q3/Q2/Q1/Q0(11,8,9,12) 接 LED1 的 D1,C1,B1,A1；十位接 LED2 的 D2,C2,B2,A2。',
    ],
    truthHint: '74LS90 为下降沿触发，必须取 Q3(仅在8、9为1，9→0产生一次下降沿)作十位进位，不能取 Q0！',
    recommendedSockets: { ...BASE_SOCKETS },
    scopeSuggestion: {
      ch1: 'U_B3_p14',
      ch2: 'U_B3_p11',
      timebaseNsPerDiv: 200_000_000, // 200ms/div for 1Hz
    },
    presetWires: [
      // Ones U_B3 (5=VCC, 10=GND)
      { from: 'U_B3_p5', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B3_p10', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p12', to: 'U_B3_p1', color: '#3b82f6' },
      { from: 'U_B3_p2', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p3', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p6', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p7', to: 'gnd_b1', color: '#1f2937' },
      { from: 'clk_1HZ', to: 'U_B3_p14', color: '#f59e0b' },

      // Ones display -> LED1 & L3..L0
      { from: 'U_B3_p11', to: 'seg_d1_D', color: '#a855f7' },
      { from: 'U_B3_p8', to: 'seg_d1_C', color: '#a855f7' },
      { from: 'U_B3_p9', to: 'seg_d1_B', color: '#a855f7' },
      { from: 'U_B3_p12', to: 'seg_d1_A', color: '#a855f7' },
      { from: 'U_B3_p11', to: 'led_L3', color: '#22c55e' },
      { from: 'U_B3_p8', to: 'led_L2', color: '#22c55e' },
      { from: 'U_B3_p9', to: 'led_L1', color: '#22c55e' },
      { from: 'U_B3_p12', to: 'led_L0', color: '#22c55e' },

      // Cascade carry Q3 -> Tens CP0
      { from: 'U_B3_p11', to: 'U_B4_p14', color: '#ec4899' },

      // Tens U_B4 (Mod-6: R0A=Q2, R0B=Q1)
      { from: 'U_B4_p5', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B4_p10', to: 'gnd_b2', color: '#1f2937' },
      { from: 'U_B4_p12', to: 'U_B4_p1', color: '#3b82f6' },
      { from: 'U_B4_p8', to: 'U_B4_p2', color: '#06b6d4' },
      { from: 'U_B4_p9', to: 'U_B4_p3', color: '#06b6d4' },
      { from: 'U_B4_p6', to: 'gnd_b2', color: '#1f2937' },
      { from: 'U_B4_p7', to: 'gnd_b2', color: '#1f2937' },

      // Tens display -> LED2 & L7..L4
      { from: 'U_B4_p11', to: 'seg_d2_D', color: '#a855f7' },
      { from: 'U_B4_p8', to: 'seg_d2_C', color: '#a855f7' },
      { from: 'U_B4_p9', to: 'seg_d2_B', color: '#a855f7' },
      { from: 'U_B4_p12', to: 'seg_d2_A', color: '#a855f7' },
      { from: 'U_B4_p11', to: 'led_L7', color: '#eab308' },
      { from: 'U_B4_p8', to: 'led_L6', color: '#eab308' },
      { from: 'U_B4_p9', to: 'led_L5', color: '#eab308' },
      { from: 'U_B4_p12', to: 'led_L4', color: '#eab308' },
    ],
    verify: ({ tickClockSteps, readDigit }) => {
      // Advance 61 full 1Hz cycles starting from current state and confirm 60-cycle periodicity
      const startVal = Number(`${readDigit(2)}${readDigit(1)}`);
      const samples: string[] = [];
      let allMatch = !Number.isNaN(startVal);
      for (let step = 0; step <= 60; step++) {
        const tens = readDigit(2);
        const ones = readDigit(1);
        const cur = Number(`${tens}${ones}`);
        const expected = (startVal + step) % 60;
        if (cur !== expected) allMatch = false;
        if (step <= 10 || step === 19 || step === 20 || step === 59 || step === 60) {
          samples.push(`${tens}${ones}`);
        }
        if (step < 60) tickClockSteps(1, 1);
      }
      return {
        passed: allMatch,
        summary: allMatch
          ? '六十进制计数器 (00～59 循环) 60 个状态全部验证通过！'
          : '计数周期不是 60 进制，请检查 74LS90 5/10脚电源、Q3→CP0 及十位 R0A=Q2, R0B=Q1。',
        details: [`采样状态：${samples.join(' → ')}`],
      };
    },
  },
  {
    id: 'exp4_47_raw7seg',
    expNum: '实验四 4',
    title: '74LS90 + 74LS47 驱动原始七段数码管 LED7',
    subtitle: '理解带译码(LED1~6)与不带译码共阳极(LED7/8)的接线区别',
    chipsNeeded: ['74LS90', '74LS47'],
    description:
      '实验箱最左侧 LED7/LED8 为不带译码器的共阳极原始七段管。本例用 U_B3(74LS90) 计数，经 U_B6(74LS47) 译码驱动器输出低电平有效段控信号，接到 LED7 的 a1～g1。',
    steps: [
      'U_B3(74LS90) 接 5(+5V)/10(GND)，接成十进制由 1HZ 驱动。',
      'U_B6(74LS47) 接 16(+5V)/8(GND)，LT̄(3)、BĪ/RBŌ(4)、RBĪ(5) 接 +5V。',
      'Q3,Q2,Q1,Q0 分别接 74LS47 的 A3(6),A2(2),A1(1),A0(7)。',
      '74LS47 的 Yā~Yḡ(13,12,11,10,9,15,14) 分别接数码管 LED7 的 a1~g1。',
    ],
    recommendedSockets: { ...BASE_SOCKETS },
    presetWires: [
      { from: 'U_B3_p5', to: 'vcc_b1', color: '#ef4444' },
      { from: 'U_B3_p10', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p12', to: 'U_B3_p1', color: '#3b82f6' },
      { from: 'U_B3_p2', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p3', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p6', to: 'gnd_b1', color: '#1f2937' },
      { from: 'U_B3_p7', to: 'gnd_b1', color: '#1f2937' },
      { from: 'clk_1HZ', to: 'U_B3_p14', color: '#f59e0b' },

      { from: 'U_B6_p16', to: 'vcc_b2', color: '#ef4444' },
      { from: 'U_B6_p8', to: 'gnd_b2', color: '#1f2937' },
      { from: 'U_B6_p3', to: 'vcc_b2', color: '#ef4444' },
      { from: 'U_B6_p4', to: 'vcc_b2', color: '#ef4444' },
      { from: 'U_B6_p5', to: 'vcc_b2', color: '#ef4444' },

      { from: 'U_B3_p11', to: 'U_B6_p6', color: '#a855f7' },
      { from: 'U_B3_p8', to: 'U_B6_p2', color: '#a855f7' },
      { from: 'U_B3_p9', to: 'U_B6_p1', color: '#a855f7' },
      { from: 'U_B3_p12', to: 'U_B6_p7', color: '#a855f7' },

      { from: 'U_B6_p13', to: 'seg_raw_a1', color: '#10b981' },
      { from: 'U_B6_p12', to: 'seg_raw_b1', color: '#10b981' },
      { from: 'U_B6_p11', to: 'seg_raw_c1', color: '#10b981' },
      { from: 'U_B6_p10', to: 'seg_raw_d1', color: '#10b981' },
      { from: 'U_B6_p9', to: 'seg_raw_e1', color: '#10b981' },
      { from: 'U_B6_p15', to: 'seg_raw_f1', color: '#10b981' },
      { from: 'U_B6_p14', to: 'seg_raw_g1', color: '#10b981' },
    ],
  },
  {
    id: 'exp5_freq_meter',
    expNum: '实验五',
    title: '简易数字频率计（1 秒闸门 + 74LS90 级联）',
    subtitle: '74LS73 秒脉冲闸门控制被测信号计数（示例测 10Hz / 100Hz / 1KHz）',
    chipsNeeded: ['74LS73', '74LS00', '74LS90', '74LS90', '74LS90', '74LS90'],
    description:
      '按指导书图 5：用 U_ZIF1(74LS73) 接收触发开关 K0（先拨0再拨1触发一次测量）与 1HZ 时钟产生清零脉冲 Q1 和 1 秒闸门脉冲 Q2；经 74LS00 闸门控制 1KHz 被测信号送入四位十进制级联计数器（U_B3→U_B4→U_T3→U_T4），1 秒后闸门关闭，LED4~LED1 锁定显示频率值 1000（Hz）。',
    steps: [
      '在 U_T3、U_T4 中换插两片 74LS90，共 4 片 74LS90（5脚接+5V，10脚接GND）级联成 4 位十进制计数器。',
      'U_ZIF1(74LS73) 第 4 脚接 +5V，第 11 脚接 GND；两级由 1HZ 驱动，K0 接 1RD̄(2脚)，2Q̄(8)→1J(14)，1Q(12)→2J(7)，1K/2K/2RD̄ 接 +5V。',
      '1Q(12) 清零信号接 4 片 74LS90 的 R0A（R0B 接 +5V）；2Q(9) 秒闸门与 1KHz 经 74LS00 门控送入个位 CP0。',
      '把 K0 拨到 0 再拨到 1，等待 2 秒后观察 LED4~LED1 稳定显示 1000（即 1000 Hz）。',
    ],
    truthHint: '闸门宽度 T = 1s 时，计数器记录的脉冲数即被测信号频率（Hz）。',
    recommendedSockets: {
      ...BASE_SOCKETS,
      U_T3: '74LS90',
      U_T4: '74LS90',
    },
    presetInputs: {
      switches: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    presetWires: [
      // 74LS73 in U_ZIF1 (DIP40: pin4 -> p4, pin11 -> p37, pin14 -> p40, pin12 -> p38, pin13 -> p39, pin8 -> p34, pin9 -> p35, pin10 -> p36)
      { from: 'U_ZIF1_p4', to: 'vcc_z1', color: '#ef4444' },
      { from: 'U_ZIF1_p37', to: 'gnd_z1', color: '#1f2937' },
      { from: 'U_ZIF1_p1', to: 'clk_1HZ', color: '#f59e0b' },
      { from: 'U_ZIF1_p5', to: 'clk_1HZ', color: '#f59e0b' },
      { from: 'sw_K0', to: 'U_ZIF1_p2', color: '#3b82f6' }, // 1RD_n = K0
      { from: 'U_ZIF1_p3', to: 'vcc_z1', color: '#ef4444' }, // 1K = 1
      { from: 'U_ZIF1_p34', to: 'U_ZIF1_p40', color: '#06b6d4' }, // 2Qn -> 1J
      { from: 'U_ZIF1_p6', to: 'vcc_z1', color: '#ef4444' }, // 2RD_n = 1
      { from: 'U_ZIF1_p38', to: 'U_ZIF1_p7', color: '#06b6d4' }, // 1Q -> 2J
      { from: 'U_ZIF1_p36', to: 'vcc_z1', color: '#ef4444' }, // 2K = 1

      // 74LS00 Gate 1: 2Q(p35) & 1KHz -> 3 -> Counter CP0
      { from: 'U_T1_p14', to: 'vcc_t1', color: '#ef4444' },
      { from: 'U_T1_p7', to: 'gnd_t1', color: '#1f2937' },
      { from: 'U_ZIF1_p35', to: 'U_T1_p1', color: '#ec4899' },
      { from: 'clk_1K', to: 'U_T1_p2', color: '#eab308' },
      { from: 'U_T1_p3', to: 'U_B3_p14', color: '#ec4899' },

      // 4 cascaded 74LS90s: U_B3 (ones), U_B4 (tens), U_T3 (hundreds), U_T4 (thousands)
      ...[
        { id: 'U_B3', vcc: 'vcc_b1', gnd: 'gnd_b1', next: 'U_B4', d: 1 },
        { id: 'U_B4', vcc: 'vcc_b1', gnd: 'gnd_b2', next: 'U_T3', d: 2 },
        { id: 'U_T3', vcc: 'vcc_t1', gnd: 'gnd_t1', next: 'U_T4', d: 3 },
        { id: 'U_T4', vcc: 'vcc_t1', gnd: 'gnd_t2', next: null, d: 4 },
      ].flatMap(({ id, vcc, gnd, next, d }) => [
        { from: `${id}_p5`, to: vcc, color: '#ef4444' },
        { from: `${id}_p10`, to: gnd, color: '#1f2937' },
        { from: `${id}_p12`, to: `${id}_p1`, color: '#3b82f6' },
        { from: 'U_ZIF1_p38', to: `${id}_p2`, color: '#06b6d4' }, // R0A = Q1 clear
        { from: `${id}_p3`, to: vcc, color: '#ef4444' }, // R0B = 1
        { from: `${id}_p6`, to: gnd, color: '#1f2937' },
        { from: `${id}_p7`, to: gnd, color: '#1f2937' },
        { from: `${id}_p11`, to: `seg_d${d}_D`, color: '#a855f7' },
        { from: `${id}_p8`, to: `seg_d${d}_C`, color: '#a855f7' },
        { from: `${id}_p9`, to: `seg_d${d}_B`, color: '#a855f7' },
        { from: `${id}_p12`, to: `seg_d${d}_A`, color: '#a855f7' },
        ...(next ? [{ from: `${id}_p11`, to: `${next}_p14`, color: '#10b981' }] : []),
      ]),
    ],
    verify: ({ setSwitch, tickClockSteps, readDigit }) => {
      // K0=0 resets pulse gen, then K0=1 triggers 1s clear + 1s gate at 1kHz
      setSwitch(0, 0);
      tickClockSteps(1, 1);
      setSwitch(0, 1);
      tickClockSteps(1, 1); // Q1=1 clears counters
      tickClockSteps(1, 1); // Q2=1 opens 1s gate, count 1000Hz during this 1s window
      tickClockSteps(1000, 1000); // 1000 cycles of 1kHz while gate open
      tickClockSteps(1, 1); // Q2->0 closes gate
      const val = `${readDigit(4)}${readDigit(3)}${readDigit(2)}${readDigit(1)}`;
      const passed = val === '1000';
      return {
        passed,
        summary: passed
          ? `简易数字频率计实测读数 ${val} Hz（与 1KHz 信号源完全一致）！`
          : `读数为 ${val}（预期 1000），请检查 74LS73 闸门和级联连线。`,
        details: [`LED4~LED1 实测显示：${val}`],
      };
    },
  },
];
