import React, { useMemo, useState } from 'react';
import { DailyLog, ExerciseDef, UserSettings, WorkoutSession } from '../types';
import { addDaysISO, calc1RM, formatShortDate, fromKg, todayISO } from '../utils/format';
import { ChartPoint, SimpleLineChart } from './SimpleLineChart';
import { Footprints, Scale, TrendingDown, TrendingUp, Dumbbell } from 'lucide-react';

interface Props {
  workouts: WorkoutSession[];
  dailyLogs: DailyLog[];
  exercises: ExerciseDef[];
  settings: UserSettings;
}

type RangeKey = '1W' | '1M' | '3M' | '1Y' | 'ALL';
type WeightGrouping = 'weekly' | 'monthly' | 'yearly';

export const ProgressTab: React.FC<Props> = ({ workouts, dailyLogs, exercises, settings }) => {
  const [range, setRange] = useState<RangeKey>('1M');
  const [weightGrouping, setWeightGrouping] = useState<WeightGrouping>('weekly');
  const [selectedExId, setSelectedExId] = useState<string>(() => exercises[0]?.id || '');

  const cutoffISO = useMemo(() => {
    const today = todayISO();
    switch (range) {
      case '1W': return addDaysISO(today, -7);
      case '1M': return addDaysISO(today, -30);
      case '3M': return addDaysISO(today, -90);
      case '1Y': return addDaysISO(today, -365);
      case 'ALL': return '1970-01-01';
    }
  }, [range]);

  const filteredLogs = useMemo(
    () => dailyLogs.filter((d) => d.date >= cutoffISO).sort((a, b) => a.date.localeCompare(b.date)),
    [dailyLogs, cutoffISO]
  );

  const filteredWorkouts = useMemo(
    () => workouts.filter((w) => w.finishedAt && w.date >= cutoffISO).sort((a, b) => a.date.localeCompare(b.date)),
    [workouts, cutoffISO]
  );

  // Body weight points & detailed analysis
  const weightEntries = useMemo(
    () =>
      filteredLogs
        .filter((d) => d.weightKg !== undefined)
        .map((d) => ({ date: d.date, val: fromKg(d.weightKg!, settings.unitWeight) })),
    [filteredLogs, settings.unitWeight]
  );

  const weightStats = useMemo(() => {
    if (weightEntries.length === 0) return null;
    const start = weightEntries[0].val;
    const current = weightEntries[weightEntries.length - 1].val;
    const diff = Math.round((current - start) * 10) / 10;
    const avg = Math.round((weightEntries.reduce((s, x) => s + x.val, 0) / weightEntries.length) * 10) / 10;
    const min = Math.min(...weightEntries.map((x) => x.val));
    const max = Math.max(...weightEntries.map((x) => x.val));
    return { start, current, diff, avg, min, max };
  }, [weightEntries]);

  // Weekly / Monthly / Yearly breakdown table
  const groupedWeightRows = useMemo(() => {
    const allWeights = dailyLogs
      .filter((d) => d.weightKg !== undefined)
      .sort((a, b) => a.date.localeCompare(b.date));

    const buckets = new Map<string, number[]>();
    for (const d of allWeights) {
      const val = fromKg(d.weightKg!, settings.unitWeight);
      let key = d.date.slice(0, 7); // YYYY-MM
      if (weightGrouping === 'yearly') {
        key = d.date.slice(0, 4);
      } else if (weightGrouping === 'weekly') {
        const dt = new Date(d.date + 'T00:00:00');
        const jan1 = new Date(dt.getFullYear(), 0, 1);
        const week = Math.ceil(((dt.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
        key = `${dt.getFullYear()}-W${String(week).padStart(2, '0')}`;
      }
      const arr = buckets.get(key) || [];
      arr.push(val);
      buckets.set(key, arr);
    }

    const keys = Array.from(buckets.keys());
    return keys
      .map((k, idx) => {
        const arr = buckets.get(k)!;
        const avg = Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;
        const prevArr = idx > 0 ? buckets.get(keys[idx - 1])! : null;
        const prevAvg = prevArr ? Math.round((prevArr.reduce((a, b) => a + b, 0) / prevArr.length) * 10) / 10 : null;
        const delta = prevAvg !== null ? Math.round((avg - prevAvg) * 10) / 10 : 0;
        return { period: k, avg, delta, entries: arr.length };
      })
      .reverse()
      .slice(0, 8);
  }, [dailyLogs, weightGrouping, settings.unitWeight]);

  // Exercise progression
  const loggedExercises = useMemo(() => {
    const ids = new Set<string>();
    for (const w of workouts) {
      if (!w.finishedAt) continue;
      for (const e of w.exercises) ids.add(e.exerciseId);
    }
    const list = exercises.filter((e) => ids.has(e.id));
    return list.length > 0 ? list : exercises.slice(0, 10);
  }, [workouts, exercises]);

  const activeEx = exercises.find((e) => e.id === selectedExId) || loggedExercises[0];

  const exChartPoints: ChartPoint[] = useMemo(() => {
    if (!activeEx) return [];
    const pts: ChartPoint[] = [];
    for (const w of filteredWorkouts) {
      const found = w.exercises.find((e) => e.exerciseId === activeEx.id);
      if (!found || found.sets.length === 0) continue;
      let metric = 0;
      if (activeEx.trackingType === 'weight_reps') {
        for (const s of found.sets) {
          const wt = fromKg(s.weight || 0, settings.unitWeight);
          const est = calc1RM(wt, s.reps || 0);
          if (est > metric) metric = est;
        }
      } else if (activeEx.trackingType === 'bw_reps') {
        metric = Math.max(...found.sets.map((s) => s.reps || 0));
      } else if (activeEx.trackingType === 'distance_time') {
        metric = found.sets.reduce((sum, s) => sum + (s.distance || 0), 0);
      } else {
        metric = found.sets.reduce((sum, s) => sum + (s.distance || s.reps || 0), 0);
      }
      if (metric > 0) {
        pts.push({ label: formatShortDate(w.date), value: metric });
      }
    }
    return pts;
  }, [activeEx, filteredWorkouts, settings.unitWeight]);

  // Steps & Cardio summary
  const activityStats = useMemo(() => {
    const stepDays = filteredLogs.filter((d) => (d.steps || 0) > 0);
    const avgSteps = stepDays.length
      ? Math.round(stepDays.reduce((s, d) => s + (d.steps || 0), 0) / stepDays.length)
      : 0;
    const totalTreadmillKm = Math.round(filteredLogs.reduce((s, d) => s + (d.treadmillKm || 0), 0) * 10) / 10;
    return { avgSteps, totalTreadmillKm, workoutsCount: filteredWorkouts.length };
  }, [filteredLogs, filteredWorkouts]);

  return (
    <div className="space-y-4">
      {/* Timeframe Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-100">Progress</h2>
        <div className="flex rounded-xl bg-zinc-900 p-0.5 border border-zinc-800 text-xs">
          {(['1W', '1M', '3M', '1Y', 'ALL'] as RangeKey[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 rounded-lg transition ${
                range === r ? 'bg-emerald-500 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Activity Summary */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3">
          <p className="text-[11px] text-zinc-400">Workouts</p>
          <p className="text-lg font-semibold text-zinc-100 mt-0.5">{activityStats.workoutsCount}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3">
          <p className="text-[11px] text-zinc-400 flex items-center gap-1">
            <Footprints className="w-3 h-3 text-violet-400" /> Avg Steps
          </p>
          <p className="text-lg font-semibold text-zinc-100 mt-0.5">{activityStats.avgSteps.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3">
          <p className="text-[11px] text-zinc-400">Treadmill</p>
          <p className="text-lg font-semibold text-zinc-100 mt-0.5">
            {activityStats.totalTreadmillKm} <span className="text-xs font-normal text-zinc-400">{settings.unitDist}</span>
          </p>
        </div>
      </div>

      {/* Body Weight Deep-Dive */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Body Weight Analysis</h3>
          </div>
          {weightStats && (
            <span
              className={`text-xs font-semibold flex items-center gap-1 ${
                weightStats.diff <= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {weightStats.diff <= 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
              {weightStats.diff > 0 ? `+${weightStats.diff}` : weightStats.diff} {settings.unitWeight}
            </span>
          )}
        </div>

        {weightStats && (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/70 border border-zinc-800/70 p-2.5 text-center">
            <div>
              <p className="text-[10px] text-zinc-500">Start</p>
              <p className="text-xs font-semibold text-zinc-200">{weightStats.start} {settings.unitWeight}</p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-500">Current</p>
              <p className="text-xs font-semibold text-zinc-100">{weightStats.current} {settings.unitWeight}</p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-500">Period Avg</p>
              <p className="text-xs font-semibold text-zinc-200">{weightStats.avg} {settings.unitWeight}</p>
            </div>
          </div>
        )}

        <SimpleLineChart
          points={weightEntries.map((w) => ({ label: formatShortDate(w.date), value: w.val }))}
          unit={settings.unitWeight}
          color="#f59e0b"
          emptyText="Log your body weight on the Today tab to see trends"
        />

        {/* Weekly / Monthly / Yearly Breakdown */}
        {groupedWeightRows.length > 0 && (
          <div className="pt-2 border-t border-zinc-800/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-zinc-400">Loss / Gain Breakdown</span>
              <div className="flex rounded-lg bg-zinc-950 p-0.5 border border-zinc-800 text-[11px]">
                {(['weekly', 'monthly', 'yearly'] as WeightGrouping[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setWeightGrouping(g)}
                    className={`px-2 py-0.5 rounded-md capitalize ${
                      weightGrouping === g ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              {groupedWeightRows.map((row) => (
                <div key={row.period} className="flex items-center justify-between text-xs py-1 border-b border-zinc-800/40 last:border-0">
                  <span className="text-zinc-400 font-mono">{row.period}</span>
                  <span className="text-zinc-200 font-medium">
                    Avg {row.avg} {settings.unitWeight}
                  </span>
                  <span className={row.delta <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                    {row.delta > 0 ? `+${row.delta}` : row.delta} {settings.unitWeight}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Exercise Progression */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Exercise Progression</h3>
          </div>
          <select
            value={activeEx?.id || ''}
            onChange={(e) => setSelectedExId(e.target.value)}
            className="max-w-[170px] rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100 truncate"
          >
            {loggedExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <SimpleLineChart
          points={exChartPoints}
          unit={
            activeEx?.trackingType === 'weight_reps'
              ? `${settings.unitWeight} (Est 1RM)`
              : activeEx?.trackingType === 'distance_time'
                ? settings.unitDist
                : activeEx?.trackingType === 'bw_reps'
                  ? 'reps'
                  : ''
          }
          color="#10b981"
          emptyText="Complete workouts with this exercise to see progression"
        />
      </div>
    </div>
  );
};
