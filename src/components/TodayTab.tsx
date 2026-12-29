import React, { useEffect, useState } from 'react';
import { DailyLog, UserSettings, WorkoutSession } from '../types';
import { fromKg, toKg, todayISO } from '../utils/format';
import { ConsistencyHeatmap } from './ConsistencyHeatmap';
import { Dumbbell, Footprints, Scale, Utensils, ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
  dailyLog: DailyLog;
  onUpdateDaily: (updated: DailyLog) => void;
  workouts: WorkoutSession[];
  allDailyLogs: DailyLog[];
  settings: UserSettings;
  onNavigate: (tab: 'today' | 'workout' | 'diet' | 'progress') => void;
}

export const TodayTab: React.FC<Props> = ({
  dailyLog,
  onUpdateDaily,
  workouts,
  allDailyLogs,
  settings,
  onNavigate
}) => {
  const today = todayISO();
  const [weightInput, setWeightInput] = useState(
    dailyLog.weightKg !== undefined ? String(fromKg(dailyLog.weightKg, settings.unitWeight)) : ''
  );
  const [stepsInput, setStepsInput] = useState(dailyLog.steps ? String(dailyLog.steps) : '');
  const [tmKmInput, setTmKmInput] = useState(dailyLog.treadmillKm ? String(dailyLog.treadmillKm) : '');
  const [tmMinInput, setTmMinInput] = useState(dailyLog.treadmillMin ? String(dailyLog.treadmillMin) : '');

  useEffect(() => {
    setWeightInput(dailyLog.weightKg !== undefined ? String(fromKg(dailyLog.weightKg, settings.unitWeight)) : '');
    setStepsInput(dailyLog.steps ? String(dailyLog.steps) : '');
    setTmKmInput(dailyLog.treadmillKm ? String(dailyLog.treadmillKm) : '');
    setTmMinInput(dailyLog.treadmillMin ? String(dailyLog.treadmillMin) : '');
  }, [dailyLog, settings.unitWeight]);

  const todayWorkouts = workouts.filter((w) => w.date === today && w.finishedAt);
  const totalCalories = dailyLog.meals.reduce((s, m) => s + m.calories, 0);
  const totalProtein = dailyLog.meals.reduce((s, m) => s + m.protein, 0);

  const saveWeight = (val: string) => {
    setWeightInput(val);
    const num = parseFloat(val);
    onUpdateDaily({
      ...dailyLog,
      weightKg: !Number.isNaN(num) && num > 0 ? toKg(num, settings.unitWeight) : undefined
    });
  };

  const saveActivity = (stepsStr: string, kmStr: string, minStr: string) => {
    const steps = parseInt(stepsStr, 10);
    const km = parseFloat(kmStr);
    const min = parseFloat(minStr);
    onUpdateDaily({
      ...dailyLog,
      steps: !Number.isNaN(steps) && steps >= 0 ? steps : undefined,
      treadmillKm: !Number.isNaN(km) && km >= 0 ? km : undefined,
      treadmillMin: !Number.isNaN(min) && min >= 0 ? min : undefined
    });
  };

  const calPct = Math.min(100, Math.round((totalCalories / Math.max(1, settings.calorieTarget)) * 100));
  const proPct = Math.min(100, Math.round((totalProtein / Math.max(1, settings.proteinTarget)) * 100));

  return (
    <div className="space-y-4">
      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => onNavigate('workout')}
          className="text-left rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 hover:border-emerald-500/40 transition group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
            {todayWorkouts.length > 0 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-emerald-400 transition" />
            )}
          </div>
          <p className="text-xs text-zinc-400">Today&apos;s Training</p>
          <p className="text-sm font-semibold text-zinc-100 mt-0.5 truncate">
            {todayWorkouts.length > 0 ? todayWorkouts.map((w) => w.splitName).join(', ') : 'Start Workout'}
          </p>
        </button>

        <button
          onClick={() => onNavigate('diet')}
          className="text-left rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 hover:border-emerald-500/40 transition group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-sky-400 transition" />
          </div>
          <p className="text-xs text-zinc-400">Nutrition</p>
          <p className="text-sm font-semibold text-zinc-100 mt-0.5">
            {totalCalories} <span className="text-xs font-normal text-zinc-400">/ {settings.calorieTarget} kcal</span>
          </p>
        </button>
      </div>

      {/* Macro Bars */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-3">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-zinc-400">Calories</span>
            <span className="text-zinc-200 font-medium">{totalCalories} / {settings.calorieTarget} kcal</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full transition-all" style={{ width: `${calPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-zinc-400">Protein</span>
            <span className="text-zinc-200 font-medium">{totalProtein} / {settings.proteinTarget} g</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${proPct}%` }} />
          </div>
        </div>
      </div>

      {/* Body Weight + Steps / Treadmill */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Scale className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Body Weight</h3>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              placeholder="e.g. 74.5"
              value={weightInput}
              onChange={(e) => saveWeight(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
            <span className="text-xs font-medium text-zinc-400 shrink-0">{settings.unitWeight}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Footprints className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Steps &amp; Treadmill</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Steps</label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="8500"
                value={stepsInput}
                onChange={(e) => {
                  setStepsInput(e.target.value);
                  saveActivity(e.target.value, tmKmInput, tmMinInput);
                }}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Treadmill ({settings.unitDist})</label>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder="3.5"
                value={tmKmInput}
                onChange={(e) => {
                  setTmKmInput(e.target.value);
                  saveActivity(stepsInput, e.target.value, tmMinInput);
                }}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Time (min)</label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="25"
                value={tmMinInput}
                onChange={(e) => {
                  setTmMinInput(e.target.value);
                  saveActivity(stepsInput, tmKmInput, e.target.value);
                }}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* GitHub-Style Consistency Heatmap */}
      <ConsistencyHeatmap workouts={workouts} dailyLogs={allDailyLogs} />
    </div>
  );
};
