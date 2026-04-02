import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, CreditCard as Edit2, Archive, Check, X } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'
];

export function ActivityManager() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', color: PRESET_COLORS[0] });
  const [showArchived, setShowArchived] = useState(false);

  const loadActivities = useCallback(async () => {
    if (!user) return;

    try {
      const query = supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!showArchived) {
        query.eq('is_archived', false);
      }

      const { data } = await query;
      setActivities(data || []);
    } catch (error) {
      console.error('Failed to load activities:', error);
    }
  }, [user, showArchived]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (editingId) {
      await supabase
        .from('activities')
        .update({ name: formData.name, color: formData.color, updated_at: new Date().toISOString() })
        .eq('id', editingId);
    } else {
      await supabase
        .from('activities')
        .insert({ user_id: user.id, name: formData.name, color: formData.color });
    }

    setFormData({ name: '', color: PRESET_COLORS[0] });
    setShowForm(false);
    setEditingId(null);
    loadActivities();
  };

  const handleEdit = (activity: Activity) => {
    setFormData({ name: activity.name, color: activity.color });
    setEditingId(activity.id);
    setShowForm(true);
  };

  const handleArchive = async (id: string, isArchived: boolean) => {
    await supabase
      .from('activities')
      .update({ is_archived: !isArchived })
      .eq('id', id);
    loadActivities();
  };

  const cancelEdit = () => {
    setFormData({ name: '', color: PRESET_COLORS[0] });
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-slate-800">Мои активности</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowArchived(!showArchived)}
            className="px-3 py-2 text-sm text-slate-600 hover:text-slate-800 transition"
          >
            {showArchived ? 'Скрыть архив' : 'Показать архив'}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            Добавить
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 rounded-lg">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Название
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Цвет
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full transition ${
                      formData.color === color ? 'ring-2 ring-offset-2 ring-slate-400' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
              >
                <Check className="w-4 h-4" />
                {editingId ? 'Сохранить' : 'Добавить'}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                className="flex items-center gap-2 bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg transition"
              >
                <X className="w-4 h-4" />
                Отмена
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className={`flex items-center justify-between p-4 rounded-lg border ${
              activity.is_archived ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: activity.color }}
              />
              <span className={`font-medium ${activity.is_archived ? 'text-slate-500' : 'text-slate-800'}`}>
                {activity.name}
              </span>
              {activity.is_archived && (
                <span className="text-xs text-slate-500 bg-slate-200 px-2 py-1 rounded">
                  В архиве
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(activity)}
                className="p-2 text-slate-600 hover:text-blue-600 transition"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleArchive(activity.id, activity.is_archived)}
                className="p-2 text-slate-600 hover:text-orange-600 transition"
              >
                <Archive className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {activities.length === 0 && (
          <p className="text-center text-slate-500 py-8">
            {showArchived ? 'Нет активностей в архиве' : 'Добавьте первую активность'}
          </p>
        )}
      </div>
    </div>
  );
}
