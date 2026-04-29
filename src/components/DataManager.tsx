import React, { useState, useCallback } from 'react';
import { storageManager } from '../utils/storage';
import { Modal, ModalTitle, ModalBtn, ModalTextarea, M } from './Modal';

interface DataManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'stats' | 'export' | 'import' | 'cleanup';

const TABS: { key: Tab; icon: string; label: string }[] = [
  { key: 'stats',   icon: '📈', label: '统计' },
  { key: 'export',  icon: '📤', label: '导出' },
  { key: 'import',  icon: '📥', label: '导入' },
  { key: 'cleanup', icon: '🧹', label: '清理' },
];

export const DataManager: React.FC<DataManagerProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<Tab>('stats');
  const [stats, setStats]         = useState(() => storageManager.getStorageStats());
  const [exportData, setExportData] = useState('');
  const [importData, setImportData] = useState('');
  const [toast, setToast]         = useState<{ ok: boolean; msg: string } | null>(null);

  const showToast = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const refreshStats = useCallback(() => setStats(storageManager.getStorageStats()), []);

  const handleExport = useCallback(() => {
    try { setExportData(storageManager.exportAllData()); showToast(true, '数据导出成功！'); }
    catch (e) { showToast(false, '导出失败：' + (e as Error).message); }
  }, []);

  const handleDownload = useCallback(() => {
    if (!exportData) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportData], { type: 'application/json' }));
    a.download = `timeblocks-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    showToast(true, '备份文件已下载');
  }, [exportData]);

  const handleImport = useCallback(() => {
    if (!importData.trim()) { showToast(false, '请先粘贴要导入的数据'); return; }
    try {
      if (storageManager.importAllData(importData)) {
        showToast(true, '导入成功！3秒后刷新...');
        setTimeout(() => window.location.reload(), 3000);
      } else { showToast(false, '导入失败：数据格式不正确'); }
    } catch (e) { showToast(false, '导入失败：' + (e as Error).message); }
  }, [importData]);

  const handleCleanup = useCallback(() => {
    const cut = new Date(); cut.setDate(cut.getDate() - 30);
    const cutStr = cut.toISOString().split('T')[0];
    if (window.confirm(`确定删除 ${cutStr} 之前的所有数据吗？`)) {
      storageManager.clearDateRange('2020-01-01', cutStr);
      refreshStats(); showToast(true, '旧数据清理完成');
    }
  }, [refreshStats]);

  const handleClearAll = useCallback(() => {
    if (window.confirm('⚠️ 将删除所有数据，此操作不可撤销！确定要继续吗？')) {
      if (window.confirm('再次确认：您真的要删除所有数据吗？')) {
        storageManager.clearAllData();
        showToast(true, '所有数据已清空，即将刷新...');
        setTimeout(() => window.location.reload(), 2000);
      }
    }
  }, []);

  const fmtBytes = (b: number) => {
    if (!b) return '0 B';
    const i = Math.floor(Math.log(b) / Math.log(1024));
    return (b / Math.pow(1024, i)).toFixed(1) + ' ' + ['B','KB','MB'][i];
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="420px" noPadding>
      {/* 标题 */}
      <div style={{ padding: '20px 24px 0', borderBottom: `1px solid ${M.border}` }}>
        <ModalTitle onClose={onClose}>📊 数据管理</ModalTitle>

        {/* Toast 通知 */}
        {toast && (
          <div style={{
            marginBottom: 12, padding: '10px 14px', borderRadius: 10, fontSize: 13,
            background: toast.ok ? M.primary + '18' : M.error + '18',
            color: toast.ok ? M.primary : M.error,
            border: `1px solid ${toast.ok ? M.primary + '40' : M.error + '40'}`
          }}>
            {toast.ok ? '✅ ' : '❌ '}{toast.msg}
          </div>
        )}

        {/* Tab 切换 */}
        <div style={{ display: 'flex', gap: 4, paddingBottom: 0 }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{
                flex: 1, padding: '8px 4px 10px', border: 'none', cursor: 'pointer',
                background: 'transparent', fontSize: 13, fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? M.primary : M.muted,
                borderBottom: `2.5px solid ${activeTab === tab.key ? M.primary : 'transparent'}`,
                transition: 'all 0.18s'
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 内容区 */}
      <div style={{ padding: '20px 24px 24px', maxHeight: '55vh', overflowY: 'auto' }}>

        {/* ── 统计 ── */}
        {activeTab === 'stats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { label: '存储天数', value: stats.totalDates, color: M.primary, bg: M.primary+'14' },
                { label: '估算大小', value: fmtBytes(stats.estimatedSize), color: '#C27A3A', bg: M.secondary+'25' },
              ].map(item => (
                <div key={item.label} style={{ padding: '14px', borderRadius: 14, background: item.bg, textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: item.color }}>{item.value}</div>
                  <div style={{ fontSize: 12, color: M.muted, marginTop: 3 }}>{item.label}</div>
                </div>
              ))}
            </div>

            <div style={{ padding: '14px', borderRadius: 14, background: M.bg, border: `1px solid ${M.border}` }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: M.text, marginBottom: 8 }}>日期范围</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  { label: '最早记录', value: stats.oldestDate || '暂无' },
                  { label: '最新记录', value: stats.newestDate || '暂无' },
                ].map(item => (
                  <div key={item.label}>
                    <div style={{ fontSize: 11, color: M.muted }}>{item.label}</div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: M.text, marginTop: 2 }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <ModalBtn variant="ghost" fullWidth onClick={refreshStats} style={{ fontSize: 14 }}>
              🔄 刷新统计
            </ModalBtn>
          </div>
        )}

        {/* ── 导出 ── */}
        {activeTab === 'export' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 13, color: M.muted, lineHeight: 1.6 }}>
              将所有记录导出为 JSON 文件，可用于备份或跨设备迁移。
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <ModalBtn variant="primary" style={{ flex: 1 }} onClick={handleExport}>
                📤 生成导出数据
              </ModalBtn>
              {exportData && (
                <ModalBtn variant="secondary" style={{ flex: 1 }} onClick={handleDownload}>
                  💾 下载文件
                </ModalBtn>
              )}
            </div>
            {exportData && (
              <div>
                <div style={{ fontSize: 12, color: M.muted, marginBottom: 6 }}>导出数据预览（可复制）</div>
                <textarea
                  value={exportData} readOnly rows={8}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 12,
                    border: `1.5px solid ${M.border}`, background: M.bg,
                    fontFamily: 'monospace', fontSize: 11, color: M.muted,
                    resize: 'none', boxSizing: 'border-box', lineHeight: 1.5
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* ── 导入 ── */}
        {activeTab === 'import' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 13, color: M.muted, lineHeight: 1.6 }}>
              从备份文件恢复数据。导入会覆盖当前所有数据。
            </div>
            <div>
              <div style={{ fontSize: 12, color: M.muted, marginBottom: 6 }}>粘贴 JSON 数据</div>
              <ModalTextarea
                value={importData}
                onChange={e => setImportData(e.target.value)}
                placeholder="请粘贴从导出功能获得的 JSON 数据..."
                rows={8}
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
            </div>
            <ModalBtn variant="primary" fullWidth disabled={!importData.trim()} onClick={handleImport}>
              📥 导入数据
            </ModalBtn>
            <div style={{
              padding: '10px 14px', borderRadius: 12,
              background: M.secondary + '20', border: `1px solid ${M.secondary}60`
            }}>
              <div style={{ fontSize: 12, color: '#9A6020', lineHeight: 1.6 }}>
                ⚠️ 导入将覆盖当前所有记录，建议先导出当前数据作为备份。
              </div>
            </div>
          </div>
        )}

        {/* ── 清理 ── */}
        {activeTab === 'cleanup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, color: M.muted, lineHeight: 1.6 }}>
              清理不需要的数据，释放本地存储空间。
            </div>

            {/* 清理30天前 */}
            <button onClick={handleCleanup}
              style={{
                width: '100%', textAlign: 'left', padding: '14px 16px',
                borderRadius: 14, border: `1.5px solid ${M.secondary}50`,
                background: M.secondary + '18', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 12,
                transition: 'all 0.18s'
              }}
              onMouseEnter={e => (e.currentTarget.style.background = M.secondary + '30')}
              onMouseLeave={e => (e.currentTarget.style.background = M.secondary + '18')}
            >
              <div style={{ fontSize: 24, flexShrink: 0 }}>🗓️</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: M.text }}>清理 30 天前的数据</div>
                <div style={{ fontSize: 12, color: M.muted, marginTop: 2 }}>删除旧记录，保留最近30天</div>
              </div>
              <div style={{ color: M.muted }}>›</div>
            </button>

            {/* 清空所有 */}
            <button onClick={handleClearAll}
              style={{
                width: '100%', textAlign: 'left', padding: '14px 16px',
                borderRadius: 14, border: `1.5px solid ${M.error}40`,
                background: M.error + '10', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 12,
                transition: 'all 0.18s'
              }}
              onMouseEnter={e => (e.currentTarget.style.background = M.error + '20')}
              onMouseLeave={e => (e.currentTarget.style.background = M.error + '10')}
            >
              <div style={{ fontSize: 24, flexShrink: 0 }}>⚠️</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: M.error }}>清空所有数据</div>
                <div style={{ fontSize: 12, color: M.muted, marginTop: 2 }}>删除全部记录（不可撤销）</div>
              </div>
              <div style={{ color: M.error }}>›</div>
            </button>

            <div style={{
              padding: '10px 14px', borderRadius: 12,
              background: M.primary + '0c', border: `1px solid ${M.primary}25`
            }}>
              <div style={{ fontSize: 12, color: M.primary, lineHeight: 1.6 }}>
                💡 建议定期清理旧数据或导出备份，以保持最佳性能。
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};