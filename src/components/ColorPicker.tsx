/**
 * ColorPicker — 色相选择 + 明度滑块
 * 输出：{ hueId, lightness, color(hex) }
 */
import React from 'react';
import { THEME_HUES, resolveTypeColor } from '../types';
import { M } from './Modal';

export interface ColorSelection {
  hueId: string;
  lightness: number;
  color: string; // resolved hex
}

interface ColorPickerProps {
  value: ColorSelection;
  onChange: (v: ColorSelection) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange }) => {
  const update = (hueId: string, lightness: number) => {
    const color = resolveTypeColor(hueId, lightness);
    onChange({ hueId, lightness, color });
  };

  // 当前色相对象
  const currentHue = THEME_HUES.find(h => h.id === value.hueId) || THEME_HUES[0];

  // 生成滑块渐变背景（从浅到深）
  const gradientLeft  = resolveTypeColor(value.hueId, 0);
  const gradientRight = resolveTypeColor(value.hueId, 100);

  return (
    <div>
      {/* 色相选择行 */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        {THEME_HUES.map(hue => {
          const midColor = resolveTypeColor(hue.id, 40);
          const isActive = hue.id === value.hueId;
          return (
            <button
              key={hue.id}
              onClick={() => update(hue.id, value.lightness)}
              title={hue.label}
              style={{
                flex: 1, height: 34, borderRadius: 9,
                backgroundColor: midColor,
                border: isActive ? `2.5px solid ${M.text}` : '2px solid transparent',
                cursor: 'pointer',
                boxShadow: isActive ? `0 0 0 3px ${midColor}50` : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, color: '#FFFFFF',
                transition: 'all 0.15s',
                transform: isActive ? 'scale(1.08)' : 'scale(1)',
              }}
            >
              {hue.label}
            </button>
          );
        })}
      </div>

      {/* 明度滑块 */}
      <div style={{ position: 'relative' }}>
        <div style={{
          height: 20, borderRadius: 10, marginBottom: 6,
          background: `linear-gradient(to right, ${gradientLeft}, ${gradientRight})`,
          border: `1px solid ${M.border}`,
          position: 'relative', overflow: 'visible',
        }}>
          {/* 滑块轨迹上的刻度点 */}
          {[0, 25, 50, 75, 100].map(v => (
            <div key={v} style={{
              position: 'absolute', top: '50%', left: `${v}%`,
              transform: 'translate(-50%, -50%)',
              width: 4, height: 4, borderRadius: '50%',
              background: 'rgba(255,255,255,0.5)',
              pointerEvents: 'none',
            }} />
          ))}
        </div>
        <input
          type="range"
          min={0} max={100} step={1}
          value={value.lightness}
          onChange={e => update(value.hueId, Number(e.target.value))}
          style={{
            position: 'absolute', top: 0, left: 0,
            width: '100%', height: 20,
            opacity: 0, cursor: 'pointer', margin: 0,
            zIndex: 2,
          }}
        />
        {/* 自定义滑块指示器 */}
        <div style={{
          position: 'absolute', top: 0,
          left: `${value.lightness}%`,
          transform: 'translate(-50%, 0)',
          width: 20, height: 20,
          borderRadius: '50%',
          backgroundColor: value.color,
          border: `2.5px solid ${M.text}`,
          boxShadow: `0 2px 6px rgba(0,0,0,0.2)`,
          pointerEvents: 'none', zIndex: 1,
          transition: 'left 0.05s',
        }} />
      </div>

      {/* 明度标注 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
        <span style={{ fontSize: 10, color: M.muted }}>浅</span>
        <span style={{ fontSize: 10, color: M.muted, fontWeight: 500 }}>
          {currentHue.label} · {value.lightness > 60 ? '深' : value.lightness > 30 ? '中' : '浅'}色
        </span>
        <span style={{ fontSize: 10, color: M.muted }}>深</span>
      </div>

    </div>
  );
};
