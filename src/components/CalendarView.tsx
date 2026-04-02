import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];
type TimeEntry = Database['public']['Tables']['time_entries']['Row'];

interface DayData {
  date: string;
  totalMinutes: number;
  entries: TimeEntry[];
  activities: Activity[];
}

export function CalendarView() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthData, setMonthData] = useState<Record<string, DayData>>({});

  const loadMonthData = useCallback(async () => {
    if (!user) return;

    try {
      const { data: activitiesData } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id);

      const activitiesMap: Record<string, Activity> = {};
      if (activitiesData) {
        activitiesData.forEach(activity => {
          activitiesMap[activity.id] = activity;
        });
      }

      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const { data: entriesData } = await supabase
        .from('time_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_date', firstDay.toISOString().split('T')[0])
        .lte('entry_date', lastDay.toISOString().split('T')[0]);

      if (entriesData) {
        const dataByDay: Record<string, DayData> = {};

        entriesData.forEach((entry: TimeEntry) => {
          if (!dataByDay[entry.entry_date]) {
            dataByDay[entry.entry_date] = {
              date: entry.entry_date,
              totalMinutes: 0,
              entries: [],
              activities: []
            };
          }
          dataByDay[entry.entry_date].totalMinutes += entry.duration_minutes;
          dataByDay[entry.entry_date].entries.push(entry);

          const activity = activitiesMap[entry.activity_id];
          if (activity && !dataByDay[entry.entry_date].activities.find(a => a.id === activity.id)) {
            dataByDay[entry.entry_date].activities.push(activity);
          }
        });

        setMonthData(dataByDay);
      }
    } catch (error) {
      console.error('Failed to load calendar data:', error);
    }
  }, [user, currentMonth]);

  useEffect(() => {
    loadMonthData();
  }, [loadMonthData]);

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < (startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1); i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  };

  const changeMonth = (delta: number) => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1));
  };

  const formatMonthYear = () => {
    return currentMonth.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  };

  const getDateKey = (day: number) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    return date.toISOString().split('T')[0];
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-slate-800 capitalize">{formatMonthYear()}</h2>
        <div className="flex gap-2">
          <button
            onClick={() => changeMonth(-1)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="px-4 py-2 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Сегодня
          </button>
          <button
            onClick={() => changeMonth(1)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
          <div key={day} className="text-center text-sm font-semibold text-slate-600 py-2">
            {day}
          </div>
        ))}

        {getDaysInMonth().map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="aspect-square" />;
          }

          const dateKey = getDateKey(day);
          const dayData = monthData[dateKey];
          const hours = dayData ? (dayData.totalMinutes / 60).toFixed(1) : 0;

          return (
            <div
              key={day}
              className={`aspect-square border rounded-lg p-2 transition ${
                isToday(day)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex flex-col h-full">
                <span className={`text-sm font-semibold ${
                  isToday(day) ? 'text-blue-600' : 'text-slate-700'
                }`}>
                  {day}
                </span>
                {dayData && (
                  <div className="mt-auto space-y-1">
                    <div className="flex flex-wrap gap-1">
                      {dayData.activities.slice(0, 3).map(activity => (
                        <div
                          key={activity.id}
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: activity.color }}
                          title={activity.name}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 font-medium">{hours}ч</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
          <p className="text-sm text-slate-600 mb-1">Всего за месяц</p>
          <p className="text-2xl font-bold text-slate-800">
            {(Object.values(monthData).reduce((sum, day) => sum + day.totalMinutes, 0) / 60).toFixed(1)} часов
          </p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
          <p className="text-sm text-slate-600 mb-1">Активных дней</p>
          <p className="text-2xl font-bold text-slate-800">
            {Object.keys(monthData).length}
          </p>
        </div>
      </div>
    </div>
  );
}
