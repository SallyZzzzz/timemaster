import React, { useState } from 'react';
import { Modal, ModalTitle, ModalBtn, ModalDivider, Chip, M } from './Modal';
import { DecisionRecord } from './MicroDecisionHelper';

interface Props {
  isOpen: boolean; decisions: DecisionRecord[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onNavigateToEvent: (eventId: string, date: string) => void;
}

export const DecisionHistory: React.FC<Props> = ({ isOpen, decisions, onClose, onDelete, onNavigateToEvent }) => {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const fmt = (ts: number) => {
    const d = new Date(ts), today = new Date(), yest = new Date(today);
    yest.setDate(yest.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return '今天';
    if (d.toDateString() === yest.toDateString()) return '昨天';
    return `${d.getMonth()+1}月${d.getDate()}日`;
  };
  const fmtTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
  };

  // 选项统计
  const getStats = (dec: DecisionRecord) => {
    const related = decisions.filter(d => d.eventId === dec.eventId && d.question === dec.question);
    const total = related.length;
    const map: Record<string, {count:number; totalSat:number; satCount:number}> = {};
    related.forEach(d => {
      const k = d.selectedOption.text;
      if (!map[k]) map[k] = { count:0, totalSat:0, satCount:0 };
      map[k].count++;
      if (d.satisfaction) { map[k].totalSat += d.satisfaction; map[k].satCount++; }
    });
    return dec.options.map(opt => {
      const s = map[opt.text] || { count:0, totalSat:0, satCount:0 };
      return {
        text: opt.text, count: s.count,
        percent: total > 0 ? Math.round(s.count/total*100) : 0,
        avgSat: s.satCount > 0 ? Math.round(s.totalSat/s.satCount*10)/10 : null,
        isChosen: opt.text === dec.selectedOption.text
      };
    }).sort((a,b) => b.count - a.count);
  };

  // 按问题文本合并，保留该问题下所有记录（按时间倒序）
  const questionGroups: { question: string; records: DecisionRecord[] }[] = [];
  const qSeen = new Map<string, DecisionRecord[]>();
  [...decisions].sort((a,b) => b.timestamp - a.timestamp).forEach(d => {
    if (!qSeen.has(d.question)) { qSeen.set(d.question, []); }
    qSeen.get(d.question)!.push(d);
  });
  qSeen.forEach((records, question) => questionGroups.push({ question, records }));
  // 按最新记录时间排序
  questionGroups.sort((a,b) => b.records[0].timestamp - a.records[0].timestamp);

  const satColor = (s?: number | null) => s ? (s >= 4 ? M.primary : s >= 3 ? '#F0A96C' : M.error) : M.muted;

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="420px" noPadding>
      {/* 标题栏 */}
      <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${M.border}` }}>
        <ModalTitle onClose={onClose}>🎯 决策历史</ModalTitle>
        <div style={{ fontSize: 13, color: M.muted, marginTop: -12 }}>共 {questionGroups.length} 个问题 · {decisions.length} 条记录</div>
      </div>

      {/* 列表区 */}
      <div style={{ padding: '12px 16px', maxHeight: '55vh', overflowY: 'auto' }}>
        {decisions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: M.muted }}>
            <div style={{ fontSize: 44, marginBottom: 10 }}>🤔</div>
            <div style={{ fontSize: 15, fontWeight: 500 }}>暂无决策记录</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>点击事件卡片中的「🎯 决策」开始使用</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {questionGroups.map(({ question, records }) => {
              const groupKey = `q_${question}`;
              const isExp = expanded === groupKey;
              const stats = isExp ? getStats(records[0]) : [];
              // 最新一次的选择
              const latest = records[0];
              // 找出历史最佳（满分最高）
              const bestRecord = [...records].filter(r => r.satisfaction).sort((a,b) => (b.satisfaction||0)-(a.satisfaction||0))[0];
              return (
                <div key={groupKey} style={{
                  borderRadius: 14, overflow: 'hidden',
                  border: `1.5px solid ${isExp ? '#9b59b630' : M.border}`,
                  boxShadow: isExp ? '0 4px 16px rgba(0,0,0,0.07)' : M.shadow,
                  background: M.surface, transition: 'all 0.2s'
                }}>
                  {/* 卡片头 */}
                  <div style={{ padding: '12px 14px', cursor: 'pointer' }}
                    onClick={() => setExpanded(isExp ? null : groupKey)}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {/* 问题标题 */}
                        <div style={{ fontSize: 14, fontWeight: 600, color: M.text, marginBottom: 6, lineHeight: 1.3 }}>
                          {question}
                        </div>
                        {/* 最近一次结果 */}
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 5 }}>
                          <Chip active color="#9b59b6">🎯 {latest.selectedOption.text}</Chip>
                          {latest.satisfaction && (
                            <span style={{ fontSize: 12, color: satColor(latest.satisfaction) }}>
                              {'⭐'.repeat(latest.satisfaction)}
                            </span>
                          )}
                          {records.length > 1 && (
                            <span style={{ fontSize: 11, color: M.muted, background: M.primary+'10', borderRadius: 10, padding: '2px 7px' }}>
                              共 {records.length} 次
                            </span>
                          )}
                        </div>
                        {/* 历史选择时间副标题 */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {records.slice(0, 5).map((r, ri) => (
                            <span key={r.id} style={{
                              fontSize: 10, color: ri === 0 ? M.primary : M.muted,
                              background: ri === 0 ? M.primary+'12' : M.bg,
                              borderRadius: 8, padding: '2px 6px',
                              fontWeight: ri === 0 ? 500 : 400
                            }}>
                              {fmt(r.timestamp)} {fmtTime(r.timestamp)}
                            </span>
                          ))}
                          {records.length > 5 && (
                            <span style={{ fontSize: 10, color: M.muted, padding: '2px 4px' }}>+{records.length - 5}条</span>
                          )}
                        </div>
                      </div>

                      {/* 箭头 */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span style={{ color: M.muted, fontSize: 18, display: 'inline-block', transform: isExp ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>›</span>
                      </div>
                    </div>
                  </div>

                  {/* 展开详情 */}
                  {isExp && (
                    <div style={{ padding: '12px 14px 14px', borderTop: `1px solid ${M.border}` }}>
                      {/* 选项统计 */}
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#7b2fa8', marginBottom: 10 }}>📊 各选项统计</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {stats.map((opt, i) => (
                          <div key={i}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                                {opt.isChosen && <span style={{ fontSize: 12 }}>🎯</span>}
                                <span style={{ fontSize: 13, fontWeight: opt.isChosen ? 600 : 400, color: opt.isChosen ? '#7b2fa8' : M.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{opt.text}</span>
                              </div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, marginLeft: 8 }}>
                                {opt.avgSat !== null && <span style={{ fontSize: 11, color: satColor(opt.avgSat) }}>均{opt.avgSat}★</span>}
                                <span style={{ fontSize: 11, color: M.muted, fontWeight: 500 }}>{opt.count}次 ({opt.percent}%)</span>
                              </div>
                            </div>
                            <div style={{ height: 5, borderRadius: 3, background: '#EEF2F0', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${opt.percent}%`, borderRadius: 3, background: opt.isChosen ? '#9b59b6' : M.primary + '70', transition: 'width 0.5s' }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* 每条记录列表 */}
                      <div style={{ marginTop: 14 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 8 }}>📋 全部记录</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {records.map(dec => (
                            <div key={dec.id} style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              padding: '7px 10px', borderRadius: 10,
                              background: M.bg, border: `1px solid ${M.border}`
                            }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <Chip active={true} color="#9b59b6" style={{ fontSize: 11 }}>🎯 {dec.selectedOption.text}</Chip>
                                  {dec.satisfaction && <span style={{ fontSize: 11, color: satColor(dec.satisfaction) }}>{'⭐'.repeat(dec.satisfaction)}</span>}
                                </div>
                                <div style={{ fontSize: 10, color: M.muted, marginTop: 3 }}>
                                  {fmt(dec.timestamp)} {fmtTime(dec.timestamp)} · {dec.eventTitle}
                                </div>
                                {dec.feedback && (
                                  <div style={{ fontSize: 11, color: M.text, fontStyle: 'italic', marginTop: 2, opacity: 0.7 }}>
                                    💬 {dec.feedback}
                                  </div>
                                )}
                              </div>
                              {/* 删除单条 */}
                              <div style={{ flexShrink: 0, marginLeft: 8 }}>
                                {confirmDel === dec.id ? (
                                  <div style={{ display: 'flex', gap: 4 }}>
                                    <button onClick={e => { e.stopPropagation(); onDelete(dec.id); setConfirmDel(null); }}
                                      style={{ background: M.error, color: '#fff', border: 'none', borderRadius: 20, padding: '3px 8px', fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>删除</button>
                                    <button onClick={e => { e.stopPropagation(); setConfirmDel(null); }}
                                      style={{ background: M.border, color: M.muted, border: 'none', borderRadius: 20, padding: '3px 8px', fontSize: 10, cursor: 'pointer' }}>取消</button>
                                  </div>
                                ) : (
                                  <button onClick={e => { e.stopPropagation(); setConfirmDel(dec.id); }}
                                    style={{ width: 24, height: 24, borderRadius: '50%', background: M.error+'18', border: 'none', color: M.error, cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    🗑️
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <ModalBtn variant="ghost" fullWidth
                        style={{ marginTop: 12, fontSize: 13 }}
                        onClick={() => {
                          const d = new Date(latest.timestamp);
                          const ds = `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')}`;
                          onNavigateToEvent(latest.eventId, ds); onClose();
                        }}
                      >📅 查看关联事件</ModalBtn>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 底部统计 */}
      {decisions.length > 0 && (
        <div style={{ padding: '12px 24px 20px', borderTop: `1px solid ${M.border}`, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
          {[
            { val: decisions.length, label: '总决策数', color: '#9b59b6' },
            { val: decisions.filter(d => (d.satisfaction||0) >= 4).length, label: '满意决策', color: M.primary },
            { val: (() => { const r = decisions.filter(d=>d.satisfaction); return r.length ? (r.reduce((s,d)=>s+(d.satisfaction||0),0)/r.length).toFixed(1) : '-'; })(), label: '平均评分', color: M.secondary }
          ].map(item => (
            <div key={item.label} style={{ padding: '8px 4px', borderRadius: 10, background: M.bg }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: item.color }}>{item.val}</div>
              <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>{item.label}</div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};