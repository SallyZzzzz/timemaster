import React, { useState, useEffect } from 'react';
import { Event, EventType, timeUtils, getTextColorForBg, DEFAULT_EVENT_TYPES, resolveTypeColor } from '../types';
import { Modal, ModalTitle, ModalBtn, ModalInput, M } from './Modal';
import { VoiceTitleInput } from './VoiceTitleInput';
import { ColorPicker, ColorSelection } from './ColorPicker';

function typeToColorSel(t: EventType): ColorSelection {
  return { hueId: t.hueId || 'blue', lightness: t.lightness ?? 30, color: t.color };
}

interface AddEventDialogProps {
  isOpen: boolean;
  startTime?: number;
  eventTypes?: EventType[];
  onClose: () => void;
  onSave: (event: Omit<Event, 'id' | 'status' | 'createdAt'>) => void;
  onManageTypes?: () => void;
  editEvent?: Event | null;
}

export const AddEventDialog: React.FC<AddEventDialogProps> = ({
  isOpen,
  startTime = timeUtils.getCurrentMinutes(),
  eventTypes = DEFAULT_EVENT_TYPES,
  onClose,
  onSave,
  onManageTypes,
  editEvent = null,
}) => {
  const [title, setTitle] = useState('');
  const [typeId, setTypeId] = useState(eventTypes[0]?.id || 'default');
  const [duration, setDuration] = useState(60);
  const [eventStartTime, setEventStartTime] = useState(timeUtils.alignToGrid(startTime));
  const [difficulty, setDifficulty] = useState<'normal' | 'hard'>('normal');
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);

  // ── 内联类型管理状态 ──
  const [inlineTypes, setInlineTypes] = useState<EventType[]>(eventTypes);
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editTypeName, setEditTypeName] = useState('');
  const [editColorSel, setEditColorSel] = useState<ColorSelection>({ hueId: 'blue', lightness: 30, color: '#7BC5AE' });
  const [confirmDelTypeId, setConfirmDelTypeId] = useState<string | null>(null);
  const [isAddingType, setIsAddingType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const DEFAULT_NEW_COLOR: ColorSelection = { hueId: 'blue', lightness: 30, color: resolveTypeColor('blue', 30) };
  const [newColorSel, setNewColorSel] = useState<ColorSelection>(DEFAULT_NEW_COLOR);

  // 初始化 / 重置表单
  useEffect(() => {
    if (isOpen) {
      if (editEvent) {
        setTitle(editEvent.title);
        setTypeId(editEvent.typeId || eventTypes[0]?.id || 'default');
        setDuration(editEvent.duration);
        setEventStartTime(editEvent.startTime);
        setDifficulty((editEvent as any).difficulty || 'normal');
      } else {
        setTitle('');
        setTypeId(eventTypes[0]?.id || 'default');
        setDuration(60);
        setEventStartTime(timeUtils.alignToGrid(startTime));
        setDifficulty('normal');
      }
      setShowTypeDropdown(false);
    }
  }, [isOpen, editEvent, startTime]); // eslint-disable-line react-hooks/exhaustive-deps

  // 同步外部 eventTypes → inlineTypes，确保 typeId 有效
  useEffect(() => {
    setInlineTypes(eventTypes);
    if (eventTypes.length > 0 && !eventTypes.find(t => t.id === typeId)) {
      setTypeId(eventTypes[0].id);
    }
  }, [eventTypes]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const updated = inlineTypes.map(t =>
      t.id === editingTypeId
        ? { ...t, name: editTypeName.trim(), color: editColorSel.color, hueId: editColorSel.hueId, lightness: editColorSel.lightness }
        : t
    );
    saveInlineTypes(updated);
    setEditingTypeId(null);
  };

  const addInlineType = () => {
    if (!newTypeName.trim()) return;
    const nt: EventType = {
      id: `type_${Date.now()}`, name: newTypeName.trim(),
      color: newColorSel.color, hueId: newColorSel.hueId, lightness: newColorSel.lightness,
    };
    const updated = [...inlineTypes, nt];
    saveInlineTypes(updated);
    setTypeId(nt.id);
    setNewTypeName('');
    setIsAddingType(false);
  };

  const deleteInlineType = (id: string) => {
    const updated = inlineTypes.filter(t => t.id !== id);
    const defaultId = updated.find(t => t.isDefault)?.id || updated[0]?.id;
    saveInlineTypes(updated);
    if (typeId === id) setTypeId(defaultId || 'default');
    setConfirmDelTypeId(null);
  };

  const selectedType = eventTypes.find(t => t.id === typeId) || eventTypes[0] || DEFAULT_EVENT_TYPES[0];

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      startTime: eventStartTime,
      duration,
      category: 'other',
      color: selectedType.color,
      typeId: selectedType.id,
      difficulty,
      points: difficulty === 'hard' ? 10 : 1,
    } as any);
    onClose();
  };

  const durationOptions = [
    { value: 15, label: '15分钟' }, { value: 30, label: '30分钟' },
    { value: 45, label: '45分钟' }, { value: 60, label: '1小时' },
    { value: 90, label: '1.5小时' }, { value: 120, label: '2小时' },
    { value: 180, label: '3小时' }, { value: 240, label: '4小时' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="400px">
      <ModalTitle onClose={onClose}>{editEvent ? '✏️ 编辑事件' : '➕ 添加新事件'}</ModalTitle>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* 事件标题 */}
        <div>
          <label style={{ display: 'block', fontSize: 13, color: M.muted, fontWeight: 500, marginBottom: 6 }}>
            事件标题
          </label>
          <VoiceTitleInput
            value={title}
            onChange={setTitle}
            placeholder="输入事件标题"
            autoFocus
          />
        </div>

        {/* 事件类型（下拉选择） */}
        <div style={{ position: 'relative' }}>
          <label style={{ display: 'block', fontSize: 13, color: M.muted, fontWeight: 500, marginBottom: 6 }}>
            事件类型
          </label>

          {/* 触发按钮 */}
          <button
            onClick={() => setShowTypeDropdown(v => !v)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: M.radiusSm,
              border: `1.5px solid ${showTypeDropdown ? M.primary : M.border}`,
              background: M.bg, cursor: 'pointer', textAlign: 'left',
              transition: 'border-color 0.2s',
            }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
              backgroundColor: selectedType.color,
              boxShadow: `0 2px 6px ${selectedType.color}60`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: '#FFFFFF',
            }}>
              {selectedType.name.charAt(0)}
            </div>
            <span style={{ flex: 1, fontSize: 15, color: M.text, fontWeight: 500 }}>{selectedType.name}</span>
            <span style={{
              color: M.muted, fontSize: 14, display: 'inline-block',
              transform: showTypeDropdown ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}>▾</span>
          </button>

          {/* 下拉列表 */}
          {showTypeDropdown && (
            <>
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 200,
                background: M.surface, borderRadius: 14, boxShadow: M.shadow,
                border: `1.5px solid ${M.border}`, overflow: 'hidden',
              }}>
                <div style={{ padding: '6px 12px 4px', fontSize: 11, color: M.primary, background: M.primary + '0a', fontWeight: 500 }}>
                  选择类型
                </div>

                {/* ── 类型列表，每行右侧有 ✏️ ── */}
                {inlineTypes.map(t => {
                  const isSelected = t.id === typeId;
                  const isEd = editingTypeId === t.id;
                  return (
                    <div key={t.id} style={{ borderTop: `1px solid ${M.border}` }}>
                      {isEd ? (
                        /* 编辑模式：内联展开 */
                        <div style={{ padding: '10px 12px', background: M.primary + '05' }}
                          onClick={e => e.stopPropagation()}>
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
                            <ModalBtn variant="ghost" style={{ flex: 1, padding: '6px', fontSize: 12 }}
                              onClick={() => setEditingTypeId(null)}>取消</ModalBtn>
                            <ModalBtn variant="primary" style={{ flex: 1, padding: '6px', fontSize: 12 }}
                              onClick={commitEditType} disabled={!editTypeName.trim()}>保存</ModalBtn>
                          </div>
                        </div>
                      ) : (
                        /* 正常行 */
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          background: isSelected ? M.primary + '10' : 'transparent',
                          transition: 'background 0.15s',
                        }}>
                          {/* 左侧可点击区域：选中类型 */}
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
                          {/* 右侧编辑按钮 */}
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

                {/* ── 底部：添加新类型 ── */}
                <div style={{ borderTop: `1.5px solid ${M.border}` }} onClick={e => e.stopPropagation()}>
                  {isAddingType ? (
                    /* 新增表单，预填默认类型颜色 */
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
              {/* 点击外部关闭（用 onMouseDown 避免与菜单内部 onClick 冲突） */}
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 199 }}
                onMouseDown={() => { setShowTypeDropdown(false); setEditingTypeId(null); setIsAddingType(false); }}
              />
            </>
          )}
        </div>

        {/* 开始时间 + 持续时间 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: M.muted, fontWeight: 500, marginBottom: 6 }}>开始时间</label>
            <input
              type="time"
              value={timeUtils.minutesToTimeString(eventStartTime)}
              onChange={e => setEventStartTime(timeUtils.alignToGrid(timeUtils.timeStringToMinutes(e.target.value)))}
              style={{
                width: '100%', border: `1.5px solid ${M.border}`, borderRadius: M.radiusSm,
                padding: '10px 12px', fontSize: 15, color: M.text, background: M.bg, boxSizing: 'border-box',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: M.muted, fontWeight: 500, marginBottom: 6 }}>持续时间</label>
            <select
              value={duration}
              onChange={e => setDuration(parseInt(e.target.value))}
              style={{
                width: '100%', border: `1.5px solid ${M.border}`, borderRadius: M.radiusSm,
                padding: '10px 12px', fontSize: 14, color: M.text, background: M.bg, boxSizing: 'border-box',
              }}
            >
              {durationOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* 难度等级 */}
        <div>
          <label style={{ display: 'block', fontSize: 13, color: M.muted, fontWeight: 500, marginBottom: 8 }}>难度等级</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { val: 'normal', label: '普通', icon: '📝', pts: '1积分' },
              { val: 'hard',   label: '高难度', icon: '🔥', pts: '10积分' },
            ].map(opt => (
              <button
                key={opt.val}
                onClick={() => setDifficulty(opt.val as 'normal' | 'hard')}
                style={{
                  flex: 1, padding: '10px', borderRadius: 12, cursor: 'pointer',
                  border: `1.5px solid ${difficulty === opt.val ? M.primary : M.border}`,
                  background: difficulty === opt.val ? M.primary + '14' : M.bg,
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: 18 }}>{opt.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: difficulty === opt.val ? M.primary : M.text }}>{opt.label}</div>
                <div style={{ fontSize: 11, color: M.muted }}>{opt.pts}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <ModalBtn variant="ghost" style={{ flex: 1 }} onClick={onClose}>取消</ModalBtn>
          <ModalBtn variant="primary" style={{ flex: 2 }} onClick={handleSave} disabled={!title.trim()}>
            {editEvent ? '保存修改' : '✅ 添加事件'}
          </ModalBtn>
        </div>

      </div>
    </Modal>
  );
};