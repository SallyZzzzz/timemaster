import React, { useState, useEffect } from 'react';
import { EventType, timeUtils, DEFAULT_EVENT_TYPES } from '../types';
import { Modal, ModalTitle, ModalBtn, ModalInput, M } from './Modal';
import { VoiceParseResult } from '../hooks/useVoiceEvent';

interface VoiceConfirmDialogProps {
  result: VoiceParseResult | null;
  eventTypes: EventType[];
  onConfirm: (title: string, startTime: number, typeId: string) => void;
  onManual: () => void;   // 回退到手动创建
  onClose: () => void;
}

export const VoiceConfirmDialog: React.FC<VoiceConfirmDialogProps> = ({
  result, eventTypes, onConfirm, onManual, onClose
}) => {
  const types = eventTypes.length > 0 ? eventTypes : DEFAULT_EVENT_TYPES;
  const [title, setTitle]         = useState('');
  const [startTime, setStartTime] = useState(0);
  const [typeId, setTypeId]       = useState(types[0]?.id || 'default');

  useEffect(() => {
    if (result) {
      setTitle(result.title);
      setStartTime(result.startTime);
      setTypeId(types[0]?.id || 'default');
    }
  }, [result]); // eslint-disable-line

  if (!result) return null;

  const selectedType = types.find(t => t.id === typeId) || types[0];

  return (
    <Modal isOpen={!!result} onClose={onClose} maxWidth="400px">
      <ModalTitle>🎙️ 语音建事件</ModalTitle>

      {/* 原始识别文字 */}
      <div style={{
        marginBottom: 16, padding: '10px 14px', borderRadius: 10,
        background: M.primary + '0a', border: `1px solid ${M.primary}20`,
        fontSize: 13, color: M.muted,
      }}>
        <span style={{ fontWeight: 600, color: M.primary }}>识别到：</span>「{result.rawText}」
      </div>

      {/* 置信度提示 */}
      {result.confidence === 'low' && (
        <div style={{
          marginBottom: 14, padding: '8px 12px', borderRadius: 8,
          background: '#FEF3C7', border: '1px solid #FCD34D',
          fontSize: 12, color: '#92400E', display: 'flex', alignItems: 'center', gap: 6,
        }}>
          ⚠️ 未识别到时间，已设为当前时间 +1小时，可手动调整
        </div>
      )}

      {/* 事件名称 */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>事件名称</div>
        <ModalInput
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="输入事件标题"
          autoFocus
        />
      </div>

      {/* 时间 */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 6 }}>
          开始时间
          {result.confidence === 'high' && (
            <span style={{ marginLeft: 6, fontSize: 11, color: M.primary, fontWeight: 400 }}>
              ✓ {result.dateStr}
            </span>
          )}
        </div>
        <ModalInput
          type="time"
          value={timeUtils.minutesToTimeString(startTime)}
          onChange={e => setStartTime(timeUtils.timeStringToMinutes(e.target.value))}
        />
      </div>

      {/* 事件类型 - 横向滚动选择 */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: M.muted, marginBottom: 8 }}>事件类型</div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {types.map(t => {
            const isSelected = t.id === typeId;
            return (
              <button
                key={t.id}
                onClick={() => setTypeId(t.id)}
                style={{
                  flexShrink: 0, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: 4, padding: '8px 12px',
                  borderRadius: 12, border: `1.5px solid ${isSelected ? t.color : M.border}`,
                  background: isSelected ? t.color + '15' : M.surface,
                  cursor: 'pointer', transition: 'all 0.15s',
                  minWidth: 56,
                }}
              >
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  backgroundColor: t.color, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                  boxShadow: isSelected ? `0 3px 8px ${t.color}60` : 'none',
                }}>{t.name.charAt(0)}</div>
                <span style={{ fontSize: 11, color: isSelected ? t.color : M.muted, fontWeight: isSelected ? 600 : 400, whiteSpace: 'nowrap' }}>
                  {t.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 操作按钮 */}
      <div style={{ display: 'flex', gap: 8 }}>
        <ModalBtn variant="ghost" style={{ flex: 1 }} onClick={onManual}>✏️ 手动</ModalBtn>
        <ModalBtn variant="secondary" style={{ flex: 1 }} onClick={onClose}>取消</ModalBtn>
        <ModalBtn
          variant="primary" style={{ flex: 1 }}
          onClick={() => { if (title.trim()) onConfirm(title.trim(), startTime, typeId); }}
          disabled={!title.trim()}
        >确认添加</ModalBtn>
      </div>
    </Modal>
  );
};
