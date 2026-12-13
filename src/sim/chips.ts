import type { Bit, ChipId, ChipInternalState, ChipSpec, LogicLevel } from '../types/lab';

export const CHIP_SPECS: Record<ChipId, ChipSpec> = {
  '74LS00': {
    id: '74LS00',
    name: '四2输入与非门',
    packageSize: 14,
    category: 'gate',
    summary: '4 路独立 2 输入与非门 Y = !(A·B)，7 脚 GND，14 脚 VCC',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1A', dir: 'in', desc: '门1输入A' },
      { pin: 2, name: '1B', dir: 'in', desc: '门1输入B' },
      { pin: 3, name: '1Y', dir: 'out', desc: '门1输出 !(1A·1B)' },
      { pin: 4, name: '2A', dir: 'in', desc: '门2输入A' },
      { pin: 5, name: '2B', dir: 'in', desc: '门2输入B' },
      { pin: 6, name: '2Y', dir: 'out', desc: '门2输出 !(2A·2B)' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '3Y', dir: 'out', desc: '门3输出 !(3A·3B)' },
      { pin: 9, name: '3A', dir: 'in', desc: '门3输入A' },
      { pin: 10, name: '3B', dir: 'in', desc: '门3输入B' },
      { pin: 11, name: '4Y', dir: 'out', desc: '门4输出 !(4A·4B)' },
      { pin: 12, name: '4A', dir: 'in', desc: '门4输入A' },
      { pin: 13, name: '4B', dir: 'in', desc: '门4输入B' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS04': {
    id: '74LS04',
    name: '六反相器',
    packageSize: 14,
    category: 'gate',
    summary: '6 路独立反相器 Y = !A，7 脚 GND，14 脚 VCC',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1A', dir: 'in', desc: '门1输入' },
      { pin: 2, name: '1Y', dir: 'out', desc: '门1输出 !1A' },
      { pin: 3, name: '2A', dir: 'in', desc: '门2输入' },
      { pin: 4, name: '2Y', dir: 'out', desc: '门2输出 !2A' },
      { pin: 5, name: '3A', dir: 'in', desc: '门3输入' },
      { pin: 6, name: '3Y', dir: 'out', desc: '门3输出 !3A' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '4Y', dir: 'out', desc: '门4输出 !4A' },
      { pin: 9, name: '4A', dir: 'in', desc: '门4输入' },
      { pin: 10, name: '5Y', dir: 'out', desc: '门5输出 !5A' },
      { pin: 11, name: '5A', dir: 'in', desc: '门5输入' },
      { pin: 12, name: '6Y', dir: 'out', desc: '门6输出 !6A' },
      { pin: 13, name: '6A', dir: 'in', desc: '门6输入' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS20': {
    id: '74LS20',
    name: '双4输入与非门',
    packageSize: 14,
    category: 'gate',
    summary: '2 路 4 输入与非门 Y = !(A·B·C·D)，3/11 脚悬空 NC，7 GND，14 VCC',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1A', dir: 'in', desc: '门1输入A' },
      { pin: 2, name: '1B', dir: 'in', desc: '门1输入B' },
      { pin: 3, name: 'NC', dir: 'nc', desc: '空脚（内部未连接）' },
      { pin: 4, name: '1C', dir: 'in', desc: '门1输入C' },
      { pin: 5, name: '1D', dir: 'in', desc: '门1输入D' },
      { pin: 6, name: '1Y', dir: 'out', desc: '门1输出 !(1A·1B·1C·1D)' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '2Y', dir: 'out', desc: '门2输出 !(2A·2B·2C·2D)' },
      { pin: 9, name: '2A', dir: 'in', desc: '门2输入A' },
      { pin: 10, name: '2B', dir: 'in', desc: '门2输入B' },
      { pin: 11, name: 'NC', dir: 'nc', desc: '空脚（内部未连接）' },
      { pin: 12, name: '2C', dir: 'in', desc: '门2输入C' },
      { pin: 13, name: '2D', dir: 'in', desc: '门2输入D' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS51': {
    id: '74LS51',
    name: '双2路与或非门',
    packageSize: 14,
    category: 'gate',
    summary: '1Y = !(1A·1B·1C + 1D·1E·1F)（3-3输入），2Y = !(2A·2B + 2C·2D)（2-2输入）',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1A', dir: 'in', desc: '门1组1输入A' },
      { pin: 2, name: '2A', dir: 'in', desc: '门2组1输入A' },
      { pin: 3, name: '2B', dir: 'in', desc: '门2组1输入B' },
      { pin: 4, name: '2C', dir: 'in', desc: '门2组2输入C' },
      { pin: 5, name: '2D', dir: 'in', desc: '门2组2输入D' },
      { pin: 6, name: '2Y', dir: 'out', desc: '门2输出 !(2A·2B + 2C·2D)' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '1Y', dir: 'out', desc: '门1输出 !(1A·1B·1C + 1D·1E·1F)' },
      { pin: 9, name: '1D', dir: 'in', desc: '门1组2输入D' },
      { pin: 10, name: '1E', dir: 'in', desc: '门1组2输入E' },
      { pin: 11, name: '1F', dir: 'in', desc: '门1组2输入F' },
      { pin: 12, name: '1B', dir: 'in', desc: '门1组1输入B' },
      { pin: 13, name: '1C', dir: 'in', desc: '门1组1输入C' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS86': {
    id: '74LS86',
    name: '四2输入异或门',
    packageSize: 14,
    category: 'gate',
    summary: '4 路 2 输入异或门 Y = A ⊕ B，7 脚 GND，14 脚 VCC',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1A', dir: 'in', desc: '门1输入A' },
      { pin: 2, name: '1B', dir: 'in', desc: '门1输入B' },
      { pin: 3, name: '1Y', dir: 'out', desc: '门1输出 1A⊕1B' },
      { pin: 4, name: '2A', dir: 'in', desc: '门2输入A' },
      { pin: 5, name: '2B', dir: 'in', desc: '门2输入B' },
      { pin: 6, name: '2Y', dir: 'out', desc: '门2输出 2A⊕2B' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '3Y', dir: 'out', desc: '门3输出 3A⊕3B' },
      { pin: 9, name: '3A', dir: 'in', desc: '门3输入A' },
      { pin: 10, name: '3B', dir: 'in', desc: '门3输入B' },
      { pin: 11, name: '4Y', dir: 'out', desc: '门4输出 4A⊕4B' },
      { pin: 12, name: '4A', dir: 'in', desc: '门4输入A' },
      { pin: 13, name: '4B', dir: 'in', desc: '门4输入B' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS74': {
    id: '74LS74',
    name: '双上升沿D触发器',
    packageSize: 14,
    category: 'flipflop',
    summary: '2 路正跳变沿触发 D 触发器，带低有效异步置位 SD̄ 与复位 RD̄',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: '1RD̄', dir: 'in', desc: '触发器1异步复位（低电平有效）', activeLow: true },
      { pin: 2, name: '1D', dir: 'in', desc: '触发器1数据输入' },
      { pin: 3, name: '1CP', dir: 'in', desc: '触发器1时钟（上升沿 ↑ 触发）', clockEdge: 'rising' },
      { pin: 4, name: '1SD̄', dir: 'in', desc: '触发器1异步置位（低电平有效）', activeLow: true },
      { pin: 5, name: '1Q', dir: 'out', desc: '触发器1同相输出' },
      { pin: 6, name: '1Q̄', dir: 'out', desc: '触发器1反相输出' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '2Q̄', dir: 'out', desc: '触发器2反相输出' },
      { pin: 9, name: '2Q', dir: 'out', desc: '触发器2同相输出' },
      { pin: 10, name: '2SD̄', dir: 'in', desc: '触发器2异步置位（低电平有效）', activeLow: true },
      { pin: 11, name: '2CP', dir: 'in', desc: '触发器2时钟（上升沿 ↑ 触发）', clockEdge: 'rising' },
      { pin: 12, name: '2D', dir: 'in', desc: '触发器2数据输入' },
      { pin: 13, name: '2RD̄', dir: 'in', desc: '触发器2异步复位（低电平有效）', activeLow: true },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS114': {
    id: '74LS114',
    name: '双下降沿JK触发器(共CP/RD)',
    packageSize: 14,
    category: 'flipflop',
    summary: '2 路负跳变沿 JK 触发器，共用 13 脚 CP(↓) 和 1 脚 RD̄，独立 SD̄',
    vccPin: 14,
    gndPin: 7,
    pins: [
      { pin: 1, name: 'RD̄', dir: 'in', desc: '公共异步清零（低电平有效）', activeLow: true },
      { pin: 2, name: '1K', dir: 'in', desc: '触发器1 K输入' },
      { pin: 3, name: '1J', dir: 'in', desc: '触发器1 J输入' },
      { pin: 4, name: '1SD̄', dir: 'in', desc: '触发器1异步置位（低电平有效）', activeLow: true },
      { pin: 5, name: '1Q', dir: 'out', desc: '触发器1同相输出' },
      { pin: 6, name: '1Q̄', dir: 'out', desc: '触发器1反相输出' },
      { pin: 7, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 8, name: '2Q̄', dir: 'out', desc: '触发器2反相输出' },
      { pin: 9, name: '2Q', dir: 'out', desc: '触发器2同相输出' },
      { pin: 10, name: '2SD̄', dir: 'in', desc: '触发器2异步置位（低电平有效）', activeLow: true },
      { pin: 11, name: '2J', dir: 'in', desc: '触发器2 J输入' },
      { pin: 12, name: '2K', dir: 'in', desc: '触发器2 K输入' },
      { pin: 13, name: 'CP', dir: 'in', desc: '公共时钟（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 14, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS112': {
    id: '74LS112',
    name: '双下降沿JK触发器(独立CP)',
    packageSize: 16,
    category: 'flipflop',
    summary: '2 路独立时钟下降沿 JK 触发器，8 GND，16 VCC',
    vccPin: 16,
    gndPin: 8,
    pins: [
      { pin: 1, name: '1CP', dir: 'in', desc: '触发器1时钟（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 2, name: '1K', dir: 'in', desc: '触发器1 K输入' },
      { pin: 3, name: '1J', dir: 'in', desc: '触发器1 J输入' },
      { pin: 4, name: '1SD̄', dir: 'in', desc: '触发器1异步置位（低电平有效）', activeLow: true },
      { pin: 5, name: '1Q', dir: 'out', desc: '触发器1同相输出' },
      { pin: 6, name: '1Q̄', dir: 'out', desc: '触发器1反相输出' },
      { pin: 7, name: '2Q̄', dir: 'out', desc: '触发器2反相输出' },
      { pin: 8, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 9, name: '2Q', dir: 'out', desc: '触发器2同相输出' },
      { pin: 10, name: '2SD̄', dir: 'in', desc: '触发器2异步置位（低电平有效）', activeLow: true },
      { pin: 11, name: '2J', dir: 'in', desc: '触发器2 J输入' },
      { pin: 12, name: '2K', dir: 'in', desc: '触发器2 K输入' },
      { pin: 13, name: '2CP', dir: 'in', desc: '触发器2时钟（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 14, name: '2RD̄', dir: 'in', desc: '触发器2异步清零（低电平有效）', activeLow: true },
      { pin: 15, name: '1RD̄', dir: 'in', desc: '触发器1异步清零（低电平有效）', activeLow: true },
      { pin: 16, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS73': {
    id: '74LS73',
    name: '双下降沿JK触发器(4VCC/11GND)',
    packageSize: 14,
    category: 'flipflop',
    summary: '注意非标准电源引脚！4 脚 VCC，11 脚 GND；独立 CP(↓) 与 RD̄',
    vccPin: 4,
    gndPin: 11,
    pins: [
      { pin: 1, name: '1CP', dir: 'in', desc: '触发器1时钟（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 2, name: '1RD̄', dir: 'in', desc: '触发器1异步清零（低电平有效）', activeLow: true },
      { pin: 3, name: '1K', dir: 'in', desc: '触发器1 K输入' },
      { pin: 4, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V) —— 注意在第4脚！' },
      { pin: 5, name: '2CP', dir: 'in', desc: '触发器2时钟（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 6, name: '2RD̄', dir: 'in', desc: '触发器2异步清零（低电平有效）', activeLow: true },
      { pin: 7, name: '2J', dir: 'in', desc: '触发器2 J输入' },
      { pin: 8, name: '2Q̄', dir: 'out', desc: '触发器2反相输出' },
      { pin: 9, name: '2Q', dir: 'out', desc: '触发器2同相输出' },
      { pin: 10, name: '2K', dir: 'in', desc: '触发器2 K输入' },
      { pin: 11, name: 'GND', dir: 'gnd', desc: '电源地 (0V) —— 注意在第11脚！' },
      { pin: 12, name: '1Q', dir: 'out', desc: '触发器1同相输出' },
      { pin: 13, name: '1Q̄', dir: 'out', desc: '触发器1反相输出' },
      { pin: 14, name: '1J', dir: 'in', desc: '触发器1 J输入' },
    ],
  },
  '74LS160': {
    id: '74LS160',
    name: '同步十进制计数器',
    packageSize: 16,
    category: 'counter',
    summary: '同步置数 LD̄(9)，异步清零 RD̄(1)，CP 上升沿(2)触发，RCO=Q3·Q0·ET',
    vccPin: 16,
    gndPin: 8,
    pins: [
      { pin: 1, name: 'RD̄', dir: 'in', desc: '异步清零（低电平有效，优先级最高）', activeLow: true },
      { pin: 2, name: 'CP', dir: 'in', desc: '时钟输入（上升沿 ↑ 触发）', clockEdge: 'rising' },
      { pin: 3, name: 'D0', dir: 'in', desc: '并行置数输入 D0 (LSB)' },
      { pin: 4, name: 'D1', dir: 'in', desc: '并行置数输入 D1' },
      { pin: 5, name: 'D2', dir: 'in', desc: '并行置数输入 D2' },
      { pin: 6, name: 'D3', dir: 'in', desc: '并行置数输入 D3 (MSB)' },
      { pin: 7, name: 'EP', dir: 'in', desc: '计数使能端 EP（高有效）' },
      { pin: 8, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 9, name: 'LD̄', dir: 'in', desc: '同步置数端（低电平有效，需等 CP↑）', activeLow: true },
      { pin: 10, name: 'ET', dir: 'in', desc: '计数/进位使能端 ET（高有效）' },
      { pin: 11, name: 'Q3', dir: 'out', desc: '计数输出 Q3 (MSB)' },
      { pin: 12, name: 'Q2', dir: 'out', desc: '计数输出 Q2' },
      { pin: 13, name: 'Q1', dir: 'out', desc: '计数输出 Q1' },
      { pin: 14, name: 'Q0', dir: 'out', desc: '计数输出 Q0 (LSB)' },
      { pin: 15, name: 'RCO', dir: 'out', desc: '进位输出 RCO = Q3·Q0·ET' },
      { pin: 16, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS161': {
    id: '74LS161',
    name: '同步十六进制计数器',
    packageSize: 16,
    category: 'counter',
    summary: '4位二进制同步计数器 (0~15)，引脚兼容 74LS160，RCO=Q3·Q2·Q1·Q0·ET',
    vccPin: 16,
    gndPin: 8,
    pins: [
      { pin: 1, name: 'CR̄', dir: 'in', desc: '异步清零（低电平有效）', activeLow: true },
      { pin: 2, name: 'CP', dir: 'in', desc: '时钟输入（上升沿 ↑ 触发）', clockEdge: 'rising' },
      { pin: 3, name: 'D0', dir: 'in', desc: '并行置数输入 D0' },
      { pin: 4, name: 'D1', dir: 'in', desc: '并行置数输入 D1' },
      { pin: 5, name: 'D2', dir: 'in', desc: '并行置数输入 D2' },
      { pin: 6, name: 'D3', dir: 'in', desc: '并行置数输入 D3' },
      { pin: 7, name: 'CTP', dir: 'in', desc: '计数使能端 EP/CTP' },
      { pin: 8, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 9, name: 'LD̄', dir: 'in', desc: '同步置数端（低电平有效）', activeLow: true },
      { pin: 10, name: 'CTT', dir: 'in', desc: '进位使能端 ET/CTT' },
      { pin: 11, name: 'Q3', dir: 'out', desc: '计数输出 Q3 (MSB)' },
      { pin: 12, name: 'Q2', dir: 'out', desc: '计数输出 Q2' },
      { pin: 13, name: 'Q1', dir: 'out', desc: '计数输出 Q1' },
      { pin: 14, name: 'Q0', dir: 'out', desc: '计数输出 Q0 (LSB)' },
      { pin: 15, name: 'CO', dir: 'out', desc: '进位输出 CO = Q3·Q2·Q1·Q0·CTT' },
      { pin: 16, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS90': {
    id: '74LS90',
    name: '二-五-十进制异步计数器',
    packageSize: 14,
    category: 'counter',
    summary: '注意电源引脚！5 脚 VCC，10 脚 GND；CP0(↓)→Q0，CP1(↓)→Q3Q2Q1；高电平清零/置9',
    vccPin: 5,
    gndPin: 10,
    pins: [
      { pin: 1, name: 'CP1', dir: 'in', desc: '五进制时钟输入（下降沿 ↓ 触发）', clockEdge: 'falling' },
      { pin: 2, name: 'R0A', dir: 'in', desc: '异步清零A（与R0B同为1时清零）' },
      { pin: 3, name: 'R0B', dir: 'in', desc: '异步清零B（与R0A同为1时清零）' },
      { pin: 4, name: 'NC', dir: 'nc', desc: '空脚（内部未连接）' },
      { pin: 5, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V) —— 注意在第5脚！' },
      { pin: 6, name: 'S9A', dir: 'in', desc: '异步置9 A（与S9B同为1时置1001）' },
      { pin: 7, name: 'S9B', dir: 'in', desc: '异步置9 B（与S9A同为1时置1001）' },
      { pin: 8, name: 'Q2', dir: 'out', desc: '输出 QC / Q2 (4位)' },
      { pin: 9, name: 'Q1', dir: 'out', desc: '输出 QB / Q1 (2位)' },
      { pin: 10, name: 'GND', dir: 'gnd', desc: '电源地 (0V) —— 注意在第10脚！' },
      { pin: 11, name: 'Q3', dir: 'out', desc: '输出 QD / Q3 (8位，最高位)' },
      { pin: 12, name: 'Q0', dir: 'out', desc: '输出 QA / Q0 (1位，最低位)' },
      { pin: 13, name: 'NC', dir: 'nc', desc: '空脚（内部未连接）' },
      { pin: 14, name: 'CP0', dir: 'in', desc: '二进制时钟输入（下降沿 ↓ 触发）', clockEdge: 'falling' },
    ],
  },
  '74LS48': {
    id: '74LS48',
    name: 'BCD-七段译码器(共阴)',
    packageSize: 16,
    category: 'decoder',
    summary: '高电平有效输出 Ya~Yg（驱动共阴极数码管），带 LT̄/BĪ/RBĪ，8 GND，16 VCC',
    vccPin: 16,
    gndPin: 8,
    pins: [
      { pin: 1, name: 'A1', dir: 'in', desc: 'BCD输入 B (2位)' },
      { pin: 2, name: 'A2', dir: 'in', desc: 'BCD输入 C (4位)' },
      { pin: 3, name: 'LT̄', dir: 'in', desc: '灯测试（低电平全亮，译码接1）', activeLow: true },
      { pin: 4, name: 'BĪ/RBŌ', dir: 'io', desc: '消隐输入/动态灭零输出（译码接1或悬空）', activeLow: true },
      { pin: 5, name: 'RBĪ', dir: 'in', desc: '动态灭零输入（低电平消隐0，译码接1）', activeLow: true },
      { pin: 6, name: 'A3', dir: 'in', desc: 'BCD输入 D (8位，最高位)' },
      { pin: 7, name: 'A0', dir: 'in', desc: 'BCD输入 A (1位，最低位)' },
      { pin: 8, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 9, name: 'Ye', dir: 'out', desc: 'e 段输出（高有效）' },
      { pin: 10, name: 'Yd', dir: 'out', desc: 'd 段输出（高有效）' },
      { pin: 11, name: 'Yc', dir: 'out', desc: 'c 段输出（高有效）' },
      { pin: 12, name: 'Yb', dir: 'out', desc: 'b 段输出（高有效）' },
      { pin: 13, name: 'Ya', dir: 'out', desc: 'a 段输出（高有效）' },
      { pin: 14, name: 'Yg', dir: 'out', desc: 'g 段输出（高有效）' },
      { pin: 15, name: 'Yf', dir: 'out', desc: 'f 段输出（高有效）' },
      { pin: 16, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
  '74LS47': {
    id: '74LS47',
    name: 'BCD-七段译码器(共阳)',
    packageSize: 16,
    category: 'decoder',
    summary: '低电平有效输出 Yā~Yḡ（可驱动实验箱 LED7/LED8 共阳段控端口），8 GND，16 VCC',
    vccPin: 16,
    gndPin: 8,
    pins: [
      { pin: 1, name: 'A1', dir: 'in', desc: 'BCD输入 B (2位)' },
      { pin: 2, name: 'A2', dir: 'in', desc: 'BCD输入 C (4位)' },
      { pin: 3, name: 'LT̄', dir: 'in', desc: '灯测试（低电平全亮，译码接1）', activeLow: true },
      { pin: 4, name: 'BĪ/RBŌ', dir: 'io', desc: '消隐输入/动态灭零输出', activeLow: true },
      { pin: 5, name: 'RBĪ', dir: 'in', desc: '动态灭零输入', activeLow: true },
      { pin: 6, name: 'A3', dir: 'in', desc: 'BCD输入 D (8位，最高位)' },
      { pin: 7, name: 'A0', dir: 'in', desc: 'BCD输入 A (1位，最低位)' },
      { pin: 8, name: 'GND', dir: 'gnd', desc: '电源地 (0V)' },
      { pin: 9, name: 'Yē', dir: 'out', desc: 'e 段输出（低有效）' },
      { pin: 10, name: 'Yd̄', dir: 'out', desc: 'd 段输出（低有效）' },
      { pin: 11, name: 'Yc̄', dir: 'out', desc: 'c 段输出（低有效）' },
      { pin: 12, name: 'Yb̄', dir: 'out', desc: 'b 段输出（低有效）' },
      { pin: 13, name: 'Yā', dir: 'out', desc: 'a 段输出（低有效）' },
      { pin: 14, name: 'Yḡ', dir: 'out', desc: 'g 段输出（低有效）' },
      { pin: 15, name: 'Yf̄', dir: 'out', desc: 'f 段输出（低有效）' },
      { pin: 16, name: 'VCC', dir: 'pwr', desc: '正电源 (+5V)' },
    ],
  },
};

export function createInitialChipState(chipId: ChipId): ChipInternalState {
  switch (chipId) {
    case '74LS74':
    case '74LS114':
    case '74LS112':
    case '74LS73':
      return { q: [0, 0], prevClk: [undefined, undefined], outputs: {} };
    case '74LS160':
    case '74LS161':
      return { q: [0, 0, 0, 0], prevClk: [undefined], outputs: {} };
    case '74LS90':
      return { q: [0, 0, 0, 0], prevClk: [undefined, undefined], outputs: {} };
    default:
      return { q: [], prevClk: [], outputs: {} };
  }
}

const inv = (b: Bit): Bit => (b === 1 ? 0 : 1);
const nand = (...args: Bit[]): Bit => (args.every((v) => v === 1) ? 0 : 1);
const xor = (a: Bit, b: Bit): Bit => (a !== b ? 1 : 0);

// Lab manual Table 4-3 (74LS48 active-high segment truth table: [a,b,c,d,e,f,g])
export const TABLE_48_SEGMENTS: [Bit, Bit, Bit, Bit, Bit, Bit, Bit][] = [
  [1, 1, 1, 1, 1, 1, 0], // 0
  [0, 1, 1, 0, 0, 0, 0], // 1
  [1, 1, 0, 1, 1, 0, 1], // 2
  [1, 1, 1, 1, 0, 0, 1], // 3
  [0, 1, 1, 0, 0, 1, 1], // 4
  [1, 0, 1, 1, 0, 1, 1], // 5
  [0, 0, 1, 1, 1, 1, 1], // 6 (per manual Table 4-3)
  [1, 1, 1, 0, 0, 0, 0], // 7
  [1, 1, 1, 1, 1, 1, 1], // 8
  [1, 1, 1, 0, 0, 1, 1], // 9 (per manual Table 4-3)
  [0, 0, 0, 1, 1, 0, 1], // 10
  [0, 0, 1, 1, 0, 0, 1], // 11
  [0, 1, 0, 0, 0, 1, 1], // 12
  [1, 0, 0, 1, 0, 1, 1], // 13
  [0, 0, 0, 1, 1, 1, 1], // 14
  [0, 0, 0, 0, 0, 0, 0], // 15 (blank)
];

/**
 * Evaluate one IC chip for a single simulation delta step.
 * `externalBI` represents whether pin 4 (BI/RBO) is being pulled LOW externally for 74LS47/48.
 * Returns pin outputs (only output pins + active io outputs) and updated internal state.
 */
export function evaluateChipStep(
  chipId: ChipId,
  inputs: Record<number, Bit>,
  prevState: ChipInternalState,
  allowClockEdge: boolean,
  externalLowOnBiPin?: boolean
): { outputs: Record<number, LogicLevel>; nextState: ChipInternalState; asyncResetGlitch?: boolean } {
  const g = (pin: number): Bit => inputs[pin] ?? 1;
  const q = [...prevState.q];
  const prevClk = [...prevState.prevClk];
  let asyncResetGlitch = false;

  switch (chipId) {
    case '74LS00':
      return {
        outputs: {
          3: nand(g(1), g(2)),
          6: nand(g(4), g(5)),
          8: nand(g(9), g(10)),
          11: nand(g(12), g(13)),
        },
        nextState: prevState,
      };

    case '74LS04':
      return {
        outputs: {
          2: inv(g(1)),
          4: inv(g(3)),
          6: inv(g(5)),
          8: inv(g(9)),
          10: inv(g(11)),
          12: inv(g(13)),
        },
        nextState: prevState,
      };

    case '74LS20':
      return {
        outputs: {
          6: nand(g(1), g(2), g(4), g(5)),
          8: nand(g(9), g(10), g(12), g(13)),
        },
        nextState: prevState,
      };

    case '74LS51': {
      const y1: Bit = (g(1) & g(12) & g(13)) | (g(9) & g(10) & g(11)) ? 0 : 1;
      const y2: Bit = (g(2) & g(3)) | (g(4) & g(5)) ? 0 : 1;
      return {
        outputs: { 8: y1, 6: y2 },
        nextState: prevState,
      };
    }

    case '74LS86':
      return {
        outputs: {
          3: xor(g(1), g(2)),
          6: xor(g(4), g(5)),
          8: xor(g(9), g(10)),
          11: xor(g(12), g(13)),
        },
        nextState: prevState,
      };

    case '74LS74': {
      // FF1: RD=1, D=2, CP=3(↑), SD=4, Q=5, Qn=6
      // FF2: Qn=8, Q=9, SD=10, CP=11(↑), D=12, RD=13
      const evalD = (idx: 0 | 1, rdPin: number, dPin: number, cpPin: number, sdPin: number): [Bit, Bit] => {
        const rd = g(rdPin);
        const sd = g(sdPin);
        const cp = g(cpPin);
        const oldCp = prevClk[idx];
        prevClk[idx] = cp;

        if (sd === 0 && rd === 0) {
          q[idx] = 1;
          return [1, 1];
        }
        if (sd === 0) {
          q[idx] = 1;
          return [1, 0];
        }
        if (rd === 0) {
          q[idx] = 0;
          return [0, 1];
        }
        if (allowClockEdge && oldCp === 0 && cp === 1) {
          q[idx] = g(dPin);
        }
        return [q[idx], inv(q[idx])];
      };
      const [q1, q1n] = evalD(0, 1, 2, 3, 4);
      const [q2, q2n] = evalD(1, 13, 12, 11, 10);
      return {
        outputs: { 5: q1, 6: q1n, 9: q2, 8: q2n },
        nextState: { q, prevClk },
      };
    }

    case '74LS114': {
      // Common RD=1, Common CP=13(↓)
      const rd = g(1);
      const cp = g(13);
      const oldCp = prevClk[0];
      prevClk[0] = cp;
      const falling = allowClockEdge && oldCp === 1 && cp === 0;

      const evalJK = (idx: 0 | 1, jPin: number, kPin: number, sdPin: number): [Bit, Bit] => {
        const sd = g(sdPin);
        if (sd === 0 && rd === 0) {
          q[idx] = 1;
          return [1, 1];
        }
        if (sd === 0) {
          q[idx] = 1;
          return [1, 0];
        }
        if (rd === 0) {
          q[idx] = 0;
          return [0, 1];
        }
        if (falling) {
          const j = g(jPin);
          const k = g(kPin);
          if (j === 0 && k === 1) q[idx] = 0;
          else if (j === 1 && k === 0) q[idx] = 1;
          else if (j === 1 && k === 1) q[idx] = inv(q[idx]);
        }
        return [q[idx], inv(q[idx])];
      };
      const [q1, q1n] = evalJK(0, 3, 2, 4);
      const [q2, q2n] = evalJK(1, 11, 12, 10);
      return {
        outputs: { 5: q1, 6: q1n, 9: q2, 8: q2n },
        nextState: { q, prevClk },
      };
    }

    case '74LS112': {
      const evalJK = (
        idx: 0 | 1,
        cpPin: number,
        jPin: number,
        kPin: number,
        sdPin: number,
        rdPin: number
      ): [Bit, Bit] => {
        const sd = g(sdPin);
        const rd = g(rdPin);
        const cp = g(cpPin);
        const oldCp = prevClk[idx];
        prevClk[idx] = cp;

        if (sd === 0 && rd === 0) {
          q[idx] = 1;
          return [1, 1];
        }
        if (sd === 0) {
          q[idx] = 1;
          return [1, 0];
        }
        if (rd === 0) {
          q[idx] = 0;
          return [0, 1];
        }
        if (allowClockEdge && oldCp === 1 && cp === 0) {
          const j = g(jPin);
          const k = g(kPin);
          if (j === 0 && k === 1) q[idx] = 0;
          else if (j === 1 && k === 0) q[idx] = 1;
          else if (j === 1 && k === 1) q[idx] = inv(q[idx]);
        }
        return [q[idx], inv(q[idx])];
      };
      const [q1, q1n] = evalJK(0, 1, 3, 2, 4, 15);
      const [q2, q2n] = evalJK(1, 13, 11, 12, 10, 14);
      return {
        outputs: { 5: q1, 6: q1n, 9: q2, 7: q2n },
        nextState: { q, prevClk },
      };
    }

    case '74LS73': {
      // No SD pin! 1CP=1, 1RD=2, 1K=3, VCC=4, 2CP=5, 2RD=6, 2J=7, 2Qn=8, 2Q=9, 2K=10, GND=11, 1Q=12, 1Qn=13, 1J=14
      const evalJK = (idx: 0 | 1, cpPin: number, rdPin: number, jPin: number, kPin: number): [Bit, Bit] => {
        const rd = g(rdPin);
        const cp = g(cpPin);
        const oldCp = prevClk[idx];
        prevClk[idx] = cp;

        if (rd === 0) {
          q[idx] = 0;
          return [0, 1];
        }
        if (allowClockEdge && oldCp === 1 && cp === 0) {
          const j = g(jPin);
          const k = g(kPin);
          if (j === 0 && k === 1) q[idx] = 0;
          else if (j === 1 && k === 0) q[idx] = 1;
          else if (j === 1 && k === 1) q[idx] = inv(q[idx]);
        }
        return [q[idx], inv(q[idx])];
      };
      const [q1, q1n] = evalJK(0, 1, 2, 14, 3);
      const [q2, q2n] = evalJK(1, 5, 6, 7, 10);
      return {
        outputs: { 12: q1, 13: q1n, 9: q2, 8: q2n },
        nextState: { q, prevClk },
      };
    }

    case '74LS160':
    case '74LS161': {
      // 1: RD/CR, 2: CP(↑), 3..6: D0..D3, 7: EP, 9: LD, 10: ET, 11..14: Q3..Q0, 15: RCO
      const rd = g(1);
      const cp = g(2);
      const oldCp = prevClk[0];
      prevClk[0] = cp;
      const ld = g(9);
      const ep = g(7);
      const et = g(10);

      if (rd === 0) {
        if ((q[0] | q[1] | q[2] | q[3]) !== 0) {
          asyncResetGlitch = true;
        }
        q[0] = 0;
        q[1] = 0;
        q[2] = 0;
        q[3] = 0;
      } else if (allowClockEdge && oldCp === 0 && cp === 1) {
        if (ld === 0) {
          q[0] = g(3);
          q[1] = g(4);
          q[2] = g(5);
          q[3] = g(6);
        } else if (ep === 1 && et === 1) {
          const cur = q[0] + (q[1] << 1) + (q[2] << 2) + (q[3] << 3);
          let next = cur;
          if (chipId === '74LS160') {
            if (cur < 9) next = cur + 1;
            else if (cur === 9) next = 0;
            else if (cur === 10 || cur === 12 || cur === 14) next = cur + 1;
            else if (cur === 11) next = 4;
            else if (cur === 13) next = 4;
            else next = 0;
          } else {
            next = (cur + 1) & 0xf;
          }
          q[0] = (next & 1) as Bit;
          q[1] = ((next >> 1) & 1) as Bit;
          q[2] = ((next >> 2) & 1) as Bit;
          q[3] = ((next >> 3) & 1) as Bit;
        }
      }

      const rco: Bit =
        chipId === '74LS160'
          ? (q[3] & q[0] & et) as Bit
          : (q[3] & q[2] & q[1] & q[0] & et) as Bit;

      return {
        outputs: { 14: q[0], 13: q[1], 12: q[2], 11: q[3], 15: rco },
        nextState: { q, prevClk },
        asyncResetGlitch,
      };
    }

    case '74LS90': {
      // q = [Q0, Q1, Q2, Q3], prevClk = [prevCP0, prevCP1]
      // 1: CP1(↓), 2: R0A, 3: R0B, 6: S9A, 7: S9B, 8: Q2, 9: Q1, 11: Q3, 12: Q0, 14: CP0(↓)
      const r0 = g(2) === 1 && g(3) === 1;
      const s9 = g(6) === 1 && g(7) === 1;
      const cp0 = g(14);
      const cp1 = g(1);
      const oldCp0 = prevClk[0];
      const oldCp1 = prevClk[1];
      prevClk[0] = cp0;
      prevClk[1] = cp1;

      if (s9) {
        q[0] = 1;
        q[1] = 0;
        q[2] = 0;
        q[3] = 1;
      } else if (r0) {
        if ((q[0] | q[1] | q[2] | q[3]) !== 0) {
          asyncResetGlitch = true;
        }
        q[0] = 0;
        q[1] = 0;
        q[2] = 0;
        q[3] = 0;
      } else if (allowClockEdge) {
        if (oldCp0 === 1 && cp0 === 0) {
          q[0] = inv(q[0]);
        }
        if (oldCp1 === 1 && cp1 === 0) {
          const mod5 = q[1] + (q[2] << 1) + (q[3] << 2);
          let next5 = 0;
          if (mod5 < 4) next5 = mod5 + 1;
          else if (mod5 === 4) next5 = 0;
          else if (mod5 === 5) next5 = 6;
          else next5 = 0;
          q[1] = (next5 & 1) as Bit;
          q[2] = ((next5 >> 1) & 1) as Bit;
          q[3] = ((next5 >> 2) & 1) as Bit;
        }
      }

      return {
        outputs: { 12: q[0], 9: q[1], 8: q[2], 11: q[3] },
        nextState: { q, prevClk },
        asyncResetGlitch,
      };
    }

    case '74LS48':
    case '74LS47': {
      // 1: A1, 2: A2, 3: LT̄, 4: BĪ/RBŌ, 5: RBĪ, 6: A3, 7: A0
      // 9: e, 10: d, 11: c, 12: b, 13: a, 14: g, 15: f
      const lt = g(3);
      const rbi = g(5);
      const bcd = g(7) + (g(1) << 1) + (g(2) << 2) + (g(6) << 3);

      let segs: [Bit, Bit, Bit, Bit, Bit, Bit, Bit];
      let rboOut: Bit = 1;

      if (externalLowOnBiPin) {
        segs = [0, 0, 0, 0, 0, 0, 0];
        rboOut = 0;
      } else if (lt === 0) {
        segs = [1, 1, 1, 1, 1, 1, 1];
        rboOut = 1;
      } else if (rbi === 0 && bcd === 0) {
        segs = [0, 0, 0, 0, 0, 0, 0];
        rboOut = 0;
      } else {
        segs = TABLE_48_SEGMENTS[bcd];
        rboOut = 1;
      }

      const outBit = (b: Bit): Bit => (chipId === '74LS47' ? inv(b) : b);
      // Pin 4 is bidirectional BI/RBO: drive LOW only when rboOut===0 (open-collector-like)
      const outputs: Record<number, LogicLevel> = {
        13: outBit(segs[0]),
        12: outBit(segs[1]),
        11: outBit(segs[2]),
        10: outBit(segs[3]),
        9: outBit(segs[4]),
        15: outBit(segs[5]),
        14: outBit(segs[6]),
      };
      if (rboOut === 0) {
        outputs[4] = 0;
      }
      return { outputs, nextState: prevState };
    }
  }
}
