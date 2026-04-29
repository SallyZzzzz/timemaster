import React, { useState } from 'react';
import { theme } from '../theme';

export interface EventCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export const defaultCategories: EventCategory[] = [
  { id: 'work', name: '工作', color: theme.colors.event.work, icon: '💼' },
  { id: 'personal', name: '个人', color: theme.colors.event.personal, icon: '🏠' },
  { id: 'health', name: '健康', color: theme.colors.event.health, icon: '🏃' },
  { id: 'learning', name: '学习', color: theme.colors.event.learning, icon: '📚' },
  { id: 'leisure', name: '休闲', color: theme.colors.event.leisure, icon: '🎮' },
];

interface CategoryManagerProps {
  isOpen: boolean;
  categories: EventCategory[];
  onClose: () => void;
  onSave: (categories: EventCategory[]) => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  isOpen,
  categories,
  onClose,
  onSave
}) => {
  const [editingCategories, setEditingCategories] = useState<EventCategory[]>(categories);
  const [newCategory, setNewCategory] = useState({ name: '', color: theme.colors.primary, icon: '📝' });

  if (!isOpen) return null;

  const handleAddCategory = () => {
    if (newCategory.name.trim()) {
      const category: EventCategory = {
        id: Date.now().toString(),
        name: newCategory.name.trim(),
        color: newCategory.color,
        icon: newCategory.icon
      };
      setEditingCategories([...editingCategories, category]);
      setNewCategory({ name: '', color: theme.colors.primary, icon: '📝' });
    }
  };

  const handleUpdateCategory = (id: string, updates: Partial<EventCategory>) => {
    setEditingCategories(categories => 
      categories.map(cat => cat.id === id ? { ...cat, ...updates } : cat)
    );
  };

  const handleDeleteCategory = (id: string) => {
    setEditingCategories(categories => categories.filter(cat => cat.id !== id));
  };

  const handleSave = () => {
    onSave(editingCategories);
    onClose();
  };

  const colorOptions = [
    theme.colors.event.work,
    theme.colors.event.personal,
    theme.colors.event.health,
    theme.colors.event.learning,
    theme.colors.event.leisure,
    theme.colors.primary,
    theme.colors.secondary,
    theme.colors.accent,
    '#FFB6C1', // 浅粉
    '#DDA0DD', // 梅花色
    '#87CEEB', // 天空蓝
    '#F0E68C', // 卡其色
  ];

  const iconOptions = ['💼', '🏠', '🏃', '📚', '🎮', '🍽️', '✈️', '🎯', '💡', '🎨', '🔧', '💻'];

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ 
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: theme.zIndex.modal 
      }}
    >
      <div 
        className="w-full max-w-md rounded-lg p-6 max-h-[80vh] overflow-y-auto"
        style={{
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.large,
          boxShadow: theme.shadows.heavy
        }}
      >
        {/* 标题 */}
        <div className="flex items-center justify-between mb-6">
          <h2 
            className="text-xl font-bold"
            style={{ color: theme.colors.onSurface }}
          >
            🏷️ 管理事件类别
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:scale-110 transition-transform"
            style={{
              backgroundColor: theme.colors.primary + '20',
              color: theme.colors.primary
            }}
          >
            ✕
          </button>
        </div>

        {/* 现有类别列表 */}
        <div className="space-y-3 mb-6">
          <h3 
            className="text-sm font-medium"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            现有类别
          </h3>
          {editingCategories.map((category) => (
            <div 
              key={category.id}
              className="flex items-center gap-3 p-3 rounded-lg"
              style={{
                backgroundColor: theme.colors.surfaceVariant,
                borderRadius: theme.radius.medium
              }}
            >
              {/* 图标选择 */}
              <select 
                value={category.icon}
                onChange={(e) => handleUpdateCategory(category.id, { icon: e.target.value })}
                className="text-xl bg-transparent border-none outline-none"
              >
                {iconOptions.map(icon => (
                  <option key={icon} value={icon}>{icon}</option>
                ))}
              </select>

              {/* 名称编辑 */}
              <input
                type="text"
                value={category.name}
                onChange={(e) => handleUpdateCategory(category.id, { name: e.target.value })}
                className="flex-1 bg-transparent border-none outline-none font-medium"
                style={{ color: theme.colors.onSurface }}
              />

              {/* 颜色选择 */}
              <div className="flex gap-1">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    onClick={() => handleUpdateCategory(category.id, { color })}
                    className={`w-6 h-6 rounded-full border-2 transition-all ${
                      category.color === color ? 'scale-110' : 'scale-100'
                    }`}
                    style={{
                      backgroundColor: color,
                      borderColor: category.color === color ? theme.colors.onSurface : 'transparent'
                    }}
                  />
                ))}
              </div>

              {/* 删除按钮 */}
              <button
                onClick={() => handleDeleteCategory(category.id)}
                className="p-1 rounded-full hover:scale-110 transition-transform"
                style={{
                  backgroundColor: theme.colors.error + '20',
                  color: theme.colors.error
                }}
              >
                🗑️
              </button>
            </div>
          ))}
        </div>

        {/* 添加新类别 */}
        <div 
          className="p-4 rounded-lg mb-6"
          style={{
            backgroundColor: theme.colors.primary + '10',
            borderRadius: theme.radius.medium
          }}
        >
          <h3 
            className="text-sm font-medium mb-3"
            style={{ color: theme.colors.primary }}
          >
            添加新类别
          </h3>
          <div className="flex items-center gap-3 mb-3">
            <select 
              value={newCategory.icon}
              onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })}
              className="text-xl bg-white rounded-lg px-2 py-1"
            >
              {iconOptions.map(icon => (
                <option key={icon} value={icon}>{icon}</option>
              ))}
            </select>

            <input
              type="text"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              placeholder="类别名称"
              className="flex-1 px-3 py-2 rounded-lg border"
              style={{
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.primary + '40',
                color: theme.colors.onSurface
              }}
            />
          </div>
          
          <div className="flex gap-1 mb-3">
            {colorOptions.map((color) => (
              <button
                key={color}
                onClick={() => setNewCategory({ ...newCategory, color })}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  newCategory.color === color ? 'scale-110' : 'scale-100'
                }`}
                style={{
                  backgroundColor: color,
                  borderColor: newCategory.color === color ? theme.colors.onSurface : 'transparent'
                }}
              />
            ))}
          </div>

          <button
            onClick={handleAddCategory}
            className="w-full py-2 rounded-full font-medium transition-all duration-200 hover:scale-105"
            style={{
              backgroundColor: theme.colors.primary,
              color: 'white',
              borderRadius: theme.radius.button
            }}
          >
            ➕ 添加类别
          </button>
        </div>

        {/* 保存按钮 */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full font-medium transition-all duration-200 hover:scale-105"
            style={{
              backgroundColor: theme.colors.surfaceVariant,
              color: theme.colors.onSurface,
              borderRadius: theme.radius.button
            }}
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 rounded-full font-medium transition-all duration-200 hover:scale-105"
            style={{
              backgroundColor: theme.colors.secondary,
              color: theme.colors.onSurface,
              borderRadius: theme.radius.button
            }}
          >
            ✅ 保存设置
          </button>
        </div>
      </div>
    </div>
  );
};