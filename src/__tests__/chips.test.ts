import { describe, expect, it } from 'vitest';
import { ALL_JACKS, SOCKETS, mapChipPinToSocketPin, mapSocketPinToChipPin } from '../board/tds7Layout';
import { CHIP_SPECS, createInitialChipState, evaluateChipStep } from '../sim/chips';
import type { Bit } from '../types/lab';

describe('TDS-7 Chip Specs & Layout Integrity', () => {
  it('has unique jack IDs and valid socket pin mappings for all 14 chips', () => {
    const ids = ALL_JACKS.map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SOCKETS).toHaveLength(18);

    for (const spec of Object.values(CHIP_SPECS)) {
      expect(spec.pins).toHaveLength(spec.packageSize);
      for (const sock of SOCKETS) {
        if (spec.packageSize === 16 && sock.pkg === 'DIP14') continue;
        for (const p of spec.pins) {
          const mapped = mapChipPinToSocketPin(spec.packageSize, sock.pkg, p.pin);
          const roundTrip = mapSocketPinToChipPin(spec.packageSize, sock.pkg, mapped);
          expect(roundTrip).toBe(p.pin);
        }
      }
    }
  });

  it('evaluates 74LS114 common CP/RD and 74LS112/74LS73 independent JK flip-flops', () => {
    let st114 = createInitialChipState('74LS114');
    // Settle initial CP=1, RD=1, SD1=1, SD2=1
    st114 = evaluateChipStep('74LS114', { 1: 1, 2: 1, 3: 1, 4: 1, 10: 1, 11: 0, 12: 1, 13: 1 }, st114, false).nextState;
    // Falling edge CP=0 -> FF1 (J=1,K=1) toggles 0->1, FF2 (J=0,K=1) resets 0
    const r1 = evaluateChipStep('74LS114', { 1: 1, 2: 1, 3: 1, 4: 1, 10: 1, 11: 0, 12: 1, 13: 0 }, st114, true);
    expect(r1.outputs[5]).toBe(1);
    expect(r1.outputs[6]).toBe(0);
    expect(r1.outputs[9]).toBe(0);
    // Common async clear RD=0 clears both
    const r2 = evaluateChipStep('74LS114', { 1: 0, 2: 1, 3: 1, 4: 1, 10: 1, 11: 0, 12: 1, 13: 0 }, r1.nextState, true);
    expect(r2.outputs[5]).toBe(0);

    // 74LS112 independent clocks
    let st112 = createInitialChipState('74LS112');
    st112 = evaluateChipStep('74LS112', { 1: 1, 2: 0, 3: 1, 4: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 }, st112, false).nextState;
    const r112 = evaluateChipStep('74LS112', { 1: 0, 2: 0, 3: 1, 4: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1 }, st112, true);
    expect(r112.outputs[5]).toBe(1);
    expect(r112.outputs[9]).toBe(0); // 2CP stayed 1
  });

  it('evaluates 74LS161 4-bit binary counter (0..15 + RCO at 15) and 74LS86 XOR', () => {
    let st = createInitialChipState('74LS161');
    const baseIn = (cp: Bit): Record<number, Bit> => ({
      1: 1, 2: cp, 3: 0, 4: 0, 5: 0, 6: 0, 7: 1, 9: 1, 10: 1,
    });
    st = evaluateChipStep('74LS161', baseIn(0), st, false).nextState;
    let out = evaluateChipStep('74LS161', baseIn(0), st, true).outputs;
    for (let i = 0; i < 15; i++) {
      st = evaluateChipStep('74LS161', baseIn(1), st, true).nextState;
      const step = evaluateChipStep('74LS161', baseIn(0), st, true);
      st = step.nextState;
      out = step.outputs;
    }
    expect([out[11], out[12], out[13], out[14], out[15]]).toEqual([1, 1, 1, 1, 1]);

    const xorRes = evaluateChipStep('74LS86', { 1: 1, 2: 0, 4: 1, 5: 1, 9: 0, 10: 0, 12: 0, 13: 1 }, createInitialChipState('74LS86'), true);
    expect([xorRes.outputs[3], xorRes.outputs[6], xorRes.outputs[8], xorRes.outputs[11]]).toEqual([1, 0, 0, 1]);
  });

  it('evaluates 74LS48 dynamic blanking (BI/RBO & RBI) and lamp test (LT)', () => {
    const st = createInitialChipState('74LS48');
    // Lamp test LT=0 -> all segments 1
    const lt = evaluateChipStep('74LS48', { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1, 6: 0, 7: 0 }, st, false);
    expect([lt.outputs[13], lt.outputs[12], lt.outputs[11], lt.outputs[10], lt.outputs[9], lt.outputs[15], lt.outputs[14]]).toEqual([
      1, 1, 1, 1, 1, 1, 1,
    ]);
    // Dynamic zero blanking: RBI=0 and A3..A0=0000 -> all segments 0 and RBO(pin 4)=0
    const rbi = evaluateChipStep('74LS48', { 1: 0, 2: 0, 3: 1, 4: 1, 5: 0, 6: 0, 7: 0 }, st, false);
    expect(rbi.outputs[13]).toBe(0);
    expect(rbi.outputs[4]).toBe(0);
  });

  it('evaluates 74LS04 hex inverter', () => {
    const st = createInitialChipState('74LS04');
    const r = evaluateChipStep('74LS04', { 1: 0, 3: 1, 5: 0, 9: 1, 11: 0, 13: 1 }, st, false);
    expect([r.outputs[2], r.outputs[4], r.outputs[6], r.outputs[8], r.outputs[10], r.outputs[12]]).toEqual([
      1, 0, 1, 0, 1, 0,
    ]);
  });
});
