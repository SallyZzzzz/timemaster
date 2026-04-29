// ── 主题色相定义（5种基底色相）─────────────────────────────────────────
export interface ThemeHue {
  id: string;
  label: string;
  baseColor: string; // 明度50时的基准 hex（HSL L=50%）
  h: number;        // HSL 色相角度
  s: number;        // HSL 饱和度%（固定低饱和，ADHD友好）
}

export const THEME_HUES: ThemeHue[] = [
  { id: 'blue',   label: '蓝',  baseColor: '#A5D8D3', h: 177, s: 38 },
  { id: 'pink',   label: '粉',  baseColor: '#F4B8B8', h: 0,   s: 72 },
  { id: 'yellow', label: '黄',  baseColor: '#FFD966', h: 46,  s: 100 },
  { id: 'purple', label: '紫',  baseColor: '#B5B8E0', h: 234, s: 40 },
  { id: 'orange', label: '橙',  baseColor: '#F7C9A3', h: 28,  s: 84 },
];

// 将 HSL → HEX（整数版，避免浮点精度问题）
export function hslToHex(h: number, s: number, l: number): string {
  const sl = s / 100;
  const ll = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sl * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

// 根据 hueId + lightness(0-100) 生成最终颜色
// lightness 映射：0→L=90(很浅), 50→L=65(中), 100→L=35(较深)
export function resolveTypeColor(hueId: string, lightness: number): string {
  const hue = THEME_HUES.find(h => h.id === hueId) || THEME_HUES[0];
  // 映射 lightness[0,100] → L[88,32]（越高越深）
  const L = Math.round(88 - lightness * 0.56);
  return hslToHex(hue.h, hue.s, L);
}

// 事件类型定义
export interface EventType {
  id: string;
  name: string;
  color: string;       // 最终 hex，由 resolveTypeColor 计算
  hueId?: string;      // 色相 id（对应 THEME_HUES）
  lightness?: number;  // 明度偏移 0-100
  isDefault?: boolean;
}

// 预设色板（低饱和度，ADHD 友好）
export const PRESET_COLORS = [
  '#7BC5AE', '#F7C9A3', '#A5D8D3', '#F4B8B8',
  '#C5E0B4', '#FFD966', '#B5B8E0', '#E0B5D1',
  '#B8D4E8', '#F2D7A0',
];

// 默认事件类型列表
export const DEFAULT_EVENT_TYPES: EventType[] = [
  { id: 'default', name: '默认', color: '#1E7A64', hueId: 'blue', lightness: 78, isDefault: true },
];

// ── 文字颜色（WCAG AAA ≥ 7:1）────────────────────────────────────────
// 计算相对亮度（sRGB gamma 校正）
function sRGBLuminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// 对比度比（WCAG）
function contrastRatio(hex1: string, hex2: string): number {
  const parse = (hex: string) => {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)] as [number,number,number];
  };
  const L1 = sRGBLuminance(...parse(hex1));
  const L2 = sRGBLuminance(...parse(hex2));
  const lighter = Math.max(L1, L2);
  const darker  = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

// 返回对比度 ≥ 7:1 的文字颜色（通用，优先深色）
export const getTextColorForBg = (hexColor: string): string => {
  const dark  = '#1A2020';
  const light = '#FFFFFF';
  if (contrastRatio(hexColor, dark)  >= 7) return dark;
  if (contrastRatio(hexColor, light) >= 7) return light;
  return contrastRatio(hexColor, dark) >= contrastRatio(hexColor, light) ? dark : light;
};

// hex → HSL
function hexToHSL(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let s = 0, hue = 0;
  if (max !== min) {
    s = l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
    switch (max) {
      case r: hue = ((g - b) / (max - min) + (g < b ? 6 : 0)) / 6; break;
      case g: hue = ((b - r) / (max - min) + 2) / 6; break;
      case b: hue = ((r - g) / (max - min) + 4) / 6; break;
    }
  }
  return [Math.round(hue * 360), Math.round(s * 100), Math.round(l * 100)];
}

/**
 * 为事件块生成同色系文字颜色，保证对比度 ≥ 7:1
 * 算法：取背景色的色相，将明度/饱和度推向极端，
 *       浅色背景 → 深色系文字（低亮度高饱和），
 *       深色背景 → 浅色系文字（高亮度低饱和）
 */
export const getEventTextColor = (bgHex: string): string => {
  const [h, s] = hexToHSL(bgHex);
  const bgLum = sRGBLuminance(
    parseInt(bgHex.replace('#', '').slice(0, 2), 16),
    parseInt(bgHex.replace('#', '').slice(2, 4), 16),
    parseInt(bgHex.replace('#', '').slice(4, 6), 16),
  );

  // 浅色背景（亮度 > 0.18） → 生成同色系深色文字
  // 深色背景（亮度 ≤ 0.18） → 生成同色系浅色文字
  const useDark = bgLum > 0.18;

  // 生成候选颜色：在同色相下从极深到极浅逐步搜索，找到第一个对比度 ≥ 7:1 的
  const step = useDark ? -2 : 2;                   // 深色方向递减，浅色方向递增
  const startL = useDark ? 22 : 92;                 // 深色从L=22开始往深走，浅色从L=92开始往浅走
  const clampS = Math.min(Math.max(s, 25), 55);     // 保留色相但限制饱和度（ADHD友好，不刺眼）

  for (let L = startL; useDark ? L >= 8 : L <= 98; L += step) {
    const candidate = hslToHex(h, clampS, L);
    if (contrastRatio(bgHex, candidate) >= 7) return candidate;
  }

  // 兜底：用通用深/浅色
  return useDark ? '#1A2020' : '#FFFFFF';
};

// 事件数据类型定义
export interface Event {
  id: string;
  title: string;
  startTime: number; // 分钟数，0-1440
  duration: number;  // 持续时间（分钟）
  category: 'work' | 'meal' | 'rest' | 'exercise' | 'other';
  color: string;
  typeId?: string;   // 关联的事件类型 ID
  status: 'pending' | 'completed' | 'skipped' | 'postponed';
  createdAt: Date;
  originalDate?: string; // 原始日期（用于推迟的事件）
}

// 模板数据类型
export interface Template {
  id: string;
  name: string;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  events: Omit<Event, 'id' | 'status' | 'createdAt' | 'originalDate'>[];
}

// 粒子动画类型
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

// 时间工具函数
export const timeUtils = {
  // 将分钟数转换为时间字符串
  minutesToTimeString: (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  },

  // 将时间字符串转换为分钟数
  timeStringToMinutes: (timeString: string): number => {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  },

  // 将分钟数对齐到15分钟网格
  alignToGrid: (minutes: number): number => {
    return Math.round(minutes / 15) * 15;
  },

  // 获取当前时间的分钟数
  getCurrentMinutes: (): number => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  },

  // 格式化持续时间
  formatDuration: (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes}分钟`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
    }
  },

  // 格式化日期显示
  formatDate: (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // 格式化星期显示
  formatWeekday: (date: Date): string => {
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return weekdays[date.getDay()];
  },

  // 获取日期字符串（YYYY-MM-DD）- 使用本地时区，避免 toISOString() UTC 偏移问题
  getDateString: (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  // 从日期字符串创建Date对象
  fromDateString: (dateString: string): Date => {
    return new Date(dateString + 'T00:00:00');
  },

  // 获取周的开始日期（周一）
  getWeekStart: (date: Date): Date => {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  },

  // 获取一周的日期数组
  getWeekDates: (startDate: Date): Date[] => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date);
    }
    return dates;
  }
};

// 智能推迟算法
export class SmartPostponeEngine {
  private occupiedSlots: Set<number> = new Set();

  constructor(events: Event[]) {
    this.updateOccupiedSlots(events);
  }

  private updateOccupiedSlots(events: Event[]): void {
    this.occupiedSlots.clear();
    events.forEach(event => {
      if (event.status !== 'skipped') {
        for (let i = 0; i < event.duration; i += 15) {
          this.occupiedSlots.add(event.startTime + i);
        }
      }
    });
  }

  findSmartPostponeTime(event: Event, events: Event[]): number {
    this.updateOccupiedSlots(events.filter(e => e.id !== event.id));
    
    // 根据事件类别定义优先时间段
    const preferredRanges = this.getPreferredTimeRanges(event.category);
    
    // 在优先时间段中寻找可用时间
    for (const range of preferredRanges) {
      const availableTime = this.findAvailableSlot(range.start, range.end, event.duration);
      if (availableTime !== -1) {
        return availableTime;
      }
    }
    
    // 如果优先时间段都不可用，则在全天寻找
    return this.findAvailableSlot(6 * 60, 23 * 60, event.duration); // 6:00-23:00
  }

  private getPreferredTimeRanges(category: Event['category']): Array<{start: number, end: number}> {
    switch (category) {
      case 'meal':
        return [
          { start: 7 * 60, end: 9 * 60 },   // 7:00-9:00
          { start: 11 * 60, end: 13 * 60 }, // 11:00-13:00
          { start: 17 * 60, end: 19 * 60 }  // 17:00-19:00
        ];
      case 'work':
        return [
          { start: 9 * 60, end: 12 * 60 },  // 9:00-12:00
          { start: 14 * 60, end: 18 * 60 }  // 14:00-18:00
        ];
      case 'rest':
        return [
          { start: 13 * 60, end: 14 * 60 }, // 13:00-14:00
          { start: 21 * 60, end: 23 * 60 }  // 21:00-23:00
        ];
      case 'exercise':
        return [
          { start: 6 * 60, end: 8 * 60 },   // 6:00-8:00
          { start: 18 * 60, end: 20 * 60 }  // 18:00-20:00
        ];
      default:
        return [
          { start: 8 * 60, end: 22 * 60 }   // 8:00-22:00
        ];
    }
  }

  private findAvailableSlot(startMinute: number, endMinute: number, duration: number): number {
    for (let time = startMinute; time <= endMinute - duration; time += 15) {
      if (this.isSlotAvailable(time, duration)) {
        return time;
      }
    }
    return -1;
  }

  private isSlotAvailable(startTime: number, duration: number): boolean {
    for (let i = 0; i < duration; i += 15) {
      if (this.occupiedSlots.has(startTime + i)) {
        return false;
      }
    }
    return true;
  }
}

// 鼓励语句
export const encouragementMessages = [
  '太棒了！✨',
  '继续加油！🎉',
  '做得很好！👏',
  '你真厉害！💪',
  '完美完成！⭐',
  '坚持就是胜利！🔥',
  '你是最棒的！🌟',
  '继续保持！💖'
];

// 获取随机鼓励语句
export const getRandomEncouragement = (): string => {
  return encouragementMessages[Math.floor(Math.random() * encouragementMessages.length)];
};

// 奖励接口
export interface Reward {
  id: string;
  title: string;
  description: string;
  cost: number; // 所需积分
  type: 'small' | 'medium' | 'large'; // 奖励类型
  status: 'available' | 'redeemed' | 'removed'; // 状态
  redeemedAt?: number; // 兑换时间戳
}

// 用户积分系统
export interface UserProfile {
  totalPoints: number; // 总积分
  availablePoints: number; // 可用积分
  redeemedRewards: string[]; // 已兑换的奖励ID
  completedHardTasks: number; // 完成的高难度任务数
}