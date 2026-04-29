import React, { useState, useEffect } from 'react';
import { Modal, ModalTitle, ModalBtn, ModalInput, ModalDivider, Chip, M } from './Modal';

export interface DecisionOption { id: string; text: string; }
export interface DecisionRecord {
  id: string; eventId: string; eventTitle: string;
  question: string; options: DecisionOption[]; selectedOption: DecisionOption;
  timestamp: number; satisfaction?: number; feedback?: string;
}

interface Props {
  isOpen: boolean; eventId?: string; eventTitle?: string;
  pastDecisions?: DecisionRecord[]; allDecisions?: DecisionRecord[];
  onClose: () => void; onDecisionSaved: (d: DecisionRecord) => void;
}

export const MicroDecisionHelper: React.FC<Props> = ({
  isOpen, eventId, eventTitle, pastDecisions = [], allDecisions = [], onClose, onDecisionSaved
}) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<DecisionOption[]>([{ id:'1',text:'' },{ id:'2',text:'' }]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedOption, setSelectedOption] = useState<DecisionOption | null>(null);
  const [currentHighlight, setCurrentHighlight] = useState(0);
  const [showPast, setShowPast] = useState(false);
  const [showQDropdown, setShowQDropdown] = useState(false);
  const [qFilter, setQFilter] = useState('');

  useEffect(() => {
    if (isOpen) {
      setQuestion(eventTitle ? `关于"${eventTitle}"的决策` : '');
      setOptions([{ id:'1',text:'' },{ id:'2',text:'' }]);
      setIsSpinning(false); setSelectedOption(null);
      setCurrentHighlight(0); setShowPast(false); setShowQDropdown(false);
    }
  }, [isOpen, eventTitle]);

  const addOption = () => { if (options.length < 5) setOptions([...options, { id: Date.now().toString(), text: '' }]); };
  const removeOption = (id: string) => { if (options.length > 2) setOptions(options.filter(o => o.id !== id)); };
  const updateOption = (id: string, text: string) => setOptions(options.map(o => o.id === id ? { ...o, text } : o));

  const importPast = (past: DecisionRecord) => {
    setQuestion(past.question);
    setOptions(past.options.map(o => ({ ...o, id: Date.now().toString() + o.id })));
    setSelectedOption(null); setShowPast(false); setShowQDropdown(false);
  };

  const startSpin = () => {
    const valid = options.filter(o => o.text.trim());
    if (valid.length < 2) return;
    setIsSpinning(true); setSelectedOption(null);
    let idx = 0; const t0 = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - t0) / 2500, 1);
      setCurrentHighlight(idx % valid.length);
      if (p < 1) setTimeout(() => { idx++; tick(); }, 50 + 250 * p);
      else {
        const final = valid[Math.floor(Math.random() * valid.length)];
        setSelectedOption(final); setCurrentHighlight(valid.indexOf(final)); setIsSpinning(false);
      }
    };
    tick();
  };

  const handleUseResult = () => {
    if (!selectedOption || !eventId) return;
    onDecisionSaved({ id: Date.now().toString(), eventId, eventTitle: eventTitle||'', question,
      options: options.filter(o => o.text.trim()), selectedOption, timestamp: Date.now() });
    onClose();
  };

  const validOptions = options.filter(o => o.text.trim());
  const canSpin = validOptions.length >= 2 && question.trim();

  // 历史问题去重列表（保留所有同问题记录，用于统计每个选项的分数）
  const uniqueQMap = new Map<string, DecisionRecord>();
  [...allDecisions].sort((a,b) => b.timestamp - a.timestamp).forEach(d => {
    if (!uniqueQMap.has(d.question)) uniqueQMap.set(d.question, d);
  });
  const filteredQ = Array.from(uniqueQMap.values()).filter(d =>
    !qFilter.trim() || d.question.toLowerCase().includes(qFilter.toLowerCase())
  );

  // 计算某问题每个选项的历史平均分，返回 { optionText -> avgSat | null }
  const getOptionStats = (question: string, options: DecisionOption[]) => {
    const related = allDecisions.filter(d => d.question === question);
    const map: Record<string, { totalSat: number; satCount: number }> = {};
    related.forEach(d => {
      const k = d.selectedOption.text;
      if (!map[k]) map[k] = { totalSat: 0, satCount: 0 };
      if (d.satisfaction) { map[k].totalSat += d.satisfaction; map[k].satCount++; }
    });
    return options.map(opt => {
      const s = map[opt.text];
      const avg = s && s.satCount > 0 ? Math.round(s.totalSat / s.satCount * 10) / 10 : null;
      return { text: opt.text, avg };
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="420px">
      {/* 标题 */}
      <ModalTitle onClose={onClose}>🎯 微决策助手</ModalTitle>

      {/* 过往决策按钮 */}
      {pastDecisions.length > 0 && (
        <div className="mb-4">
          <button
            onClick={() => setShowPast(!showPast)}
            className="modal-btn"
            style={{
              background: showPast ? '#9b59b6' : '#9b59b615',
              color: showPast ? '#fff' : '#8b44b0',
              border: 'none', borderRadius: 30, padding: '6px 14px',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            🗂 过往决策 ({pastDecisions.length})
          </button>

          {showPast && (
            <div style={{ marginTop: 10, borderRadius: 14, overflow: 'hidden', border: '1.5px solid #9b59b625', background: '#9b59b606' }}>
              <div style={{ padding: '6px 14px', fontSize: 12, color: '#8b44b0', background: '#9b59b610', fontWeight: 600 }}>
                点击导入问题和选项
              </div>
              {pastDecisions.slice().reverse().map(past => (
                <button key={past.id} onMouseDown={() => importPast(past)} style={{
                  width: '100%', textAlign: 'left', padding: '10px 14px',
                  background: 'transparent', border: 'none', borderTop: '1px solid #9b59b615',
                  cursor: 'pointer', transition: 'background 0.15s'
                }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#9b59b608')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ fontSize: 14, fontWeight: 500, color: M.text, marginBottom: 4 }}>{past.question}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {past.options.map(opt => (
                      <Chip key={opt.id} active={opt.text === past.selectedOption.text} color="#9b59b6">
                        {opt.text === past.selectedOption.text ? '🎯 ' : ''}{opt.text}
                      </Chip>
                    ))}
                  </div>
                  {past.satisfaction && <div style={{ fontSize: 11, color: '#FFD700', marginTop: 3 }}>{'⭐'.repeat(past.satisfaction)}</div>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 决策问题输入（带历史下拉） */}
      <div style={{ marginBottom: 20, position: 'relative' }}>
        <label style={{ display: 'block', fontSize: 14, color: M.muted, fontWeight: 500, marginBottom: 6 }}>
          决策问题
          {allDecisions.length > 0 && <span style={{ color: M.primary, fontSize: 12, marginLeft: 6 }}>可选历史问题</span>}
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <ModalInput
            value={question}
            onChange={e => { setQuestion(e.target.value); setQFilter(e.target.value); setShowQDropdown(true); }}
            onFocus={() => { setQFilter(question); setShowQDropdown(true); }}
            placeholder="例如：去哪个咖啡店？"
            disabled={isSpinning}
            style={{ flex: 1 }}
          />
          {allDecisions.length > 0 && (
            <button onClick={() => { setShowQDropdown(!showQDropdown); setQFilter(''); }}
              disabled={isSpinning}
              className="modal-btn"
              style={{
                background: showQDropdown ? M.primary : M.primary + '18',
                color: showQDropdown ? '#fff' : M.primary,
                border: 'none', borderRadius: 12, padding: '0 14px',
                fontSize: 18, cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <span style={{ display: 'inline-block', transform: showQDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▾</span>
            </button>
          )}
        </div>

        {/* 历史问题下拉 */}
        {showQDropdown && filteredQ.length > 0 && (
          <div style={{
            position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, marginTop: 4,
            background: M.surface, borderRadius: 14, boxShadow: M.shadow,
            border: `1.5px solid ${M.border}`, maxHeight: 200, overflowY: 'auto'
          }}>
            <div style={{ padding: '5px 12px', fontSize: 11, color: M.primary, background: M.primary + '0a', fontWeight: 500 }}>
              🔍 {filteredQ.length} 条历史问题 · 点击导入
            </div>
            {filteredQ.map(d => {
              const optStats = getOptionStats(d.question, d.options);
              // 找出有评分且最高分的选项
              const maxAvg = Math.max(...optStats.map(o => o.avg ?? 0));
              const hasSatData = optStats.some(o => o.avg !== null);
              return (
                <button key={d.id}
                  onMouseDown={e => { e.preventDefault(); importPast(d); }}
                  style={{
                    width: '100%', textAlign: 'left', padding: '9px 14px', background: 'transparent',
                    border: 'none', borderTop: `1px solid ${M.border}`, cursor: 'pointer',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = M.primary + '08')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ fontSize: 14, fontWeight: 500, color: M.text, marginBottom: 6 }}>
                    {qFilter.trim() ? d.question.split(new RegExp(`(${qFilter})`, 'gi')).map((p,i) =>
                      p.toLowerCase() === qFilter.toLowerCase()
                        ? <mark key={i} style={{ background: M.primary+'28', color: M.primary, borderRadius: 2 }}>{p}</mark>
                        : p
                    ) : d.question}
                  </div>
                  {/* 选项列表：带历史平均分 + 高亮最高分 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {optStats.slice(0, 4).map((opt, i) => {
                      const isBest = hasSatData && opt.avg !== null && opt.avg === maxAvg;
                      return (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '4px 8px', borderRadius: 8,
                          background: isBest ? '#FFD70018' : M.primary + '08',
                          border: isBest ? '1.5px solid #FFD70080' : `1px solid ${M.border}`,
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                            {isBest && <span style={{ fontSize: 11, flexShrink: 0 }}>👑</span>}
                            <span style={{
                              fontSize: 12, fontWeight: isBest ? 600 : 400,
                              color: isBest ? '#B8860B' : M.text,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                            }}>{opt.text}</span>
                          </div>
                          {opt.avg !== null ? (
                            <span style={{ fontSize: 11, color: opt.avg >= 4 ? M.primary : opt.avg >= 3 ? '#F0A96C' : M.error, fontWeight: 600, flexShrink: 0, marginLeft: 6 }}>
                              {opt.avg}★
                            </span>
                          ) : (
                            <span style={{ fontSize: 10, color: M.muted, flexShrink: 0, marginLeft: 6 }}>未评分</span>
                          )}
                        </div>
                      );
                    })}
                    {d.options.length > 4 && (
                      <div style={{ fontSize: 11, color: M.muted, paddingLeft: 8 }}>还有 {d.options.length - 4} 个选项...</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {showQDropdown && <div className="fixed inset-0" style={{ zIndex: 49 }} onClick={() => setShowQDropdown(false)} />}
      </div>

      {/* 选项列表 */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 14, color: M.muted, fontWeight: 500, marginBottom: 8 }}>
          选项列表 ({validOptions.length}/5)
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {options.map((opt, idx) => {
            const vi = validOptions.indexOf(opt);
            const isHl = isSpinning && vi === currentHighlight;
            const isRes = !isSpinning && selectedOption?.id === opt.id;
            return (
              <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* 序号球 */}
                <div style={{
                  width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700,
                  background: isRes ? M.primary : isHl ? M.secondary : M.primary + '1a',
                  color: (isRes || isHl) ? '#fff' : M.primary,
                  boxShadow: isRes ? `0 0 10px ${M.primary}50` : isHl ? `0 0 10px ${M.secondary}60` : 'none',
                  transition: 'all 0.15s',
                  transform: isHl ? 'scale(1.2)' : 'scale(1)'
                }}>
                  {isRes ? '✓' : idx + 1}
                </div>
                <input
                  className="modal-input"
                  value={opt.text}
                  onChange={e => updateOption(opt.id, e.target.value)}
                  placeholder={`选项 ${idx + 1}`}
                  disabled={isSpinning}
                  style={{
                    flex: 1, border: `1.5px solid ${isRes ? M.primary+'60' : M.border}`,
                    borderRadius: M.radiusSm, padding: '10px 12px', fontSize: 15,
                    color: M.text, background: isRes ? M.primary+'0c' : M.bg,
                    transition: 'all 0.2s', boxSizing: 'border-box'
                  }}
                />
                {options.length > 2 && (
                  <button onClick={() => removeOption(opt.id)} disabled={isSpinning}
                    className="modal-btn"
                    style={{
                      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      background: M.secondary + '30', border: 'none', color: M.accent,
                      cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                  >🗑️</button>
                )}
              </div>
            );
          })}
        </div>
        {options.length < 5 && (
          <button onClick={addOption} disabled={isSpinning}
            style={{
              width: '100%', marginTop: 8, padding: '9px', borderRadius: M.radiusSm,
              border: `1.5px dashed ${M.primary}50`, background: M.primary + '08',
              color: M.primary, fontSize: 14, fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s'
            }}
            onMouseEnter={e => (e.currentTarget.style.background = M.primary + '14')}
            onMouseLeave={e => (e.currentTarget.style.background = M.primary + '08')}
          >
            ➕ 添加选项
          </button>
        )}
      </div>

      {/* 轮盘区域 */}
      <div style={{
        marginBottom: 20, padding: '20px 16px', borderRadius: 16, textAlign: 'center',
        background: isSpinning ? '#FFF3E0' : selectedOption ? M.primary + '14' : '#FEF0E0',
        transition: 'background 0.4s'
      }}>
        {isSpinning ? (
          <>
            <div style={{ fontSize: 40, marginBottom: 8, display: 'inline-block', animation: 'spin 0.6s linear infinite' }}>🎲</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: M.accent }}>正在随机选择中...</div>
          </>
        ) : selectedOption ? (
          <>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎯</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: M.primary }}>选择结果：{selectedOption.text}</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 36, marginBottom: 6, color: M.secondary }}>🎲</div>
            <div style={{ fontSize: 14, color: M.muted }}>填写至少2个选项后点击开始</div>
          </>
        )}
      </div>

      {/* 操作按钮 */}
      {!selectedOption ? (
        <ModalBtn variant="secondary" fullWidth disabled={!canSpin || isSpinning}
          style={{ fontSize: 16, padding: '12px', background: canSpin && !isSpinning ? M.secondary : '#eee', color: canSpin && !isSpinning ? M.text : M.muted }}
          onClick={startSpin}
        >
          {isSpinning ? '🎲 转动中...' : '🎯 开始轮盘'}
        </ModalBtn>
      ) : (
        <div style={{ display: 'flex', gap: 10 }}>
          <ModalBtn variant="ghost" style={{ flex: 1 }} onClick={() => setSelectedOption(null)}>🔄 重新</ModalBtn>
          <ModalBtn variant="primary" style={{ flex: 2, fontSize: 15, padding: '12px' }} onClick={handleUseResult}>✅ 使用此结果</ModalBtn>
        </div>
      )}
    </Modal>
  );
};