import React from 'react';
import { theme } from '../theme';

interface MobileHeaderProps {
  points: number;
  onShowPoints: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  points,
  onShowPoints
}) => {
  return (
    <div 
      className="px-4 py-4 flex items-center justify-center relative"
      style={{
        backgroundColor: theme.colors.background,
        borderBottom: `1px solid ${theme.colors.primary}15`
      }}
    >
      {/* 背景装饰 */}
      <div 
        className="absolute inset-0 opacity-5"
        style={{
          background: `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.secondary})`
        }}
      />
      
      <button 
        onClick={onShowPoints}
        className="relative flex items-center gap-3 px-6 py-3 rounded-full shadow-lg hover:scale-105 transition-all duration-200 active:scale-95"
        style={{
          background: `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.secondary})`,
          borderRadius: theme.radius.button,
          boxShadow: theme.shadows.medium
        }}
      >
        {/* 左侧图标 */}
        <div 
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(10px)'
          }}
        >
          <span className="text-xl">✨</span>
        </div>
        
        {/* 积分信息 */}
        <div className="text-left">
          <div className="font-bold text-lg text-white leading-tight">
            {points} 积分
          </div>
          <div className="text-xs text-white opacity-90 leading-tight">
            点击查看详情
          </div>
        </div>
        
        {/* 右侧箭头 */}
        <div className="text-white opacity-75">
          <svg 
            width="12" 
            height="12" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
            strokeLinecap="round" 
            strokeLinejoin="round"
          >
            <polyline points="9,18 15,12 9,6"></polyline>
          </svg>
        </div>
        
        {/* 点击波纹效果指示器 */}
        <div 
          className="absolute inset-0 rounded-full opacity-0 hover:opacity-20 transition-opacity duration-200"
          style={{
            backgroundColor: 'white',
            borderRadius: theme.radius.button
          }}
        />
      </button>
      
      {/* 顶部微妙的进度指示器 */}
      <div 
        className="absolute top-0 left-0 h-0.5 rounded-full transition-all duration-500"
        style={{
          backgroundColor: theme.colors.accent,
          width: `${Math.min(100, (points % 100))}%`,
          boxShadow: `0 0 8px ${theme.colors.accent}50`
        }}
      />
    </div>
  );
};