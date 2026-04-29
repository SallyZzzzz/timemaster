/**
 * QuickScheduleDialog —— 长按「+」触发的快速排日程弹窗
 *
 * 交互流程：
 *  1. 弹窗打开后立即出现一行「输入框 + 添加」
 *  2. 文本框自动 focus，用户可用输入法（含语音输入法）填写
 *  3. 点"添加"或按 Enter → chrono-node 解析 → 生成预览卡片 → 清空输入框
 *  4. 可重复多次，所有卡片在弹窗中列出
 *  5. 点"全部导入(N)" → 批量回调给 App.tsx → 关闭弹窗
 */
import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as chrono from 'chrono-node';
import { theme } from '../theme';
import { EventType } from '../types';
import { timeUtils } from '../types';

// ────────────────────────────────────────────────
// 解析工具
// ────────────────────────────────────────────────
export interface QuickEvent {
  id: string;
  rawText: string;
  title: string;
  dateLabel: string;      // "今天" / "明天" / "4/30"
  dateStr: string;        // "YYYY-MM-DD"
  startTime: number;      // 分钟数 0-1440
  typeId: string;
  color: string;
}

function getLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLine(text: string, eventTypes: EventType[]): QuickEvent {
  const now = new Date();
  const results = chrono.zh.parse(text, now, { forwardDate: true });
  let title = text.trim();
  let dateLabel = '今天';
  let dateStr = getLocalDateStr(now);
  let startTime = timeUtils.getCurrentMinutes() + 60;

  if (results.length > 0) {
    const best = results[0];
    const pd = best.start.date();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const pDay  = new Date(pd); pDay.setHours(0, 0, 0, 0);
    const diff  = Math.round((pDay.getTime() - today.getTime()) / 86400000);
    dateLabel = diff === 0 ? '今天' : diff === 1 ? '明天' : diff === -1 ? '昨天'
      : `${pd.getMonth() + 1}/${pd.getDate()}`;
    dateStr   = getLocalDateStr(pd);
    startTime = pd.getHours() * 60 + pd.getMinutes();
    title = (text.slice(0, best.index) + text.slice(best.index + best.text.length))
      .replace(/^[\s,，、。]+|[\s,，、。]+$/g, '').trim();
  }
  if (!title) title = text.trim();

  const defaultType = eventTypes.find(t => t.isDefault) || eventTypes[0];
  const color = defaultType?.color || '#1E7A64';
  const typeId = defaultType?.id || '';

  return {
    id: Math.random().toString(36).substr(2, 9),
    rawText: text,
    title,
    dateLabel,
    dateStr,
    startTime,
    typeId,
    color,
  };
}

function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ────────────────────────────────────────────────
// Props
// ────────────────────────────────────────────────
interface QuickScheduleDialogProps {
  visible: boolean;
  eventTypes: EventType[];
  onConfirmAll: (events: QuickEvent[]) => void;
  onClose: () => void;
}

// ────────────────────────────────────────────────
// Component
// ────────────────────────────────────────────────
export const QuickScheduleDialog: React.FC<QuickScheduleDialogProps> = ({
  visible, eventTypes, onConfirmAll, onClose,
}) => {
  const [inputVal, setInputVal]   = useState('');
  const [items, setItems]         = useState<QuickEvent[]>([]);
  const [shake, setShake]         = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开时清空并聚焦
  useEffect(() => {
    if (visible) {
      setInputVal('');
      setItems([]);
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [visible]);

  // 添加一条
  const handleAdd = useCallback(() => {
    const trimmed = inputVal.trim();
    if (!trimmed) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      inputRef.current?.focus();
      return;
    }
    const parsed = parseLine(trimmed, eventTypes);
    setItems(prev => [...prev, parsed]);
    setInputVal('');
    setTimeout(() => inputRef.current?.focus(), 80);
  }, [inputVal, eventTypes]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); handleAdd(); }
  };

  // 删除某条
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  // 全部导入
  const handleConfirmAll = () => {
    if (items.length === 0) { onClose(); return; }
    onConfirmAll(items);
    onClose();
  };

  if (!visible) return null;

  return (
    // 遮罩
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1200,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
      onTouchEnd={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* 弹窗主体 */}
      <div style={{
        width: '100%', maxWidth: 520,
        background: theme.colors.surface,
        borderRadius: '20px 20px 0 0',
        padding: '0 0 env(safe-area-inset-bottom,12px)',
        maxHeight: '90vh',
        display: 'flex', flexDirection: 'column',
        boxShadow: theme.shadows.heavy,
        overflow: 'hidden',
      }}>

        {/* 顶部标题栏 */}
        <div style={{
          padding: '16px 20px 12px',
          borderBottom: `1px solid ${theme.colors.primary}20`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: theme.colors.onSurface }}>
              ⚡ 快速排日程
            </div>
            <div style={{ fontSize: 12, color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
              输入后点「添加」，可用输入法语音🎙️输入
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'transparent', border: 'none', cursor: 'pointer',
            fontSize: 20, color: theme.colors.onSurfaceVariant, padding: '4px 8px',
          }}>✕</button>
        </div>

        {/* 输入行 */}
        <div style={{ padding: '14px 16px 10px', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              ref={inputRef}
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='例：明天下午3点开会 / 买咖啡'
              style={{
                flex: 1,
                height: 44,
                padding: '0 14px',
                borderRadius: 12,
                border: `1.5px solid ${shake ? '#F87171' : theme.colors.primary}50`,
                background: theme.colors.surfaceVariant || '#1A1A2E',
                color: theme.colors.onSurface,
                fontSize: 15,
                outline: 'none',
                transition: 'border-color 0.2s',
                animation: shake ? 'qs-shake 0.35s ease' : 'none',
              }}
            />
            <button
              onClick={handleAdd}
              style={{
                height: 44, padding: '0 18px',
                borderRadius: 12,
                border: 'none',
                background: theme.colors.primary,
                color: '#fff',
                fontWeight: 700, fontSize: 15,
                cursor: 'pointer',
                flexShrink: 0,
                boxShadow: theme.shadows.button,
              }}
            >
              添加
            </button>
          </div>
        </div>

        {/* 卡片列表（可滚动） */}
        <div style={{
          flex: 1, overflowY: 'auto',
          padding: items.length > 0 ? '4px 16px 8px' : '0 16px',
        }}>
          {items.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '24px 0 8px',
              color: theme.colors.onSurfaceVariant, fontSize: 13,
            }}>
              还没有事件，输入后点「添加」👆
            </div>
          ) : (
            items.map((item, idx) => (
              <div key={item.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px',
                marginBottom: 8,
                borderRadius: 12,
                background: item.color + '22',
                border: `1.5px solid ${item.color}55`,
                animation: 'qs-in 0.25s ease',
              }}>
                {/* 序号 */}
                <div style={{
                  width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                  background: item.color, color: '#fff',
                  fontSize: 12, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{idx + 1}</div>

                {/* 信息 */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14, fontWeight: 600,
                    color: theme.colors.onSurface,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{item.title || item.rawText}</div>
                  <div style={{ fontSize: 12, color: theme.colors.onSurfaceVariant, marginTop: 1 }}>
                    📅 {item.dateLabel} &nbsp;🕐 {fmtTime(item.startTime)}
                  </div>
                </div>

                {/* 删除 */}
                <button onClick={() => removeItem(item.id)} style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: theme.colors.onSurfaceVariant, fontSize: 18, padding: '2px 6px',
                  flexShrink: 0,
                }}>×</button>
              </div>
            ))
          )}
        </div>

        {/* 底部按钮 */}
        <div style={{ padding: '12px 16px 16px', flexShrink: 0 }}>
          <button
            onClick={handleConfirmAll}
            disabled={items.length === 0}
            style={{
              width: '100%', height: 50,
              borderRadius: 14,
              border: 'none',
              background: items.length > 0
                ? `linear-gradient(135deg,${theme.colors.primary},${theme.colors.secondary})`
                : theme.colors.onSurfaceVariant + '30',
              color: items.length > 0 ? '#fff' : theme.colors.onSurfaceVariant,
              fontWeight: 700, fontSize: 16,
              cursor: items.length > 0 ? 'pointer' : 'not-allowed',
              boxShadow: items.length > 0 ? theme.shadows.button : 'none',
              transition: 'all 0.2s',
            }}
          >
            {items.length > 0 ? `全部导入（${items.length} 个事件）` : '请先添加事件'}
          </button>
        </div>
      </div>

      {/* shake + slide-in keyframes */}
      <style>{`
        @keyframes qs-shake {
          0%,100% { transform: translateX(0); }
          20%,60%  { transform: translateX(-6px); }
          40%,80%  { transform: translateX(6px); }
        }
        @keyframes qs-in {
          from { opacity:0; transform: translateY(8px); }
          to   { opacity:1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
