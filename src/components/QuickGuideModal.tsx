import React from 'react';
import { X, Dumbbell, Flame, TrendingUp, ShieldCheck } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const QuickGuideModal: React.FC<Props> = ({ open, onClose }) => {
  if (!open) return null;

  const items = [
    {
      icon: Dumbbell,
      title: '1. Pick a Split & Beat Last Time',
      body: 'Go to Workout and tap any split (like Push A or Hyrox Engine). It automatically loads the exact exercises and set count from your last session with blank inputs and a subtle "Last:" hint so you can progressive overload cleanly. Any sets or exercises you add/delete carry over to next time.'
    },
    {
      icon: Flame,
      title: '2. Hybrid Ready (Gym, Run, Hyrox, Calisthenics)',
      body: 'Log barbell lifts (kg × reps), calisthenics (reps + optional added kg), runs (km + min with auto-pace), and Hyrox stations (meters/reps + time). Plus quick daily Steps and Treadmill inputs on Today.'
    },
    {
      icon: TrendingUp,
      title: '3. Bodyweight, Diet & Consistency',
      body: 'Log your morning weight and meals on Today or Diet. Check Progress for 1W / 1M / 3M / 1Y / All-time charts, weekly average weight loss/gain breakdowns, and your GitHub-style consistency heatmap.'
    },
    {
      icon: ShieldCheck,
      title: '4. Install & Zero Data Loss',
      body: 'Install directly from your browser menu ("Add to Home Screen" / "Install App"). All data is stored locally in IndexedDB so app updates never wipe your logs. Use Settings → Export JSON anytime for extra peace of mind.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-950 p-5 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Quick Guide</h2>
            <p className="text-xs text-zinc-400">Everything you need in 30 seconds</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100"
            aria-label="Close guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3.5 flex gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-zinc-100">{item.title}</h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="mt-5 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition"
        >
          Got it, let&apos;s train
        </button>
      </div>
    </div>
  );
};
