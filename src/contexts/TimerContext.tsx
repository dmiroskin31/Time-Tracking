import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];

interface TimerContextType {
  currentActivity: Activity | null;
  startTime: Date | null;
  elapsedSeconds: number;
  isRunning: boolean;
  startActivity: (activity: Activity) => void;
  stopActivity: () => Promise<void>;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (currentActivity && startTime) {
      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [currentActivity, startTime]);

  const startActivity = (activity: Activity) => {
    setCurrentActivity(activity);
    setStartTime(new Date());
    setElapsedSeconds(0);
  };

  const stopActivity = async () => {
    if (!user || !currentActivity || !startTime) return;

    const now = new Date();
    const durationMinutes = Math.round((now.getTime() - startTime.getTime()) / 1000 / 60);

    if (durationMinutes > 0) {
      const entryDate = startTime.toISOString().split('T')[0];
      const startTimeStr = startTime.toTimeString().slice(0, 5);

      await supabase.from('time_entries').insert({
        user_id: user.id,
        activity_id: currentActivity.id,
        entry_date: entryDate,
        start_time: startTimeStr,
        duration_minutes: durationMinutes,
      });
    }

    setCurrentActivity(null);
    setStartTime(null);
    setElapsedSeconds(0);
  };

  return (
    <TimerContext.Provider
      value={{
        currentActivity,
        startTime,
        elapsedSeconds,
        isRunning: !!currentActivity,
        startActivity,
        stopActivity,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within TimerProvider');
  }
  return context;
}
