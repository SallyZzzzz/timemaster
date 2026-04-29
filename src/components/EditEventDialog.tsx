import React, { useState, useEffect } from 'react';
import { Event, EventType, timeUtils, DEFAULT_EVENT_TYPES, resolveTypeColor } from '../types';
import { Modal, ModalTitle, ModalBtn, ModalInput, M } from './Modal';
import { ColorPicker, ColorSelection } from './ColorPicker';
import { VoiceTitleInput } from './VoiceTitleInput';

// ── 复用 AddEventDialog 的工具函数 ──
function typeToColorSel(t: EventType): ColorSelection {
  return { hueId: t.hueId || 'blue', lightness: t.lightness ?? 30, color: t.color };
}
const DEFAULT_NEW_COLOR: ColorSelection = { hueId: 'blue', lightness: 30, color: resolveTypeColor('blue', 30) };

interface EditEventDialogProps {
  isOpen: boolean;
  event: Event | null;
  eventTypes?: EventType[];
  onClose: () => void;
  onSave: (eventData: Omit<Event, 'id' | 'createdAt'>) => void;
  onDelete: () => void;
  onOpenDecisionHelper?: (eventId: string, eventTitle: string) => void;
}

export const EditEventDialog: React.FC<EditEventDialogProps> = ({
  isOpen, event, eventTypes = DEFAULT_EVENT_TYPES,
  onClose, onSave, onDelete, onOpenDecisionHelper
}) => {
  const [title, setTitle]             = useState('');
  const [typeId, setTypeId]           = useState(eventTypes[0]?.id || 'default');
  const [duration, setDuration]       = useState(60);
  const [startTime, setStartTime]     = useState(0);
  const [difficulty, setDifficulty]   = useState<'normal' | 'hard'>('normal');
  const [status, setStatus]           = useState<Event['status']>('pending');

  // ── 类型下拉 & 内联管理（与 AddEventDialog 完全一致）──
  const [showTypeDropdown, setShowTypeDropdown]   = useState(false);
  const [inlineTypes, setInlineTypes]             = useState<EventType[]>(eventTypes);
  const [editingTypeId, setEditingTypeId]         = useState<string | null>(null);
  const [editTypeName, setEditTypeName]           = useState('');
  const [editColorSel, setEditColorSel]           = useState<ColorSelection>(DEFAULT_NEW_COLOR);
  const [isAddingType, setIsAddingType]           = useState(false);
  const [newTypeName, setNewTypeName]             = useState('');
  const [newColorSel, setNewColorSel]             = useState<ColorSelection>(DEFAULT_NEW_COLOR);
  const [confirmDelId, setConfirmDelId]           = useState(false);

  // 回填事件数据
  useEffect(() => {
    if (isOpen && event) {
      setTitle(event.title);
      setTypeId(event.typeId || eventTypes[0]?.id || 'default');
      setDuration(event.duration);
      setStartTime(event.startTime);
      setDifficulty((event as any).difficulty || 'normal');
      setStatus(event.status);
      setShowTypeDropdown(false);
      setEditingTypeId(null);
      setIsAddingType(false);
      setConfirmDelId(false);
    }
  }, [isOpen, event]); // eslint-disable-line

  // 同步外部 eventTypes
  useEffect(() => {
    setInlineTypes(eventTypes);
    if (eventTypes.length > 0 && !eventTypes.find(t => t.id === typeId)) {
      setTypeId(eventTypes[0].id);
    }
  }, [eventTypes]); // eslint-disable-line

  // 保存类型并广播
  const saveInlineTypes = (updated: EventType[]) => {
    const hasDefault = updated.some(t => t.isDefault);
    const final = hasDefault ? updated : [DEFAULT_EVENT_TYPES[0], ...updated];
    setInlineTypes(final);
    localStorage.setItem('timeblocks_event_types', JSON.stringify(final));
    window.dispatchEvent(new CustomEvent('eventTypesUpdated', { detail: final }));
  };

  const commitEditType = () => {
    if (!editTypeName.trim()) return;
    saveInlineTypes(inlineTypes.map(t =>
      t.id === editingTypeId
        ? { ...t, name: editTypeName.trim(), color: editColorSel.color, hueId: editColorSel.hueId, lightness: editColorSel.lightness }
        : t
    ));
    setEditingTypeId(null);
  };

  const addInlineType = () => {
    if (!newTypeName.trim()) return;
    const nt: EventType = {
      id: `type_${Date.now()}`, name: newTypeName.trim(),
      color: newColorSel.color, hueId: newColorSel.hueId, lightness: newColorSel.lightness,
    };
    saveInlineTypes([...inlineTypes, nt]);
    setTypeId(nt.id);
    setNewTypeName('');
    setIsAddingType(false);
    setNewColorSel(DEFAULT_NEW_COLOR);
  };

  const selectedType = inlineTypes.find(t => t.id === typeId) || inlineTypes[0] || DEFAULT_EVENT_TYPES[0];

  const handleSave = () => {
    if (!title.trim() || !event) return;
    onSave({
      title: title.trim(),
      startTime,
      duration,
      category: (event as any).category || 'other',
      color: selectedType.color,
      typeId: selectedType.id,
      status,
      originalDate: event.originalDate,
      difficulty,
      points: difficulty === 'hard' ? 10 : 1,
    } as any);
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm('确定要删除这个事件吗？')) { onDelete(); onClose(); }
  };

  if (!isOpen || !event) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="420px">
      <ModalTitle>编辑事件</ModalTitle>

      {/* ── 标题 ── */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>事件标题</div>
        <VoiceTitleInput
          value={title}
          onChange={setTitle}
          placeholder="输入事件标题"
          autoFocus
        />
      </div>

      {/* ── 时间 & 时长 ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>开始时间</div>
          <ModalInput
            type="time"
            value={timeUtils.minutesToTimeString(startTime)}
            onChange={e => setStartTime(timeUtils.timeStringToMinutes(e.target.value))}
          />
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>持续时长</div>
          <select
            value={duration}
            onChange={e => setDuration(parseInt(e.target.value))}
            style={{
              width: '100%', padding: '10px 12px', borderRadius: 10,
              border: `1.5px solid ${M.border}`, background: M.surface,
              color: M.text, fontSize: 14, outline: 'none',
            }}
          >
            {[15,30,45,60,90,120,180].map(v => (
              <option key={v} value={v}>{v < 60 ? `${v}分钟` : `${v/60}小时`}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── 难度 ── */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>难度等级</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {([
            { val: 'normal', label: '普通', icon: '📝', pts: '1积分' },
            { val: 'hard',   label: '高难度', icon: '🔥', pts: '10积分' },
          ] as const).map(opt => (
            <button
              key={opt.val}
              onClick={() => setDifficulty(opt.val)}
              style={{
                flex: 1, padding: '9px 10px', borderRadius: 10, cursor: 'pointer',
                border: `1.5px solid ${difficulty === opt.val ? M.primary : M.border}`,
                background: difficulty === opt.val ? M.primary + '10' : M.surface,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16 }}>{opt.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: difficulty === opt.val ? M.primary : M.text }}>{opt.label}</span>
              <span style={{ fontSize: 10, color: M.muted }}>{opt.pts}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── 事件类型（复用 AddEventDialog 下拉逻辑）── */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>事件类型</div>
        <div style={{ position: 'relative' }}>
          {/* 触发按钮 */}
          <button
            onClick={e => { e.stopPropagation(); setShowTypeDropdown(v => !v); setEditingTypeId(null); setIsAddingType(false); }}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: 10,
              border: `1.5px solid ${showTypeDropdown ? M.primary : M.border}`,
              background: M.surface, cursor: 'pointer', textAlign: 'left',
              transition: 'border-color 0.15s',
            }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
              backgroundColor: selectedType.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: '#FFFFFF',
              boxShadow: `0 2px 6px ${selectedType.color}50`,
            }}>{selectedType.name.charAt(0)}</div>
            <span style={{ flex: 1, fontSize: 14, color: M.text, fontWeight: 500 }}>{selectedType.name}</span>
            <span style={{
              fontSize: 12, color: M.muted,
              display: 'inline-block',
              transform: showTypeDropdown ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}>▾</span>
          </button>

          {/* 下拉菜单 */}
          {showTypeDropdown && (
            <>
              <div style={{
                position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
                background: M.surface, borderRadius: 12,
                border: `1.5px solid ${M.border}`,
                boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
                zIndex: 200, overflow: 'hidden',
                maxHeight: 360, overflowY: 'auto',
              }}>
                <div style={{ padding: '6px 12px 4px', fontSize: 11, color: M.primary, background: M.primary + '0a', fontWeight: 500 }}>
                  选择类型
                </div>

                {inlineTypes.map(t => {
                  const isSelected = t.id === typeId;
                  const isEd = editingTypeId === t.id;
                  return (
                    <div key={t.id} style={{ borderTop: `1px solid ${M.border}` }}>
                      {isEd ? (
                        <div style={{ padding: '10px 12px', background: M.primary + '05' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                            <ModalInput value={editTypeName} onChange={e => setEditTypeName(e.target.value)}
                              placeholder="类型名称" style={{ flex: 1, padding: '6px 10px', fontSize: 13 }} autoFocus />
                            <div style={{
                              width: 34, height: 34, borderRadius: 8, flexShrink: 0, backgroundColor: editColorSel.color,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 12, fontWeight: 700, color: '#FFFFFF',
                            }}>{editTypeName.charAt(0) || 'A'}</div>
                          </div>
                          <ColorPicker value={editColorSel} onChange={setEditColorSel} />
                          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                            <ModalBtn variant="ghost" style={{ flex: 1, padding: '6px', fontSize: 12 }} onClick={() => setEditingTypeId(null)}>取消</ModalBtn>
                            <ModalBtn variant="primary" style={{ flex: 1, padding: '6px', fontSize: 12 }} onClick={commitEditType} disabled={!editTypeName.trim()}>保存</ModalBtn>
                          </div>
                        </div>
                      ) : (
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          background: isSelected ? M.primary + '10' : 'transparent',
                          transition: 'background 0.15s',
                        }}>
                          <button
                            onClick={() => { setTypeId(t.id); setShowTypeDropdown(false); setEditingTypeId(null); setIsAddingType(false); }}
                            style={{
                              flex: 1, display: 'flex', alignItems: 'center', gap: 10,
                              padding: '9px 0 9px 14px', border: 'none', cursor: 'pointer',
                              background: 'transparent', textAlign: 'left',
                            }}
                          >
                            <div style={{
                              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                              backgroundColor: t.color, boxShadow: `0 2px 6px ${t.color}50`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 11, fontWeight: 700, color: '#FFFFFF',
                            }}>{t.name.charAt(0)}</div>
                            <span style={{ flex: 1, fontSize: 14, color: M.text, fontWeight: isSelected ? 600 : 400 }}>
                              {t.name}
                              {t.isDefault && <span style={{ fontSize: 10, color: M.primary, marginLeft: 4 }}>默认</span>}
                            </span>
                            {isSelected && <span style={{ color: M.primary, fontSize: 14 }}>✓</span>}
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); setEditingTypeId(t.id); setEditTypeName(t.name); setEditColorSel(typeToColorSel(t)); setIsAddingType(false); }}
                            style={{
                              width: 32, height: 32, marginRight: 10, borderRadius: '50%',
                              background: M.primary + '14', border: 'none',
                              color: M.primary, cursor: 'pointer', fontSize: 13,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            }}
                          >✏️</button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 底部：添加新类型 */}
                <div style={{ borderTop: `1.5px solid ${M.border}` }} onClick={e => e.stopPropagation()}>
                  {isAddingType ? (
                    <div style={{ padding: '10px 12px 12px', background: M.bg }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: M.primary, marginBottom: 8 }}>✨ 新建类型</div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <ModalInput value={newTypeName} onChange={e => setNewTypeName(e.target.value)}
                          placeholder="类型名称（如：工作）" style={{ flex: 1, padding: '6px 10px', fontSize: 13 }} autoFocus />
                        <div style={{
                          width: 34, height: 34, borderRadius: 8, flexShrink: 0, backgroundColor: newColorSel.color,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 700, color: '#FFFFFF',
                        }}>{newTypeName.charAt(0) || '默'}</div>
                      </div>
                      <ColorPicker value={newColorSel} onChange={setNewColorSel} />
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <ModalBtn variant="ghost" style={{ flex: 1, padding: '6px', fontSize: 12 }}
                          onClick={() => { setIsAddingType(false); setNewTypeName(''); setNewColorSel(DEFAULT_NEW_COLOR); }}>取消</ModalBtn>
                        <ModalBtn variant="primary" style={{ flex: 1, padding: '6px', fontSize: 12 }}
                          onClick={addInlineType} disabled={!newTypeName.trim()}>添加</ModalBtn>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={e => { e.stopPropagation(); setIsAddingType(true); setEditingTypeId(null); setNewColorSel(DEFAULT_NEW_COLOR); }}
                      style={{
                        width: '100%', padding: '10px 14px', border: 'none',
                        background: M.bg, color: M.primary,
                        fontSize: 13, fontWeight: 500, cursor: 'pointer', textAlign: 'left',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 16 }}>➕</span> 添加类型
                    </button>
                  )}
                </div>
              </div>
              {/* 点击外部关闭 */}
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 199 }}
                onMouseDown={() => { setShowTypeDropdown(false); setEditingTypeId(null); setIsAddingType(false); }}
              />
            </>
          )}
        </div>
      </div>

      {/* ── 决策助手入口 ── */}
      {onOpenDecisionHelper && (
        <div style={{
          marginBottom: 18, padding: '12px 14px', borderRadius: 12,
          background: `linear-gradient(135deg, #f3e8ff, #e8f0ff)`,
          border: '1.5px solid #d8b4fe',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#7c3aed', marginBottom: 2 }}>🤔 需要做决策？</div>
            <div style={{ fontSize: 11, color: '#9333ea' }}>使用微决策助手帮你轻松选择方案</div>
          </div>
          <ModalBtn
            variant="primary"
            style={{ padding: '8px 14px', fontSize: 13, flexShrink: 0, background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}
            onClick={() => { if (event && title.trim()) { onOpenDecisionHelper(event.id, title); onClose(); } }}
          >🎯 开始决策</ModalBtn>
        </div>
      )}

      {/* ── 操作按钮 ── */}
      <div style={{ display: 'flex', gap: 8 }}>
        {confirmDelId ? (
          <>
            <div style={{ fontSize: 13, color: M.error, flex: 1, display: 'flex', alignItems: 'center' }}>确认删除？</div>
            <ModalBtn variant="ghost" style={{ padding: '10px 14px' }} onClick={() => setConfirmDelId(false)}>取消</ModalBtn>
            <ModalBtn variant="primary" style={{ padding: '10px 14px', background: M.error }} onClick={handleDelete}>删除</ModalBtn>
          </>
        ) : (
          <>
            <ModalBtn variant="ghost" style={{ padding: '10px 14px' }} onClick={() => setConfirmDelId(true)}>🗑️</ModalBtn>
            <ModalBtn variant="secondary" style={{ flex: 1 }} onClick={onClose}>取消</ModalBtn>
            <ModalBtn variant="primary" style={{ flex: 1 }} onClick={handleSave} disabled={!title.trim()}>保存</ModalBtn>
          </>
        )}
      </div>
    </Modal>
  );
};