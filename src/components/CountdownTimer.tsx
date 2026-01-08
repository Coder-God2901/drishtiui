/**
 * CountdownTimer Component
 * 
 * Displays a live countdown timer for scheduled gate recommendations
 */

import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetTime: Date;
  onExpire?: () => void;
  className?: string;
  compact?: boolean;
}

export function CountdownTimer({ 
  targetTime, 
  onExpire, 
  className = '',
  compact = false 
}: CountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date().getTime();
      const target = new Date(targetTime).getTime();
      const remaining = Math.max(0, target - now);

      setTimeRemaining(remaining);

      if (remaining === 0 && onExpire) {
        onExpire();
      }
    };

    // Initial update
    updateCountdown();

    // Update every second
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [targetTime, onExpire]);

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (compact) {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  if (timeRemaining === 0) {
    return (
      <div className={`flex items-center gap-1 text-xs text-gray-500 ${className}`}>
        <Clock className="w-3 h-3" />
        <span>Executing...</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 text-xs font-medium text-amber-600 ${className}`}>
      <Clock className="w-3 h-3" />
      <span>{formatTime(timeRemaining)}</span>
    </div>
  );
}
