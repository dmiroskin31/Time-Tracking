import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Clock, Calendar, Save } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];

const TIME_SLOTS = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = i % 2 === 0 ? '00' : '30';
  return `${hour.toString().padStart(2, '0')}:${minute}`;
});

export function TimeEntryForm() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedActivity, setSelectedActivity] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');

  const loadActivities = useCallback(async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_archived', false)
        .order('name');

      if (data && data.length > 0) {
        setActivities(data);
        setSelectedActivity(data[0].id);
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
    }
  }, [user]);

  useEffect(() => {
    loadActivities();
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes() >= 30 ? '30' : '00';
    setSelectedTime(`${currentHour.toString().padStart(2, '0')}:${currentMinute}`);
  }, [loadActivities]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedActivity) return;

    const { error } = await supabase
      .from('time_entries')
      .insert({
        user_id: user.id,
        activity_id: selectedActivity,
        entry_date: selectedDate,
        start_time: selectedTime,
        duration_minutes: 30,
        notes: notes || null
      });

    if (error) {
      setMessage('Ошибка при сохранении');
    } else {
      setMessage('Запись сохранена');
      setNotes('');

      const nextTimeIndex = TIME_SLOTS.indexOf(selectedTime) + 1;
      if (nextTimeIndex < TIME_SLOTS.length) {
        setSelectedTime(TIME_SLOTS[nextTimeIndex]);
      }
    }

    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="w-6 h-6 text-blue-500" />
        <h2 className="text-xl font-semibold text-slate-800">Добавить запись</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Дата
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <Clock className="w-4 h-4 inline mr-1" />
              Время начала
            </label>
            <select
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              required
            >
              {TIME_SLOTS.map(time => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Активность
          </label>
          {activities.length === 0 ? (
            <p className="text-slate-500 py-3">Сначала добавьте активности</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {activities.map((activity) => (
                <button
                  key={activity.id}
                  type="button"
                  onClick={() => setSelectedActivity(activity.id)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition ${
                    selectedActivity === activity.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: activity.color }}
                  />
                  <span className="text-sm font-medium text-slate-800">{activity.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Заметки (опционально)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
            rows={3}
            placeholder="Дополнительная информация..."
          />
        </div>

        {message && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={activities.length === 0}
          className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          Сохранить запись (30 минут)
        </button>
      </form>
    </div>
  );
}
