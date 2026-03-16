import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ActivityManager } from './ActivityManager';
import { Timer } from './Timer';
import { TimelineView } from './TimelineView';
import { Analytics } from './Analytics';
import { CalendarView } from './CalendarView';
import { LogOut, Clock, BarChart3, Calendar, List, Settings } from 'lucide-react';
import { TimerProvider } from '../contexts/TimerContext';

type Tab = 'track' | 'timeline' | 'analytics' | 'calendar' | 'activities';

function DashboardContent() {
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('track');

  const tabs = [
    { id: 'track' as Tab, label: 'Запись', icon: Clock },
    { id: 'timeline' as Tab, label: 'Лента', icon: List },
    { id: 'analytics' as Tab, label: 'Аналитика', icon: BarChart3 },
    { id: 'calendar' as Tab, label: 'Календарь', icon: Calendar },
    { id: 'activities' as Tab, label: 'Активности', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="bg-blue-500 p-2 rounded-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-slate-800">Time Tracker</h1>
            </div>

            <button
              onClick={signOut}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
              Выйти
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-6">
          {activeTab === 'track' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Timer />
              </div>
              <TimelineView />
            </div>
          )}

          {activeTab === 'timeline' && <TimelineView />}

          {activeTab === 'analytics' && <Analytics />}

          {activeTab === 'calendar' && <CalendarView />}

          {activeTab === 'activities' && <ActivityManager />}
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  return (
    <TimerProvider>
      <DashboardContent />
    </TimerProvider>
  );
}
