import React from 'react';

export interface StorageManager {
  // 事件存储
  saveEvents: (date: string, events: any[]) => void;
  loadEvents: (date: string) => any[] | null;
  
  // 用户资料存储
  saveUserProfile: (profile: any) => void;
  loadUserProfile: () => any | null;
  
  // 奖励系统存储
  saveRewards: (rewards: any[]) => void;
  loadRewards: () => any[] | null;
  
  // 模板存储
  saveTemplate: (dayOfWeek: number, template: any[]) => void;
  loadTemplate: (dayOfWeek: number) => any[] | null;
  
  // 应用设置存储
  saveAppSettings: (settings: any) => void;
  loadAppSettings: () => any | null;
  
  // 数据导出和导入
  exportAllData: () => string;
  importAllData: (data: string) => boolean;
  
  // 数据清理
  clearAllData: () => void;
  clearDateRange: (startDate: string, endDate: string) => void;
}

class LocalStorageManager implements StorageManager {
  private prefix = 'timeblocks-';
  
  private getKey(type: string, identifier?: string): string {
    return identifier ? `${this.prefix}${type}-${identifier}` : `${this.prefix}${type}`;
  }
  
  private safeGet(key: string): any | null {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.warn(`Failed to load data from ${key}:`, error);
      return null;
    }
  }
  
  private safeSet(key: string, data: any): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Failed to save data to ${key}:`, error);
      // 尝试清理旧数据为新数据腾出空间
      this.cleanupOldData();
      try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
      } catch (retryError) {
        console.error(`Retry save failed for ${key}:`, retryError);
        return false;
      }
    }
  }
  
  // 事件存储
  saveEvents(date: string, events: any[]): void {
    this.safeSet(this.getKey('events', date), {
      date,
      events,
      lastSaved: new Date().toISOString()
    });
  }
  
  loadEvents(date: string): any[] | null {
    const data = this.safeGet(this.getKey('events', date));
    return data ? data.events : null;
  }
  
  // 用户资料存储
  saveUserProfile(profile: any): void {
    this.safeSet(this.getKey('user-profile'), {
      ...profile,
      lastUpdated: new Date().toISOString()
    });
  }
  
  loadUserProfile(): any | null {
    return this.safeGet(this.getKey('user-profile'));
  }
  
  // 奖励系统存储
  saveRewards(rewards: any[]): void {
    this.safeSet(this.getKey('rewards'), {
      rewards,
      lastUpdated: new Date().toISOString()
    });
  }
  
  loadRewards(): any[] | null {
    const data = this.safeGet(this.getKey('rewards'));
    return data ? data.rewards : null;
  }
  
  // 模板存储
  saveTemplate(dayOfWeek: number, template: any[]): void {
    this.safeSet(this.getKey('template', dayOfWeek.toString()), {
      dayOfWeek,
      template,
      lastUpdated: new Date().toISOString()
    });
  }
  
  loadTemplate(dayOfWeek: number): any[] | null {
    const data = this.safeGet(this.getKey('template', dayOfWeek.toString()));
    return data ? data.template : null;
  }
  
  // 应用设置存储
  saveAppSettings(settings: any): void {
    this.safeSet(this.getKey('app-settings'), {
      ...settings,
      lastUpdated: new Date().toISOString()
    });
  }
  
  loadAppSettings(): any | null {
    return this.safeGet(this.getKey('app-settings'));
  }
  
  // 获取所有存储的日期
  getAllStoredDates(): string[] {
    const dates: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`${this.prefix}events-`)) {
        const date = key.replace(`${this.prefix}events-`, '');
        // 验证日期格式 YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          dates.push(date);
        }
      }
    }
    return dates.sort();
  }
  
  // 数据导出
  exportAllData(): string {
    const allData: any = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      userProfile: this.loadUserProfile(),
      rewards: this.loadRewards(),
      appSettings: this.loadAppSettings(),
      events: {},
      templates: {}
    };
    
    // 导出所有日期的事件
    const dates = this.getAllStoredDates();
    dates.forEach(date => {
      const events = this.loadEvents(date);
      if (events) {
        allData.events[date] = events;
      }
    });
    
    // 导出所有模板
    for (let day = 0; day < 7; day++) {
      const template = this.loadTemplate(day);
      if (template) {
        allData.templates[day] = template;
      }
    }
    
    return JSON.stringify(allData, null, 2);
  }
  
  // 数据导入
  importAllData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);
      
      // 验证数据格式
      if (!data.version || !data.exportDate) {
        throw new Error('Invalid data format');
      }
      
      // 导入用户资料
      if (data.userProfile) {
        this.saveUserProfile(data.userProfile);
      }
      
      // 导入奖励
      if (data.rewards) {
        this.saveRewards(data.rewards);
      }
      
      // 导入应用设置
      if (data.appSettings) {
        this.saveAppSettings(data.appSettings);
      }
      
      // 导入事件
      if (data.events) {
        Object.entries(data.events).forEach(([date, events]) => {
          this.saveEvents(date, events as any[]);
        });
      }
      
      // 导入模板
      if (data.templates) {
        Object.entries(data.templates).forEach(([day, template]) => {
          this.saveTemplate(parseInt(day), template as any[]);
        });
      }
      
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }
  
  // 清理旧数据（保留最近30天的数据）
  private cleanupOldData(): void {
    const dates = this.getAllStoredDates();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];
    
    dates.forEach(date => {
      if (date < cutoffDate) {
        localStorage.removeItem(this.getKey('events', date));
      }
    });
  }
  
  // 清空所有数据
  clearAllData(): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }
  
  // 清理指定日期范围的数据
  clearDateRange(startDate: string, endDate: string): void {
    const dates = this.getAllStoredDates();
    dates.forEach(date => {
      if (date >= startDate && date <= endDate) {
        localStorage.removeItem(this.getKey('events', date));
      }
    });
  }
  
  // 获取存储统计信息
  getStorageStats(): {
    totalDates: number;
    oldestDate: string | null;
    newestDate: string | null;
    estimatedSize: number;
  } {
    const dates = this.getAllStoredDates();
    let estimatedSize = 0;
    
    // 估算存储大小
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        const value = localStorage.getItem(key);
        if (value) {
          estimatedSize += key.length + value.length;
        }
      }
    }
    
    return {
      totalDates: dates.length,
      oldestDate: dates.length > 0 ? dates[0] : null,
      newestDate: dates.length > 0 ? dates[dates.length - 1] : null,
      estimatedSize: estimatedSize * 2 // 估算字节数（UTF-16）
    };
  }
}

// 全局存储管理器实例
export const storageManager = new LocalStorageManager();

// 便捷的存储钩子
export const useAutoSave = (data: any, key: string, delay = 1000) => {
  const timeoutRef = React.useRef<NodeJS.Timeout>();
  
  React.useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, delay);
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, key, delay]);
};