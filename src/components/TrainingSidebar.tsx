import React, { useState } from 'react';
import { CHIP_SPECS } from '../sim/chips';
import type { ChipId, DiagnosticItem, ExperimentTask, VerifyResult } from '../types/lab';

interface TrainingSidebarProps {
  open: boolean;
  tasks: ExperimentTask[];
  activeTaskId: string;
  onSelectTask: (id: string) => void;
  onPrepChipsOnly: (task: ExperimentTask) => void;
  onLoadReferenceWires: (task: ExperimentTask) => void;
  onRunVerify: (task: ExperimentTask) => void;
  verifyResult: VerifyResult | null;
  diagnostics: DiagnosticItem[];
  wireCount: number;
  onClearAllWires: () => void;
}

export const TrainingSidebar: React.FC<TrainingSidebarProps> = ({
  open,
  tasks,
  activeTaskId,
  onSelectTask,
  onPrepChipsOnly,
  onLoadReferenceWires,
  onRunVerify,
  verifyResult,
  diagnostics,
  wireCount,
  onClearAllWires,
}) => {
  const [tab, setTab] = useState<'tasks' | 'diag' | 'pinouts'>('tasks');
  const [selectedRefChip, setSelectedRefChip] = useState<ChipId>('74LS90');

  if (!open) return null;

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? tasks[0];
  const refSpec = CHIP_SPECS[selectedRefChip];
  const errCount = diagnostics.filter((d) => d.severity === 'error' || d.severity === 'warning').length;

  return (
    <aside className="sidebar">
      <div className="sidebar-tabs">
        <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          实验指导书
        </button>
        <button className={tab === 'diag' ? 'active' : ''} onClick={() => setTab('diag')}>
          电路诊断 {errCount > 0 && <span className="badge-err">{errCount}</span>}
        </button>
        <button className={tab === 'pinouts' ? 'active' : ''} onClick={() => setTab('pinouts')}>
          芯片引脚速查
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="sidebar-scroll">
          <div className="task-selector">
            {tasks.map((t) => (
              <button
                key={t.id}
                className={`task-item ${t.id === activeTask.id ? 'active' : ''}`}
                onClick={() => onSelectTask(t.id)}
              >
                <div className="task-item-top">
                  <span className="task-num">{t.expNum}</span>
                  {t.examFocus && <span className="exam-tag">验收重点</span>}
                </div>
                <div className="task-item-title">{t.title}</div>
              </button>
            ))}
          </div>

          <div className="task-detail">
            <h4>{activeTask.title}</h4>
            <p className="task-sub">{activeTask.subtitle}</p>
            <p className="task-desc">{activeTask.description}</p>

            <div className="task-actions">
              <button
                className="btn-primary"
                onClick={() => onPrepChipsOnly(activeTask)}
                title="清空连线并换好本实验所需芯片，自己从零开始练习接线"
              >
                清空自己连线练习
              </button>
              <button
                className="btn-secondary"
                onClick={() => onLoadReferenceWires(activeTask)}
                title="一键接好标准参考连线，方便对照学习或用示波器观察"
              >
                加载标准参考连线
              </button>
            </div>

            {activeTask.verify && (
              <button className="btn-verify" onClick={() => onRunVerify(activeTask)}>
                ✓ 一键功能验收测试（检查当前连线）
              </button>
            )}

            {verifyResult && (
              <div className={`verify-box ${verifyResult.passed ? 'ok' : 'fail'}`}>
                <div className="verify-title">{verifyResult.summary}</div>
                {verifyResult.details.length > 0 && (
                  <ul>
                    {verifyResult.details.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="steps-box">
              <div className="steps-title">指导书接线步骤：</div>
              <ol>
                {activeTask.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            {activeTask.truthHint && (
              <div className="hint-box">
                <strong>考点提示：</strong>
                {activeTask.truthHint}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'diag' && (
        <div className="sidebar-scroll">
          <div className="diag-summary">
            <span>当前导线数：{wireCount} 根</span>
            <button className="btn-danger-sm" onClick={onClearAllWires} disabled={wireCount === 0}>
              拆除全部导线
            </button>
          </div>
          {diagnostics.length === 0 ? (
            <div className="diag-empty">
              暂无异常告警。记住实操铁律：先接 VCC/+5V 与 GND，再接信号线；TTL 多余输入端不悬空；改线前先断电。
            </div>
          ) : (
            <div className="diag-list">
              {diagnostics.map((d) => (
                <div key={d.id} className={`diag-card ${d.severity}`}>
                  <div className="diag-card-title">{d.title}</div>
                  <div className="diag-card-detail">{d.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'pinouts' && (
        <div className="sidebar-scroll">
          <div className="chip-pill-list">
            {(Object.keys(CHIP_SPECS) as ChipId[]).map((cid) => (
              <button
                key={cid}
                className={`chip-pill ${selectedRefChip === cid ? 'active' : ''}`}
                onClick={() => setSelectedRefChip(cid)}
              >
                {cid}
              </button>
            ))}
          </div>

          <div className="ref-card">
            <div className="ref-head">
              <strong>{refSpec.id}</strong> · {refSpec.name} (DIP{refSpec.packageSize})
            </div>
            <p className="ref-summary">{refSpec.summary}</p>
            <table className="pin-table">
              <thead>
                <tr>
                  <th>脚号</th>
                  <th>符号</th>
                  <th>功能说明</th>
                </tr>
              </thead>
              <tbody>
                {refSpec.pins.map((p) => (
                  <tr key={p.pin} className={p.dir === 'pwr' || p.dir === 'gnd' ? 'pwr-row' : ''}>
                    <td>{p.pin}</td>
                    <td className="mono">{p.name}</td>
                    <td>{p.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </aside>
  );
};
