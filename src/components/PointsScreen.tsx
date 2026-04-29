import React, { useState, useEffect } from 'react';
import { UserProfile, Reward } from '../types';
import { ModalBtn, M } from './Modal';

interface PointsScreenProps {
  userProfile: UserProfile;
  rewards: Reward[];
  isOpen: boolean;
  onClose: () => void;
  onManageRewards: () => void;
}

// 注入全屏动画（与 Modal.tsx 共用同一 style tag 时不重复）
const STYLE_ID = 'points-screen-style';
if (!document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes points-in  { from { opacity:0; transform:translateY(24px) } to { opacity:1; transform:translateY(0) } }
    @keyframes points-out { from { opacity:1; transform:translateY(0) }    to { opacity:0; transform:translateY(24px) } }
    @keyframes count-up   { from { opacity:0; transform:scale(0.7) }       to { opacity:1; transform:scale(1) } }
    .pts-in  { animation: points-in  0.28s cubic-bezier(0.2,0.9,0.4,1.1) forwards; }
    .pts-out { animation: points-out 0.2s  cubic-bezier(0.4,0,0.6,1) forwards; }
    .pts-num { animation: count-up   0.4s  cubic-bezier(0.2,0.9,0.4,1.1) 0.1s both; }
  `;
  document.head.appendChild(s);
}

const REWARD_TYPE: Record<string, { icon: string; color: string }> = {
  small:  { icon: '🎁', color: M.primary },
  medium: { icon: '🏆', color: '#C27A3A' },
  large:  { icon: '💎', color: '#8B44B0' },
};

export const PointsScreen: React.FC<PointsScreenProps> = ({
  userProfile, rewards, isOpen, onClose, onManageRewards
}) => {
  const [visible, setVisible] = useState(false);
  const [animOut, setAnimOut] = useState(false);

  useEffect(() => {
    if (isOpen) { setAnimOut(false); setVisible(true); }
    else if (visible) {
      setAnimOut(true);
      const t = setTimeout(() => setVisible(false), 220);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  if (!visible) return null;

  const avail    = rewards.filter(r => r.status === 'available');
  const redeemed = rewards.filter(r => r.status === 'redeemed');

  // 积分进度（距下一个整百）
  const progressPct = (userProfile.availablePoints % 100);

  // 等级计算
  const level = Math.floor(userProfile.totalPoints / 100) + 1;
  const levelLabel = level <= 3 ? '🌱 新手' : level <= 7 ? '🌿 进阶' : level <= 15 ? '🌳 高手' : '🏅 大师';

  return (
    <div
      className={animOut ? 'pts-out' : 'pts-in'}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        backgroundColor: M.bg,
        display: 'flex', flexDirection: 'column',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* ── 顶部导航栏 ── */}
      <div style={{
        padding: '16px 20px 12px',
        backgroundColor: M.surface,
        borderBottom: `1px solid ${M.border}`,
        display: 'flex', alignItems: 'center', gap: 12,
        flexShrink: 0
      }}>
        <button
          onClick={onClose}
          style={{
            width: 36, height: 36, borderRadius: '50%', border: 'none',
            background: M.primary + '18', color: M.primary,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, transition: 'all 0.15s', flexShrink: 0
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.1)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
        >
          ‹
        </button>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: M.text, margin: 0, flex: 1 }}>
          ✨ 积分中心
        </h1>
        <span style={{
          fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 20,
          background: M.primary + '18', color: M.primary
        }}>
          {levelLabel}
        </span>
      </div>

      {/* ── 可滚动内容区 ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 100px' }}>

        {/* 积分主卡 */}
        <div style={{
          borderRadius: 20, padding: '24px 20px 20px', marginBottom: 16,
          background: `linear-gradient(135deg, ${M.primary}, #5BB49A)`,
          boxShadow: `0 8px 24px ${M.primary}40`, position: 'relative', overflow: 'hidden'
        }}>
          {/* 装饰圆 */}
          <div style={{ position: 'absolute', top: -30, right: -30, width: 120, height: 120, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
          <div style={{ position: 'absolute', bottom: -20, left: -20, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

          <div style={{ textAlign: 'center', position: 'relative' }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>当前可用积分</div>
            <div className="pts-num" style={{ fontSize: 52, fontWeight: 800, color: '#fff', lineHeight: 1, marginBottom: 6 }}>
              {userProfile.availablePoints}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 16 }}>
              距下一个里程碑还差 <strong style={{ color: '#fff' }}>{100 - progressPct}</strong> 积分
            </div>

            {/* 进度条 */}
            <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.25)', marginBottom: 16, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 3,
                width: `${progressPct}%`,
                background: 'rgba(255,255,255,0.9)',
                transition: 'width 0.8s cubic-bezier(0.2,0.9,0.4,1.1)'
              }} />
            </div>

            {/* 两列小数据 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { label: '累计积分', value: userProfile.totalPoints },
                { label: '困难任务', value: userProfile.completedHardTasks },
              ].map(item => (
                <div key={item.label} style={{ padding: '10px', borderRadius: 12, background: 'rgba(255,255,255,0.15)' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>{item.value}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 奖励概览 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          {[
            { label: '可兑换', value: avail.length,    color: M.primary,   bg: M.primary+'14',  icon: '🎁' },
            { label: '已获得', value: redeemed.length, color: '#8B44B0',   bg: '#8B44B018',     icon: '🏅' },
          ].map(item => (
            <div key={item.label} style={{ padding: '14px', borderRadius: 16, background: item.bg, textAlign: 'center' }}>
              <div style={{ fontSize: 24, marginBottom: 4 }}>{item.icon}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: item.color }}>{item.value}</div>
              <div style={{ fontSize: 12, color: M.muted, marginTop: 2 }}>{item.label}</div>
            </div>
          ))}
        </div>

        {/* 可兑换奖励列表 */}
        {avail.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: M.text, marginBottom: 10 }}>
              🎁 可兑换奖励
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {avail.slice(0, 4).map(reward => {
                const t = REWARD_TYPE[reward.type] || REWARD_TYPE.small;
                const canRedeem = userProfile.availablePoints >= reward.cost;
                return (
                  <div key={reward.id} style={{
                    padding: '12px 14px', borderRadius: 14,
                    background: M.surface, border: `1.5px solid ${M.border}`,
                    display: 'flex', alignItems: 'center', gap: 12,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                  }}>
                    <div style={{ fontSize: 22, flexShrink: 0 }}>{t.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: M.text, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {reward.title}
                      </div>
                      {reward.description && (
                        <div style={{ fontSize: 12, color: M.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {reward.description}
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: t.color }}>{reward.cost}</div>
                      <div style={{ fontSize: 10, color: canRedeem ? M.primary : M.error, marginTop: 1 }}>
                        {canRedeem ? '可兑换' : '积分不足'}
                      </div>
                    </div>
                  </div>
                );
              })}
              {avail.length > 4 && (
                <div style={{ textAlign: 'center', fontSize: 13, color: M.muted, padding: '4px 0' }}>
                  还有 {avail.length - 4} 个奖励…
                </div>
              )}
            </div>
          </div>
        )}

        {/* 最近兑换记录 */}
        {redeemed.length > 0 && (
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: M.text, marginBottom: 10 }}>
              🏅 最近兑换
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {redeemed.slice().reverse().slice(0, 3).map(reward => {
                const t = REWARD_TYPE[reward.type] || REWARD_TYPE.small;
                return (
                  <div key={reward.id} style={{
                    padding: '12px 14px', borderRadius: 14,
                    background: M.surface, border: `1.5px solid ${M.primary}20`,
                    display: 'flex', alignItems: 'center', gap: 12
                  }}>
                    <div style={{ fontSize: 22, flexShrink: 0, filter: 'grayscale(0.15)' }}>{t.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: M.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {reward.title}
                      </div>
                      {reward.redeemedAt && (
                        <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>
                          {new Date(reward.redeemedAt).toLocaleDateString('zh-CN')} 兑换
                        </div>
                      )}
                    </div>
                    <div style={{
                      fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20,
                      background: M.primary + '18', color: M.primary
                    }}>
                      已获得
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 空状态 */}
        {avail.length === 0 && redeemed.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0', color: M.muted }}>
            <div style={{ fontSize: 48, marginBottom: 10 }}>🎯</div>
            <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>还没有设置任何奖励</div>
            <div style={{ fontSize: 13 }}>完成任务赚取积分，然后兑换你想要的奖励！</div>
          </div>
        )}
      </div>

      {/* ── 底部固定按钮 ── */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '12px 20px 24px',
        background: `linear-gradient(to top, ${M.bg} 75%, transparent)`,
        flexShrink: 0
      }}>
        <ModalBtn
          variant="primary" fullWidth
          style={{ fontSize: 16, padding: '14px', boxShadow: `0 4px 16px ${M.primary}40` }}
          onClick={onManageRewards}
        >
          🏆 管理奖励
        </ModalBtn>
      </div>
    </div>
  );
};