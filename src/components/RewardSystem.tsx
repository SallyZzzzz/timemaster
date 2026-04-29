import React, { useState } from 'react';
import { Reward, UserProfile } from '../types';
import { Modal, ModalTitle, ModalBtn, ModalInput, ModalTextarea, ModalDivider, Chip, M } from './Modal';

interface RewardSystemProps {
  userProfile: UserProfile;
  rewards: Reward[];
  onUpdateProfile: (profile: UserProfile) => void;
  onUpdateRewards: (rewards: Reward[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

const REWARD_TYPES = [
  { type: 'small'  as const, label: '小奖励', icon: '🎁', cost: 20,  bg: M.primary  + '15', border: M.primary  + '40', color: M.primary  },
  { type: 'medium' as const, label: '中奖励', icon: '🏆', cost: 50,  bg: M.secondary+ '25', border: M.secondary+ '60', color: '#C27A3A' },
  { type: 'large'  as const, label: '大奖励', icon: '💎', cost: 100, bg: '#E8D5F5',          border: '#C8A0E0',         color: '#8B44B0'  },
];

export const RewardSystem: React.FC<RewardSystemProps> = ({
  userProfile, rewards, onUpdateProfile, onUpdateRewards, isOpen, onClose
}) => {
  const [showAdd, setShowAdd]   = useState(false);
  const [showRed, setShowRed]   = useState(false);
  const [newR, setNewR]         = useState({ title: '', description: '', type: 'small' as 'small'|'medium'|'large' });

  const typeInfo = (type: 'small'|'medium'|'large') => REWARD_TYPES.find(t => t.type === type)!;

  const handleAdd = () => {
    if (!newR.title.trim()) return;
    const t = typeInfo(newR.type);
    onUpdateRewards([...rewards, {
      id: Date.now().toString(), title: newR.title,
      description: newR.description, cost: t.cost, type: newR.type, status: 'available'
    }]);
    setNewR({ title: '', description: '', type: 'small' }); setShowAdd(false);
  };

  const handleRedeem = (id: string) => {
    const r = rewards.find(x => x.id === id);
    if (!r || r.status !== 'available') return;
    if (userProfile.availablePoints < r.cost) { alert('积分不足！'); return; }
    onUpdateRewards(rewards.map(x => x.id === id ? { ...x, status: 'redeemed' as const, redeemedAt: Date.now() } : x));
    onUpdateProfile({ ...userProfile, availablePoints: userProfile.availablePoints - r.cost, redeemedRewards: [...userProfile.redeemedRewards, id] });
  };

  const handleReturn = (id: string) => {
    const r = rewards.find(x => x.id === id);
    if (!r || r.status !== 'redeemed') return;
    onUpdateRewards(rewards.map(x => x.id === id ? { ...x, status: 'available' as const, redeemedAt: undefined } : x));
    onUpdateProfile({ ...userProfile, availablePoints: userProfile.availablePoints + r.cost, redeemedRewards: userProfile.redeemedRewards.filter(x => x !== id) });
  };

  const handleDelete = (id: string) => onUpdateRewards(rewards.filter(r => r.id !== id));

  const avail   = rewards.filter(r => r.status === 'available');
  const redeemed = rewards.filter(r => r.status === 'redeemed');
  const removed  = rewards.filter(r => r.status === 'removed');

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="420px" noPadding>
      {/* 粘性标题 + 积分 */}
      <div style={{
        padding: '20px 24px 14px', position: 'sticky', top: 0, background: M.surface,
        borderBottom: `1px solid ${M.border}`, borderRadius: `20px 20px 0 0`, zIndex: 2
      }}>
        <ModalTitle onClose={onClose}>🏅 奖励系统</ModalTitle>
        {/* 积分胶囊 */}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, padding: '10px 14px', borderRadius: 12, background: M.primary+'14', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: M.primary }}>{userProfile.availablePoints}</div>
            <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>可用积分</div>
          </div>
          <div style={{ flex: 1, padding: '10px 14px', borderRadius: 12, background: M.secondary+'25', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#C27A3A' }}>{userProfile.totalPoints}</div>
            <div style={{ fontSize: 11, color: M.muted, marginTop: 2 }}>累计积分</div>
          </div>
          <button
            onClick={() => setShowRed(v => !v)}
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 12, textAlign: 'center',
              background: showRed ? '#E8D5F5' : '#F0F4F2',
              border: `1.5px solid ${showRed ? '#C8A0E0' : 'transparent'}`,
              cursor: 'pointer', transition: 'all 0.18s',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 700, color: '#8B44B0' }}>{redeemed.length}</div>
            <div style={{ fontSize: 11, color: showRed ? '#8B44B0' : M.muted, marginTop: 2 }}>
              {showRed ? '▴ 已兑换' : '已兑换'}
            </div>
          </button>
        </div>
      </div>

      {/* 可滚动内容区 */}
      <div style={{ padding: '16px 24px 88px' }}>

        {/* 添加奖励表单 */}
        {showAdd && (
          <div style={{
            marginBottom: 20, padding: '16px', borderRadius: 16,
            background: M.bg, border: `1.5px solid ${M.border}`
          }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: M.text, marginBottom: 12 }}>添加新奖励</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <ModalInput
                value={newR.title} onChange={e => setNewR({ ...newR, title: e.target.value })}
                placeholder="奖励名称（如：买想要的包包）"
              />
              <ModalTextarea
                value={newR.description} onChange={e => setNewR({ ...newR, description: e.target.value })}
                placeholder="详细描述（可选）" rows={2}
              />
              {/* 类型选择 */}
              <div style={{ display: 'flex', gap: 8 }}>
                {REWARD_TYPES.map(t => (
                  <button key={t.type} onClick={() => setNewR({ ...newR, type: t.type })}
                    style={{
                      flex: 1, padding: '10px 4px', borderRadius: 12, cursor: 'pointer',
                      border: `2px solid ${newR.type === t.type ? t.border : M.border}`,
                      background: newR.type === t.type ? t.bg : 'transparent',
                      transition: 'all 0.18s', textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: 20 }}>{t.icon}</div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: t.color, marginTop: 3 }}>{t.label}</div>
                    <div style={{ fontSize: 10, color: M.muted }}>{t.cost}积分</div>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <ModalBtn variant="ghost" style={{ flex: 1 }} onClick={() => setShowAdd(false)}>取消</ModalBtn>
                <ModalBtn variant="primary" style={{ flex: 2 }} onClick={handleAdd} disabled={!newR.title.trim()}>✅ 添加</ModalBtn>
              </div>
            </div>
          </div>
        )}

        {/* 可兑换奖励列表 */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: M.text, marginBottom: 10 }}>
            🎯 可兑换奖励
            <span style={{ marginLeft: 6, fontSize: 12, color: M.muted }}>({avail.length})</span>
          </div>
          {avail.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: M.muted, fontSize: 14 }}>
              暂无可用奖励，点击上方"添加奖励"设定你的目标！
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {avail.map(reward => {
                const t = typeInfo(reward.type);
                const canRedeem = userProfile.availablePoints >= reward.cost;
                return (
                  <div key={reward.id} style={{
                    padding: '14px', borderRadius: 14,
                    border: `1.5px solid ${t.border}`, background: t.bg,
                    display: 'flex', alignItems: 'center', gap: 12
                  }}>
                    {/* 图标 */}
                    <div style={{ fontSize: 26, flexShrink: 0 }}>{t.icon}</div>
                    {/* 内容 */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: M.text }}>{reward.title}</span>
                        <Chip active color={t.color}>{reward.cost} 积分</Chip>
                      </div>
                      {reward.description && (
                        <div style={{ fontSize: 12, color: M.muted, lineHeight: 1.4 }}>{reward.description}</div>
                      )}
                    </div>
                    {/* 按钮 */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                      <ModalBtn
                        variant="primary" disabled={!canRedeem}
                        style={{ padding: '7px 14px', fontSize: 13, background: canRedeem ? t.color : '#DDD', color: canRedeem ? '#fff' : M.muted }}
                        onClick={() => handleRedeem(reward.id)}
                      >
                        兑换
                      </ModalBtn>
                      <ModalBtn variant="ghost"
                        style={{ padding: '5px 10px', fontSize: 11, color: M.muted }}
                        onClick={() => handleDelete(reward.id)}
                      >
                        删除
                      </ModalBtn>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 已兑换奖励 */}
        {showRed && (
          <>
            <ModalDivider />
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: M.text, marginBottom: 10 }}>
                🎉 已兑换奖励
              </div>
              {redeemed.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0', color: M.muted, fontSize: 14 }}>还没有兑换任何奖励</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {redeemed.map(reward => {
                    const t = typeInfo(reward.type);
                    return (
                      <div key={reward.id} style={{
                        padding: '14px', borderRadius: 14,
                        border: `1.5px solid ${M.border}`, background: '#F8FAF9',
                        display: 'flex', alignItems: 'center', gap: 12
                      }}>
                        <div style={{ fontSize: 26, flexShrink: 0, filter: 'grayscale(0.3)' }}>{t.icon}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                            <span style={{ fontSize: 15, fontWeight: 600, color: M.text }}>{reward.title}</span>
                            <Chip active color={M.primary}>已兑换</Chip>
                          </div>
                          {reward.description && (
                            <div style={{ fontSize: 12, color: M.muted }}>{reward.description}</div>
                          )}
                          {reward.redeemedAt && (
                            <div style={{ fontSize: 11, color: M.muted, marginTop: 3 }}>
                              {new Date(reward.redeemedAt).toLocaleDateString('zh-CN')} 兑换
                            </div>
                          )}
                        </div>
                        <ModalBtn variant="ghost"
                          style={{ padding: '6px 12px', fontSize: 12, flexShrink: 0 }}
                          onClick={() => handleReturn(reward.id)}
                        >
                          放回奖池
                        </ModalBtn>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* 已移除（折叠） */}
        {removed.length > 0 && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ fontSize: 12, color: M.muted, cursor: 'pointer', userSelect: 'none' }}>
              已移除的奖励 ({removed.length} 项)
            </summary>
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {removed.map(r => (
                <div key={r.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', borderRadius: 10, background: M.error+'10', border: `1px solid ${M.error}30`
                }}>
                  <span style={{ fontSize: 13, color: M.text }}>{r.title}</span>
                  <ModalBtn variant="danger" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => handleDelete(r.id)}>
                    永久删除
                  </ModalBtn>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* ── 底部固定：添加奖励主按钮 ── */}
      <div style={{
        position: 'sticky', bottom: 0, zIndex: 2,
        padding: '14px 24px 18px',
        background: `linear-gradient(to bottom, transparent, ${M.surface} 30%)`,
        borderRadius: '0 0 20px 20px',
      }}>
        <ModalBtn
          variant="primary"
          style={{ width: '100%', padding: '14px', fontSize: 16, fontWeight: 600, borderRadius: 16 }}
          onClick={() => { setShowAdd(v => !v); }}
        >
          {showAdd ? '✕ 收起' : '➕ 添加奖励'}
        </ModalBtn>
      </div>
    </Modal>
  );
};