import React, { useState, useEffect } from 'react';

interface StorageIndicatorProps {
  lastSaved?: Date;
}

export const StorageIndicator: React.FC<StorageIndicatorProps> = ({ lastSaved }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (lastSaved) {
      setIsVisible(true);
      const timer = setTimeout(() => setIsVisible(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [lastSaved]);

  if (!isVisible || !lastSaved) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-green-100 border border-green-300 rounded-lg px-3 py-2 shadow-lg z-40">
      <div className="flex items-center gap-2 text-green-800">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
        <span className="text-sm font-medium">
          已保存 {lastSaved.toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
};