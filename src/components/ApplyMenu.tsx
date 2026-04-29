import React from 'react';
import { BottomSheet, ModalTitle, ModalDivider, M } from './Modal';

interface ApplyMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyDay: () => void;
  onApplyWeek: () => void;
  currentDay: string;
}

export const ApplyMenu: React.FC<ApplyMenuProps> = ({
  isOpen, onClose, onApplyDay, onApplyWeek, currentDay
}) => {
  const options = [
    {
      icon: '📅',
      title: `应用${currentDay}日程`,
      desc: `将今天的日程复制到每周${currentDay}`,
      bg: M.primary + '12',
      border: M.primary + '30',
      iconBg: M.primary + '20',
      textColor: M.primary,
      onClick: () => { onApplyDay(); onClose(); }
    },
    {
      icon: '📆',
      title: '应用本周模板',
      desc: '将本周所有日程复制到每一周',
      bg: M.secondary + '20',
      border: M.secondary + '50',
      iconBg: M.secondary + '40',
      textColor: '#C27A3A',
      onClick: () => { onApplyWeek(); onClose(); }
    }
  ];

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose}>
      <div style={{ padding: '4px 24px 24px' }}>
        <ModalTitle onClose={onClose}>📋 应用模板</ModalTitle>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {options.map((opt, i) => (
            <button
              key={i}
              onClick={opt.onClick}
              className="modal-btn"
              style={{
                width: '100%', textAlign: 'left', padding: '16px',
                borderRadius: 16, border: `1.5px solid ${opt.border}`,
                background: opt.bg, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 14,
                transition: 'all 0.18s'
              }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.02)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
            >
              {/* 图标 */}
              <div style={{
                width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                background: opt.iconBg, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 22
              }}>
                {opt.icon}
              </div>

              {/* 文字 */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: M.text, marginBottom: 3 }}>
                  {opt.title}
                </div>
                <div style={{ fontSize: 13, color: M.muted }}>
                  {opt.desc}
                </div>
              </div>

              {/* 箭头 */}
              <div style={{ color: opt.textColor, fontSize: 18, flexShrink: 0 }}>›</div>
            </button>
          ))}
        </div>

        {/* 提示信息 */}
        <div style={{
          padding: '10px 14px', borderRadius: 12,
          background: M.bg, border: `1px solid ${M.border}`
        }}>
          <div style={{ fontSize: 12, color: M.muted, lineHeight: 1.6 }}>
            💡 <strong style={{ color: M.text }}>提示：</strong>
            应用模板将覆盖目标日期的现有安排，建议应用前备份数据。
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};