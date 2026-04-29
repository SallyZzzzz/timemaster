import React, { useRef, useState, useCallback } from 'react';
import { theme } from '../theme';

// ── CSS 注入 ──
const STYLE_ID = 'mobiletabs-style';
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes add-long-ring {
      0%   { transform: translate(-50%,-50%) scale(1);   opacity: 0.6; }
      100% { transform: translate(-50%,-50%) scale(2.2); opacity: 0; }
    }
    .add-ring { animation: add-long-ring 0.9s ease-out infinite; }
    .no-sel  {
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      user-select: none;
    }
  `;
  document.head.appendChild(s);
}

const LONG_PRESS_DELAY = 400; // 长按阈值 ms

interface MobileTabsProps {
  onManageRewards: () => void;
  onDataManage: () => void;
  onAddEvent: () => void;
  onLongPressAdd?: () => void;  // 长按 → 快速排日程
  onClear: () => void;
  onShowApplyMenu: () => void;
  onShowDecisionHistory: () => void;
}

export const MobileTabs: React.FC<MobileTabsProps> = ({
  onManageRewards, onDataManage, onAddEvent,
  onLongPressAdd,
  onClear, onShowApplyMenu, onShowDecisionHistory,
}) => {
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firedRef   = useRef(false);   // 是否已触发长按
  const [pressing, setPressing] = useState(false);

  // ── 按下 ──
  const onPressStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    firedRef.current = false;
    setPressing(true);
    timerRef.current = setTimeout(() => {
      firedRef.current = true;
      setPressing(false);
      onLongPressAdd?.();
    }, LONG_PRESS_DELAY);
  }, [onLongPressAdd]);

  // ── 松手 ──
  const onPressEnd = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPressing(false);
    if (!firedRef.current) {
      // 没到长按阈值 → 普通点击
      onAddEvent();
    }
    firedRef.current = false;
  }, [onAddEvent]);

  // ── 移出取消长按 ──
  const onPressLeave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPressing(false);
    firedRef.current = false;
  }, []);

  const addColor = theme.colors.primary;

  const normalTabs = [
    { key: 'rewards',  label: '奖励', icon: '🏆', onClick: onManageRewards,      color: theme.colors.secondary },
    { key: 'decision', label: '决策', icon: '🎯', onClick: onShowDecisionHistory, color: theme.colors.accent },
    { key: 'apply',    label: '模板', icon: '🗂️', onClick: onShowApplyMenu,       color: theme.colors.info },
    { key: 'data',     label: '数据', icon: '💾', onClick: onDataManage,          color: theme.colors.onSurfaceVariant },
  ];

  return (
    <div className="relative no-sel"
      style={{ backgroundColor: theme.colors.surface, borderTop: `1px solid ${theme.colors.primary}20`, boxShadow: theme.shadows.heavy }}
    >
      {/* 顶部装饰线 */}
      <div className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: `linear-gradient(90deg,${theme.colors.primary},${theme.colors.secondary},${theme.colors.accent})` }} />

      <div className="grid grid-cols-5 px-2 py-1 items-center">
        {/* 左侧 2 个 */}
        {normalTabs.slice(0, 2).map(t => (
          <button key={t.key} onClick={t.onClick} className="no-sel flex flex-col items-center justify-center py-3 px-2 rounded-lg active:scale-95"
            style={{ background: 'transparent', WebkitTapHighlightColor: 'transparent' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center mb-1" style={{ backgroundColor: t.color + '20' }}>
              <span className="text-base" style={{ pointerEvents: 'none' }}>{t.icon}</span>
            </div>
            <div className="text-xs font-medium no-sel" style={{ color: theme.colors.onSurfaceVariant, pointerEvents: 'none' }}>{t.label}</div>
          </button>
        ))}

        {/* 中央按钮 */}
        <button
          className="no-sel flex flex-col items-center justify-center py-3 px-2 rounded-lg relative"
          style={{
            borderRadius: theme.radius.button,
            backgroundColor: addColor + '18',
            transform: pressing ? 'scale(0.88)' : 'scale(1)',
            transition: 'transform 0.1s, background-color 0.2s',
            WebkitTapHighlightColor: 'transparent',
            outline: 'none', border: 'none', cursor: 'pointer',
          }}
          onTouchStart={onPressStart}
          onTouchEnd={onPressEnd}
          onTouchCancel={onPressLeave}
          onMouseDown={onPressStart}
          onMouseUp={onPressEnd}
          onMouseLeave={onPressLeave}
          onContextMenu={e => e.preventDefault()}
        >
          {/* 长按波纹圈 */}
          {pressing && (
            <div className="add-ring" style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 44, height: 44, borderRadius: '50%',
              background: addColor, pointerEvents: 'none',
            }} />
          )}

          {/* 圆钮 */}
          <div className="w-10 h-10 rounded-full flex items-center justify-center mb-1"
            style={{
              backgroundColor: addColor, position: 'relative', zIndex: 1,
              boxShadow: theme.shadows.button,
              pointerEvents: 'none',
            }}>
            <span className="text-lg no-sel"
              style={{ filter: 'brightness(0) invert(1)', pointerEvents: 'none' }}>➕</span>
          </div>

          {/* 标签 */}
          <div className="text-xs font-semibold no-sel"
            style={{ color: addColor, position: 'relative', zIndex: 1, pointerEvents: 'none' }}>
            {pressing ? '⚡长按日程' : '添加'}
          </div>

          {/* 长按提示点 */}
          {!pressing && onLongPressAdd && (
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full animate-pulse"
              style={{ backgroundColor: theme.colors.accent, boxShadow: `0 0 8px ${theme.colors.accent}50`, pointerEvents: 'none' }} />
          )}
        </button>

        {/* 右侧 2 个 */}
        {normalTabs.slice(2).map(t => (
          <button key={t.key} onClick={t.onClick} className="no-sel flex flex-col items-center justify-center py-3 px-2 rounded-lg active:scale-95"
            style={{ background: 'transparent', WebkitTapHighlightColor: 'transparent' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center mb-1" style={{ backgroundColor: t.color + '20' }}>
              <span className="text-base" style={{ pointerEvents: 'none' }}>{t.icon}</span>
            </div>
            <div className="text-xs font-medium no-sel" style={{ color: theme.colors.onSurfaceVariant, pointerEvents: 'none' }}>{t.label}</div>
          </button>
        ))}
      </div>

      {/* 底部提示 */}
      {onLongPressAdd && (
        <div className="no-sel" style={{
          textAlign: 'center', fontSize: 10,
          color: theme.colors.onSurfaceVariant, paddingBottom: 2, opacity: 0.5,
        }}>
          长按「添加」快速排日程
        </div>
      )}
      <div className="h-2" />
    </div>
  );
};