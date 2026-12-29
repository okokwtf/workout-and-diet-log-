import React, { useMemo, useState } from 'react';
import { DailyLog, WorkoutSession } from '../types';
import { addDaysISO, formatShortDate, todayISO } from '../utils/format';

interface Props {
  workouts: WorkoutSession[];
  dailyLogs: DailyLog[];
}

type HeatmapMode = 'combined' | 'workout' | 'diet';

export const ConsistencyHeatmap: React.FC<Props> = ({ workouts, dailyLogs }) => {
  const [mode, setMode] = useState<HeatmapMode>('combined');
  const [selectedDay, setSelectedDay] = useState<{ date: string; label: string } | null>(null);

  const { weeks, activeCount, currentStreak } = useMemo(() => {
    const today = todayISO();
    const workoutMap = new Map<string, number>();
    for (const w of workouts) {
      if (w.finishedAt) {
        workoutMap.set(w.date, (workoutMap.get(w.date) || 0) + 1);
      }
    }

    const dailyMap = new Map<string, DailyLog>();
    for (const d of dailyLogs) {
      dailyMap.set(d.date, d);
    }

    // 20 weeks = 140 days, aligned so the last column ends on today's week
    const todayDate = new Date();
    const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
    const totalDays = 19 * 7 + (dayOfWeek + 1);
    const startISO = addDaysISO(today, -(totalDays - 1));

    const cols: { date: string; level: 0 | 1 | 2 | 3 | 4; label: string }[][] = [];
    let currentCol: { date: string; level: 0 | 1 | 2 | 3 | 4; label: string }[] = [];
    let countActive = 0;

    for (let i = 0; i < totalDays; i++) {
      const date = addDaysISO(startISO, i);
      const wCount = workoutMap.get(date) || 0;
      const dl = dailyMap.get(date);
      const hasDiet = (dl?.meals?.length || 0) > 0;
      const hasCardio = (dl?.steps || 0) >= 5000 || (dl?.treadmillKm || 0) > 0;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      const parts: string[] = [];
      if (wCount > 0) parts.push(`${wCount} workout`);
      if (hasDiet) parts.push(`${dl!.meals.length} meals`);
      if (dl?.steps) parts.push(`${dl.steps.toLocaleString()} steps`);

      if (mode === 'workout') {
        if (wCount === 1) level = 3;
        else if (wCount >= 2) level = 4;
        else if (hasCardio) level = 1;
      } else if (mode === 'diet') {
        const mc = dl?.meals?.length || 0;
        if (mc >= 3) level = 4;
        else if (mc === 2) level = 3;
        else if (mc === 1) level = 2;
      } else {
        const score = (wCount > 0 ? 2 : 0) + (hasDiet ? 1 : 0) + (hasCardio ? 1 : 0);
        level = Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
      }

      if (level > 0) countActive++;

      currentCol.push({
        date,
        level,
        label: parts.length ? `${formatShortDate(date)}: ${parts.join(' · ')}` : `${formatShortDate(date)}: Rest / No log`
      });

      if (currentCol.length === 7 || i === totalDays - 1) {
        cols.push(currentCol);
        currentCol = [];
      }
    }

    // Calculate current streak (up to today or yesterday)
    let streak = 0;
    let checkDate = today;
    const isDayActive = (iso: string) => {
      const w = (workoutMap.get(iso) || 0) > 0;
      const d = dailyMap.get(iso);
      const diet = (d?.meals?.length || 0) > 0;
      const steps = (d?.steps || 0) >= 5000 || (d?.treadmillKm || 0) > 0;
      if (mode === 'workout') return w || steps;
      if (mode === 'diet') return diet;
      return w || diet || steps;
    };
    if (!isDayActive(checkDate)) {
      checkDate = addDaysISO(today, -1);
    }
    while (isDayActive(checkDate)) {
      streak++;
      checkDate = addDaysISO(checkDate, -1);
    }

    return { weeks: cols, activeCount: countActive, currentStreak: streak };
  }, [workouts, dailyLogs, mode]);

  const levelClass = (lvl: 0 | 1 | 2 | 3 | 4) => {
    switch (lvl) {
      case 0: return 'bg-zinc-800/80 dark:bg-zinc-800/80';
      case 1: return 'bg-emerald-950 border border-emerald-800/60';
      case 2: return 'bg-emerald-800/80';
      case 3: return 'bg-emerald-600';
      case 4: return 'bg-emerald-400';
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Consistency</h3>
          <p className="text-xs text-zinc-400">
            {activeCount} active days · <span className="text-emerald-400 font-medium">{currentStreak}d streak</span>
          </p>
        </div>
        <div className="flex rounded-lg bg-zinc-950 p-0.5 border border-zinc-800 text-[11px]">
          {(['combined', 'workout', 'diet'] as HeatmapMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-2 py-1 rounded-md capitalize transition ${
                mode === m ? 'bg-zinc-800 text-zinc-100 font-medium' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1 min-w-full justify-between">
          {weeks.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-1">
              {col.map((cell) => (
                <button
                  key={cell.date}
                  type="button"
                  title={cell.label}
                  onClick={() => setSelectedDay({ date: cell.date, label: cell.label })}
                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-[3px] transition-transform hover:scale-110 ${levelClass(cell.level)} ${
                    selectedDay?.date === cell.date ? 'ring-1 ring-white' : ''
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-400">
        <span className="truncate">{selectedDay ? selectedDay.label : 'Tap any square to inspect'}</span>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <span>Less</span>
          <span className="w-2.5 h-2.5 rounded-[2px] bg-zinc-800/80" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-950 border border-emerald-800/60" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-800/80" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-400" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
