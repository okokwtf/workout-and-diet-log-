import React, { useCallback, useEffect, useState } from 'react';
import {
  DailyLog,
  ExerciseDef,
  SavedFood,
  SplitDay,
  UserSettings,
  WorkoutSession
} from './types';
import { DEFAULT_SETTINGS } from './data/exercises';
import {
  deleteFromStore,
  initAndSeedDB,
  putInStore,
  setMeta
} from './db/indexedDb';
import { todayISO } from './utils/format';
import { TodayTab } from './components/TodayTab';
import { WorkoutTab } from './components/WorkoutTab';
import { DietTab } from './components/DietTab';
import { ProgressTab } from './components/ProgressTab';
import { QuickGuideModal } from './components/QuickGuideModal';
import { SettingsModal } from './components/SettingsModal';
import { BarChart3, CalendarDays, Dumbbell, HelpCircle, Settings, Utensils } from 'lucide-react';

type Tab = 'today' | 'workout' | 'diet' | 'progress';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [exercises, setExercises] = useState<ExerciseDef[]>([]);
  const [splits, setSplits] = useState<SplitDay[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [savedFoods, setSavedFoods] = useState<SavedFood[]>([]);

  const [showGuide, setShowGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const loadAll = useCallback(async () => {
    const data = await initAndSeedDB();
    setSettings(data.settings);
    setExercises(data.exercises);
    setSplits(data.splits);
    setWorkouts(data.workouts);
    setDailyLogs(data.dailyLogs);
    setSavedFoods(data.savedFoods);
    if (!data.settings.onboardingSeen) {
      setShowGuide(true);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const today = todayISO();
  const todayLog: DailyLog = dailyLogs.find((d) => d.date === today) || { date: today, meals: [] };

  const updateDaily = async (updated: DailyLog) => {
    setDailyLogs((prev) => {
      const idx = prev.findIndex((d) => d.date === updated.date);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [...prev, updated].sort((a, b) => a.date.localeCompare(b.date));
    });
    await putInStore('dailyLogs', updated);
  };

  const updateSettings = async (next: UserSettings) => {
    setSettings(next);
    await setMeta('settings', next);
  };

  const saveWorkout = async (session: WorkoutSession) => {
    setWorkouts((prev) => {
      const filtered = prev.filter((w) => w.id !== session.id);
      return [session, ...filtered].sort((a, b) => b.startedAt - a.startedAt);
    });
    await putInStore('workouts', session);
  };

  const deleteWorkout = async (id: string) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    await deleteFromStore('workouts', id);
  };

  const saveSplit = async (split: SplitDay) => {
    setSplits((prev) => {
      const idx = prev.findIndex((s) => s.id === split.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = split;
        return next;
      }
      return [...prev, split];
    });
    await putInStore('splits', split);
  };

  const deleteSplit = async (id: string) => {
    setSplits((prev) => prev.filter((s) => s.id !== id));
    await deleteFromStore('splits', id);
  };

  const addExercise = async (ex: ExerciseDef) => {
    setExercises((prev) => [...prev, ex]);
    await putInStore('exercises', ex);
  };

  const saveFood = async (food: SavedFood) => {
    setSavedFoods((prev) => [...prev, food]);
    await putInStore('savedFoods', food);
  };

  const deleteSavedFood = async (id: string) => {
    setSavedFoods((prev) => prev.filter((f) => f.id !== id));
    await deleteFromStore('savedFoods', id);
  };

  const closeGuide = () => {
    setShowGuide(false);
    if (!settings.onboardingSeen) {
      updateSettings({ ...settings, onboardingSeen: true });
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Loading your logs...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-zinc-950/85 backdrop-blur border-b border-zinc-800/70">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-zinc-100 leading-none">Iron &amp; Pace</h1>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowGuide(true)}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
              aria-label="Quick Guide"
              title="Quick Guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
              aria-label="Settings"
              title="Settings & Backup"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 pb-24">
        {tab === 'today' && (
          <TodayTab
            dailyLog={todayLog}
            onUpdateDaily={updateDaily}
            workouts={workouts}
            allDailyLogs={dailyLogs}
            settings={settings}
            onNavigate={setTab}
          />
        )}
        {tab === 'workout' && (
          <WorkoutTab
            exercises={exercises}
            splits={splits}
            workouts={workouts}
            settings={settings}
            onSaveWorkout={saveWorkout}
            onDeleteWorkout={deleteWorkout}
            onSaveSplit={saveSplit}
            onDeleteSplit={deleteSplit}
            onAddExercise={addExercise}
          />
        )}
        {tab === 'diet' && (
          <DietTab
            dailyLog={todayLog}
            onUpdateDaily={updateDaily}
            savedFoods={savedFoods}
            onSaveFood={saveFood}
            onDeleteSavedFood={deleteSavedFood}
            settings={settings}
          />
        )}
        {tab === 'progress' && (
          <ProgressTab
            workouts={workouts}
            dailyLogs={dailyLogs}
            exercises={exercises}
            settings={settings}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/90 backdrop-blur border-t border-zinc-800/80 safe-pb">
        <div className="max-w-xl mx-auto grid grid-cols-4 h-16">
          {(
            [
              { id: 'today', label: 'Today', icon: CalendarDays },
              { id: 'workout', label: 'Workout', icon: Dumbbell },
              { id: 'diet', label: 'Diet', icon: Utensils },
              { id: 'progress', label: 'Progress', icon: BarChart3 }
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <QuickGuideModal open={showGuide} onClose={closeGuide} />
      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onDataImported={loadAll}
        canInstall={!!installPrompt}
        onInstallClick={handleInstall}
      />
    </div>
  );
}

export default App;
