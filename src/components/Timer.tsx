import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Play, Pause, Plus } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];

export function Timer() {
  const { user } = useAuth();
  const { currentActivity, elapsedSeconds, isRunning, startActivity, stopActivity } = useTimer();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadActivities = useCallback(async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      setActivities(data || []);
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleActivityToggle = async (activity: Activity) => {
    if (isRunning && currentActivity?.id === activity.id) {
      await stopActivity();
    } else {
      if (isRunning && currentActivity) {
        await stopActivity();
      }
      startActivity(activity);
      setSelectedActivityId(activity.id);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-8 text-white">
      <div className="mb-8">
        <p className="text-blue-100 text-sm mb-2">Текущая активность</p>
        {currentActivity ? (
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: currentActivity.color }}
            />
            <h3 className="text-2xl font-bold">{currentActivity.name}</h3>
          </div>
        ) : (
          <h3 className="text-2xl font-bold text-blue-100 mb-4">Выберите активность</h3>
        )}

        <div className="text-5xl font-mono font-bold tracking-wider mb-6">
          {formatTime(elapsedSeconds)}
        </div>

        {currentActivity && (
          <button
            onClick={() => handleActivityToggle(currentActivity)}
            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 px-6 py-3 rounded-lg font-semibold transition transform hover:scale-105"
          >
            <Pause className="w-5 h-5" />
            Остановить
          </button>
        )}
      </div>

      <div className="space-y-3">
        <p className="text-blue-100 text-sm font-semibold">Выберите дело:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto">
          {isLoading ? (
            <div className="col-span-2 text-center py-8 text-blue-100">
              <p className="text-sm">Загрузка...</p>
            </div>
          ) : activities.length === 0 ? (
            <div className="col-span-2 text-center py-8 text-blue-100">
              <p className="text-sm mb-2">Добавьте активности в настройках</p>
              <Plus className="w-5 h-5 mx-auto opacity-50" />
            </div>
          ) : (
            activities.map((activity) => (
              <button
                key={activity.id}
                onClick={() => handleActivityToggle(activity)}
                className={`flex items-center gap-3 p-4 rounded-lg font-medium transition transform hover:scale-105 ${
                  isRunning && currentActivity?.id === activity.id
                    ? 'bg-white text-blue-700 shadow-xl'
                    : 'bg-blue-500 hover:bg-blue-400 text-white'
                }`}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: activity.color }}
                />
                <span className="flex-1 text-left">{activity.name}</span>
                {isRunning && currentActivity?.id === activity.id && (
                  <Pause className="w-4 h-4" />
                )}
                {!isRunning && (
                  <Play className="w-4 h-4 opacity-60" />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
