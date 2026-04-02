import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { BarChart3, PieChart, TrendingUp, Calendar } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];
type TimeEntry = Database['public']['Tables']['time_entries']['Row'];

type PeriodType = 'week' | 'month' | 'year' | 'custom';

interface ActivityStats {
  activity: Activity;
  totalMinutes: number;
  percentage: number;
  entries: number;
}

export function Analytics() {
  const { user } = useAuth();
  const [stats, setStats] = useState<ActivityStats[]>([]);
  const [periodType, setPeriodType] = useState<PeriodType>('week');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalHours, setTotalHours] = useState(0);

  const getDateRange = useCallback(() => {
    const today = new Date();
    const start = new Date();
    const end = new Date();

    if (periodType === 'custom') {
      if (!startDate || !endDate) return null;
      return { start: startDate, end: endDate };
    }

    if (periodType === 'week') {
      start.setDate(today.getDate() - 7);
    } else if (periodType === 'month') {
      start.setMonth(today.getMonth() - 1);
    } else if (periodType === 'year') {
      start.setFullYear(today.getFullYear() - 1);
    }

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  }, [periodType, startDate, endDate]);

  const loadData = useCallback(async () => {
    if (!user) return;

    const dateRange = getDateRange();
    if (!dateRange) return;

    try {
      const { data: activitiesData } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id);

      let activities: Record<string, Activity> = {};
      if (activitiesData) {
        activities = {};
        activitiesData.forEach(activity => {
          activities[activity.id] = activity;
        });
      }

      const { data: entriesData } = await supabase
        .from('time_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_date', dateRange.start)
        .lte('entry_date', dateRange.end);

      if (entriesData && activitiesData) {
        const activityStats: Record<string, { totalMinutes: number; entries: number }> = {};

        entriesData.forEach((entry: TimeEntry) => {
          if (!activityStats[entry.activity_id]) {
            activityStats[entry.activity_id] = { totalMinutes: 0, entries: 0 };
          }
          activityStats[entry.activity_id].totalMinutes += entry.duration_minutes;
          activityStats[entry.activity_id].entries += 1;
        });

        const totalMinutes = Object.values(activityStats).reduce((sum, stat) => sum + stat.totalMinutes, 0);
        setTotalHours(totalMinutes / 60);

        const statsArray: ActivityStats[] = Object.entries(activityStats)
          .map(([activityId, stat]) => ({
            activity: activities[activityId],
            totalMinutes: stat.totalMinutes,
            percentage: totalMinutes > 0 ? (stat.totalMinutes / totalMinutes) * 100 : 0,
            entries: stat.entries
          }))
          .filter(stat => stat.activity)
          .sort((a, b) => b.totalMinutes - a.totalMinutes);

        setStats(statsArray);
      }
    } catch (error) {
      console.error('Failed to load analytics data:', error);
    }
  }, [user, getDateRange]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  const formatHours = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}ч ${mins}м`;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-500" />
            <h2 className="text-xl font-semibold text-slate-800">Аналитика</h2>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setPeriodType('week')}
              className={`px-4 py-2 rounded-lg transition ${
                periodType === 'week'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Неделя
            </button>
            <button
              onClick={() => setPeriodType('month')}
              className={`px-4 py-2 rounded-lg transition ${
                periodType === 'month'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Месяц
            </button>
            <button
              onClick={() => setPeriodType('year')}
              className={`px-4 py-2 rounded-lg transition ${
                periodType === 'year'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Год
            </button>
            <button
              onClick={() => setPeriodType('custom')}
              className={`px-4 py-2 rounded-lg transition ${
                periodType === 'custom'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Период
            </button>
          </div>
        </div>

        {periodType === 'custom' && (
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                От
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                До
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
        )}

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm text-slate-600">Всего отслежено</p>
              <p className="text-3xl font-bold text-slate-800">{totalHours.toFixed(1)} часов</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-800">Распределение по активностям</h3>
            </div>
            <div className="space-y-3">
              {stats.map((stat) => (
                <div key={stat.activity.id} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: stat.activity.color }}
                      />
                      <span className="text-sm font-medium text-slate-800">
                        {stat.activity.name}
                      </span>
                    </div>
                    <span className="text-sm text-slate-600">
                      {formatHours(stat.totalMinutes)} ({stat.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${stat.percentage}%`,
                        backgroundColor: stat.activity.color
                      }}
                    />
                  </div>
                </div>
              ))}

              {stats.length === 0 && (
                <p className="text-center text-slate-500 py-8">
                  Нет данных за выбранный период
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-800">Статистика активностей</h3>
            </div>
            <div className="space-y-3">
              {stats.map((stat) => (
                <div
                  key={stat.activity.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: stat.activity.color }}
                    />
                    <div>
                      <p className="font-medium text-slate-800">{stat.activity.name}</p>
                      <p className="text-xs text-slate-500">{stat.entries} записей</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-800">{formatHours(stat.totalMinutes)}</p>
                    <p className="text-xs text-slate-500">{stat.percentage.toFixed(1)}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
