import React from 'react';
import { SOCKET_MAP, mapChipPinToSocketPin, packagePinCount } from '../board/tds7Layout';
import { CHIP_SPECS } from '../sim/chips';
import type { ChipId } from '../types/lab';

interface ChipPickerModalProps {
  socketId: string | null;
  currentChip: ChipId | null;
  onSelectChip: (socketId: string, chipId: ChipId | null) => void;
  onClose: () => void;
}

const ALL_CHIPS = Object.values(CHIP_SPECS);

export const ChipPickerModal: React.FC<ChipPickerModalProps> = ({
  socketId,
  currentChip,
  onSelectChip,
  onClose,
}) => {
  if (!socketId) return null;
  const sock = SOCKET_MAP[socketId];
  if (!sock) return null;

  const maxPins = packagePinCount(sock.pkg);
  const compatibleChips = ALL_CHIPS.filter((c) => c.packageSize <= maxPins);
  const spec = currentChip ? CHIP_SPECS[currentChip] : null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3>插座配置与芯片引脚图 · {sock.label}</h3>
            <p className="modal-sub">
              支持插装 {sock.pkg === 'DIP14' ? 'DIP14' : 'DIP14 / DIP16'} 芯片
              {sock.pkg !== 'DIP14' && sock.pkg !== 'DIP16'
                ? '（芯片左对齐插入：1~7/8 脚对应下排，高位脚对应右上排）'
                : ''}
            </p>
          </div>
          <button className="btn-ghost" onClick={onClose}>关闭 ✕</button>
        </div>

        {/* Pinout preview for currently installed chip */}
        {spec ? (
          <div className="pinout-box">
            <div className="pinout-title">
              <strong>{spec.id}</strong> — {spec.name}
              <span className="pwr-tag">
                VCC: 第{spec.vccPin}脚 (插座第{mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.vccPin)}脚) ·
                GND: 第{spec.gndPin}脚 (插座第{mapChipPinToSocketPin(spec.packageSize, sock.pkg, spec.gndPin)}脚)
              </span>
            </div>
            <p className="pinout-desc">{spec.summary}</p>
            <div className="dip-diagram">
              {/* Top row (N down to N/2+1) */}
              <div className="dip-row">
                {Array.from({ length: spec.packageSize / 2 }, (_, i) => {
                  const p = spec.packageSize - i;
                  const pDef = spec.pins.find((x) => x.pin === p)!;
                  const sockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, p);
                  return (
                    <div key={p} className={`dip-pin top ${pDef.dir}`} title={pDef.desc}>
                      <span className="pin-name">{pDef.name}</span>
                      <span className="pin-num">#{p}{sockPin !== p ? ` (孔${sockPin})` : ''}</span>
                    </div>
                  );
                })}
              </div>
              <div className="dip-body">{spec.id}</div>
              {/* Bottom row (1 to N/2) */}
              <div className="dip-row">
                {Array.from({ length: spec.packageSize / 2 }, (_, i) => {
                  const p = i + 1;
                  const pDef = spec.pins.find((x) => x.pin === p)!;
                  const sockPin = mapChipPinToSocketPin(spec.packageSize, sock.pkg, p);
                  return (
                    <div key={p} className={`dip-pin bot ${pDef.dir}`} title={pDef.desc}>
                      <span className="pin-num">#{p}{sockPin !== p ? ` (孔${sockPin})` : ''}</span>
                      <span className="pin-name">{pDef.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="pinout-empty">当前插座为空，请从下方选择要插入的集成芯片：</div>
        )}

        {/* Chip Selector Grid */}
        <div className="chip-grid">
          <button
            className={`chip-opt ${currentChip === null ? 'selected' : ''}`}
            onClick={() => onSelectChip(socketId, null)}
          >
            <strong>拔出芯片（空插座）</strong>
            <span>清空当前插座</span>
          </button>
          {compatibleChips.map((c) => (
            <button
              key={c.id}
              className={`chip-opt ${currentChip === c.id ? 'selected' : ''}`}
              onClick={() => onSelectChip(socketId, c.id)}
            >
              <div className="chip-opt-top">
                <strong>{c.id}</strong>
                <span className="pkg-pill">DIP{c.packageSize}</span>
              </div>
              <span className="chip-opt-name">{c.name}</span>
              <span className="chip-opt-pwr">VCC:{c.vccPin} GND:{c.gndPin}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
