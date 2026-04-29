import React, { useState } from 'react';
import { EventType, PRESET_COLORS, getTextColorForBg } from '../types';
import { Modal, ModalTitle, ModalBtn, ModalInput, M } from './Modal';

interface EventTypeManagerProps {
  isOpen: boolean;
  eventTypes: EventType[];
  onClose: () => void;
  onSave: (types: EventType[]) => void;
}

export const EventTypeManager: React.FC<EventTypeManagerProps> = ({
  isOpen, eventTypes, onClose, onSave
}) => {
  const [types, setTypes] = useState<EventType[]>(eventTypes);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(PRESET_COLORS[0]);
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[1]);

  // 同步外部 eventTypes → 内部 state
  React.useEffect(() => {
    if (isOpen) setTypes(eventTypes);
  }, [isOpen, eventTypes]);

  const startEdit = (t: EventType) => {
    setEditingId(t.id);
    setEditName(t.name);
    setEditColor(t.color);
    setIsAdding(false);
  };

  const confirmEdit = () => {
    if (!editName.trim()) return;
    const updated = types.map(t =>
      t.id === editingId ? { ...t, name: editName.trim(), color: editColor } : t
    );
    setTypes(updated);
    setEditingId(null);
  };

  const deleteType = (id: string) => {
    const updated = types.filter(t => t.id !== id);
    setTypes(updated);
    setConfirmDelId(null);
    onSave(updated); // 立即保存，方便外层迁移事件
  };

  const addType = () => {
    if (!newName.trim()) return;
    const newType: EventType = {
      id: `type_${Date.now()}`,
      name: newName.trim(),
      color: newColor,
    };
    const updated = [...types, newType];
    setTypes(updated);
    setNewName('');
    setNewColor(PRESET_COLORS[1]);
    setIsAdding(false);
  };

  const handleSaveAll = () => {
    if (editingId) confirmEdit();
    onSave(types);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="400px">
      <ModalTitle onClose={onClose}>🎨 管理事件类型</ModalTitle>

      {/* 已有类型列表 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
        {types.map(t => {
          const isEditing = editingId === t.id;
          const textColor = getTextColorForBg(t.color);
          return (
            <div key={t.id} style={{
              borderRadius: 14, border: `1.5px solid ${isEditing ? M.primary + '60' : M.border}`,
              background: isEditing ? M.primary + '06' : M.surface,
              overflow: 'hidden', transition: 'all 0.2s'
            }}>
              {isEditing ? (
                /* 编辑模式 */
                <div style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <ModalInput
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      placeholder="类型名称"
                      style={{ flex: 1, padding: '8px 12px', fontSize: 14 }}
                      autoFocus
                    />
                    {/* 当前颜色预览 */}
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                      backgroundColor: editColor, border: `2px solid ${M.border}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, color: getTextColorForBg(editColor), fontWeight: 700
                    }}>A</div>
                  </div>
                  {/* 色板 */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {PRESET_COLORS.map(c => (
                      <button key={c} onClick={() => setEditColor(c)} style={{
                        width: 28, height: 28, borderRadius: 8,
                        backgroundColor: c, border: editColor === c ? `2.5px solid ${M.text}` : `2px solid transparent`,
                        cursor: 'pointer', flexShrink: 0, transition: 'transform 0.15s',
                        transform: editColor === c ? 'scale(1.2)' : 'scale(1)'
                      }} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <ModalBtn variant="ghost" style={{ flex: 1, padding: '7px', fontSize: 13 }}
                      onClick={() => setEditingId(null)}>取消</ModalBtn>
                    <ModalBtn variant="primary" style={{ flex: 1, padding: '7px', fontSize: 13 }}
                      onClick={confirmEdit} disabled={!editName.trim()}>保存</ModalBtn>
                  </div>
                </div>
              ) : (
                /* 展示模式 */
                <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px', gap: 10 }}>
                  {/* 色块 */}
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                    backgroundColor: t.color, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 13, fontWeight: 700,
                    color: textColor, boxShadow: `0 2px 6px ${t.color}60`
                  }}>
                    {t.name.charAt(0)}
                  </div>
                  <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: M.text }}>
                    {t.name}
                    {t.isDefault && <span style={{ fontSize: 11, color: M.primary, marginLeft: 6, fontWeight: 400 }}>默认</span>}
                  </span>
                  {/* 操作按钮 */}
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button onClick={() => startEdit(t)} style={{
                      width: 30, height: 30, borderRadius: '50%',
                      background: M.primary + '18', border: 'none',
                      color: M.primary, cursor: 'pointer', fontSize: 13,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>✏️</button>
                    {!t.isDefault && (
                      confirmDelId === t.id ? (
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <button onClick={() => deleteType(t.id)} style={{
                            background: M.error, color: '#fff', border: 'none',
                            borderRadius: 20, padding: '4px 8px', fontSize: 11, fontWeight: 600, cursor: 'pointer'
                          }}>删除</button>
                          <button onClick={() => setConfirmDelId(null)} style={{
                            background: M.border, color: M.muted, border: 'none',
                            borderRadius: 20, padding: '4px 8px', fontSize: 11, cursor: 'pointer'
                          }}>取消</button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmDelId(t.id)} style={{
                          width: 30, height: 30, borderRadius: '50%',
                          background: M.error + '18', border: 'none',
                          color: M.error, cursor: 'pointer', fontSize: 13,
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>🗑️</button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 添加新类型 */}
      {isAdding ? (
        <div style={{
          borderRadius: 14, border: `1.5px dashed ${M.primary}80`,
          background: M.primary + '06', padding: '12px 14px', marginBottom: 16
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: M.primary, marginBottom: 10 }}>✨ 新建类型</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <ModalInput
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="类型名称（如：工作、咖啡）"
              style={{ flex: 1, padding: '8px 12px', fontSize: 14 }}
              autoFocus
            />
            <div style={{
              width: 40, height: 40, borderRadius: 10, flexShrink: 0,
              backgroundColor: newColor, border: `2px solid ${M.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, color: getTextColorForBg(newColor), fontWeight: 700
            }}>A</div>
          </div>
          {/* 色板 */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {PRESET_COLORS.map(c => (
              <button key={c} onClick={() => setNewColor(c)} style={{
                width: 28, height: 28, borderRadius: 8,
                backgroundColor: c, border: newColor === c ? `2.5px solid ${M.text}` : `2px solid transparent`,
                cursor: 'pointer', flexShrink: 0, transition: 'transform 0.15s',
                transform: newColor === c ? 'scale(1.2)' : 'scale(1)'
              }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <ModalBtn variant="ghost" style={{ flex: 1, padding: '7px', fontSize: 13 }}
              onClick={() => { setIsAdding(false); setNewName(''); }}>取消</ModalBtn>
            <ModalBtn variant="primary" style={{ flex: 1, padding: '7px', fontSize: 13 }}
              onClick={addType} disabled={!newName.trim()}>添加</ModalBtn>
          </div>
        </div>
      ) : (
        <button onClick={() => { setIsAdding(true); setEditingId(null); }}
          style={{
            width: '100%', padding: '10px', borderRadius: 14,
            border: `1.5px dashed ${M.primary}60`, background: M.primary + '08',
            color: M.primary, fontSize: 14, fontWeight: 500, cursor: 'pointer',
            transition: 'all 0.2s', marginBottom: 16
          }}
          onMouseEnter={e => (e.currentTarget.style.background = M.primary + '14')}
          onMouseLeave={e => (e.currentTarget.style.background = M.primary + '08')}
        >➕ 添加新类型</button>
      )}

      {/* 底部按钮 */}
      <ModalBtn variant="primary" fullWidth onClick={handleSaveAll}>
        ✅ 完成
      </ModalBtn>
    </Modal>
  );
};
