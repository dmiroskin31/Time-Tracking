import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];
type TimeEntry = Database['public']['Tables']['time_entries']['Row'] & {
  activity?: Activity;
};

export function TimelineView() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [activities, setActivities] = useState<Record<string, Activity>>({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const { data: activitiesData } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id);

      if (activitiesData) {
        const activitiesMap: Record<string, Activity> = {};
        activitiesData.forEach(activity => {
          activitiesMap[activity.id] = activity;
        });
        setActivities(activitiesMap);
      }

      const { data: entriesData } = await supabase
        .from('time_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('entry_date', selectedDate)
        .order('start_time');

      setEntries(entriesData || []);
    } catch (error) {
      console.error('Failed to load timeline data:', error);
    }
  }, [user, selectedDate]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 2000);
    return () => clearInterval(interval);
  }, [loadData]);

  const deleteEntry = async (id: string) => {
    await supabase.from('time_entries').delete().eq('id', id);
    loadData();
  };

  const changeDate = (delta: number) => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + delta);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const totalMinutes = entries.reduce((sum, entry) => sum + entry.duration_minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-slate-800">Лента времени</h2>
        <div className="flex items-center gap-4">
          <button
            onClick={() => changeDate(-1)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center min-w-[280px]">
            <p className="text-sm text-slate-600 capitalize">{formatDate(selectedDate)}</p>
            <p className="text-xs text-slate-500 mt-1">Всего: {totalHours} часов</p>
          </div>
          <button
            onClick={() => changeDate(1)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-[600px] overflow-y-auto">
        {entries.map((entry) => {
          const activity = activities[entry.activity_id];
          if (!activity) return null;

          return (
            <div
              key={entry.id}
              className="flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-slate-300 transition group"
            >
              <div className="flex items-center gap-3 flex-1">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: activity.color }}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-slate-600">{entry.start_time}</span>
                    <span className="font-medium text-slate-800">{activity.name}</span>
                    <span className="text-sm text-slate-500">({entry.duration_minutes} мин)</span>
                  </div>
                  {entry.notes && (
                    <p className="text-sm text-slate-600 mt-1">{entry.notes}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => deleteEntry(entry.id)}
                className="p-2 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}

        {entries.length === 0 && (
          <p className="text-center text-slate-500 py-12">
            Нет записей за этот день
          </p>
        )}
      </div>
    </div>
  );
}
