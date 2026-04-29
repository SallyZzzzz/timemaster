// 设计系统配置 - ADHD友好的低饱和度主题
export const theme = {
  // 主色调：低饱和度绿 + 暖桃色点缀
  colors: {
    primary: '#7BC5AE',           // 柔和薄荷绿
    secondary: '#F7C9A3',         // 暖杏色
    accent: '#E8B4A0',           // 暖桃色点缀
    
    // 背景色
    background: '#FEF9F0',        // 浅米白
    surface: '#FFFFFF',           // 纯白卡片
    surfaceVariant: '#F8F8F8',    // 浅灰变体
    
    // 文字色
    onSurface: '#2E3A3A',         // 深灰主文字
    onSurfaceVariant: '#8A9A9A',  // 辅助文字
    onBackground: '#2E3A3A',      // 背景上的文字
    
    // 状态色（低饱和度）
    success: '#7BC5AE',           // 成功 - 使用主色
    warning: '#F7C9A3',           // 警告 - 使用辅色  
    error: '#E8A5A5',             // 错误 - 低饱和度红
    info: '#A8C8E1',              // 信息 - 低饱和度蓝
    
    // 事件类型色彩（低饱和度）
    event: {
      work: '#B8D4C6',           // 工作 - 淡绿
      personal: '#F0C4A3',       // 个人 - 淡橙
      health: '#C8E2D8',         // 健康 - 薄荷绿
      learning: '#D1C7E8',       // 学习 - 淡紫
      leisure: '#F2D5C4',        // 休闲 - 暖米色
    }
  },
  
  // 圆角
  radius: {
    small: '12px',               // 日期格等小元素
    medium: '16px',              // 卡片主圆角
    large: '24px',               // 大卡片/弹窗
    button: '30px',              // 按钮圆角
  },
  
  // 阴影
  shadows: {
    light: '0 2px 8px rgba(0,0,0,0.03)',      // 轻阴影
    medium: '0 4px 12px rgba(0,0,0,0.05)',     // 卡片阴影
    heavy: '0 8px 24px rgba(0,0,0,0.08)',      // 重阴影
    button: '0 2px 4px rgba(0,0,0,0.06)',      // 按钮阴影
  },
  
  // 间距
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  
  // 字体大小
  typography: {
    h1: '28px',
    h2: '24px',
    h3: '20px',
    body: '16px',
    caption: '14px',
    small: '12px',
  },
  
  // 动画配置
  animations: {
    fast: '150ms ease-out',
    normal: '250ms ease-out', 
    slow: '400ms ease-out',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
  
  // Z层级
  zIndex: {
    base: 0,
    dropdown: 10,
    modal: 20,
    overlay: 30,
    tooltip: 40,
    toast: 50,
  }
};

// CSS变量生成器
export const generateCSSVariables = () => {
  const vars: Record<string, string> = {};
  
  // 颜色变量
  Object.entries(theme.colors).forEach(([key, value]) => {
    if (typeof value === 'string') {
      vars[`--color-${key}`] = value;
    } else {
      Object.entries(value).forEach(([subKey, subValue]) => {
        vars[`--color-${key}-${subKey}`] = subValue;
      });
    }
  });
  
  // 其他变量
  Object.entries(theme.radius).forEach(([key, value]) => {
    vars[`--radius-${key}`] = value;
  });
  
  Object.entries(theme.spacing).forEach(([key, value]) => {
    vars[`--spacing-${key}`] = value;
  });
  
  return vars;
};