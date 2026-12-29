import React, { useEffect, useMemo, useState } from 'react';
import {
  ExerciseCategory,
  ExerciseDef,
  SetLog,
  SplitDay,
  TrackingType,
  UserSettings,
  WorkoutExerciseLog,
  WorkoutSession
} from '../types';
import { formatPace, formatShortDate, fromKg, toKg, todayISO, uid } from '../utils/format';
import {
  Check,
  Clock,
  Dumbbell,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
  Play,
  RotateCcw
} from 'lucide-react';

interface Props {
  exercises: ExerciseDef[];
  splits: SplitDay[];
  workouts: WorkoutSession[];
  settings: UserSettings;
  onSaveWorkout: (session: WorkoutSession) => void;
  onDeleteWorkout: (id: string) => void;
  onSaveSplit: (split: SplitDay) => void;
  onDeleteSplit: (id: string) => void;
  onAddExercise: (ex: ExerciseDef) => void;
}

const CAT_BADGE: Record<ExerciseCategory, string> = {
  gym: 'bg-emerald-500/15 text-emerald-400',
  calisthenics: 'bg-amber-500/15 text-amber-400',
  running: 'bg-sky-500/15 text-sky-400',
  hyrox: 'bg-rose-500/15 text-rose-400'
};

export const WorkoutTab: React.FC<Props> = ({
  exercises,
  splits,
  workouts,
  settings,
  onSaveWorkout,
  onDeleteWorkout,
  onSaveSplit,
  onDeleteSplit,
  onAddExercise
}) => {
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCat, setPickerCat] = useState<ExerciseCategory | 'all'>('all');

  // Custom exercise quick creator inside picker
  const [newExName, setNewExName] = useState('');
  const [newExCat, setNewExCat] = useState<ExerciseCategory>('gym');
  const [newExType, setNewExType] = useState<TrackingType>('weight_reps');

  // Split editor modal
  const [editingSplit, setEditingSplit] = useState<SplitDay | null>(null);
  const [splitPickerTarget, setSplitPickerTarget] = useState(false);

  // Rest timer
  const [restSeconds, setRestSeconds] = useState<number>(0);
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    if (!restRunning || restSeconds <= 0) {
      if (restSeconds === 0 && restRunning) {
        setRestRunning(false);
        if ('vibrate' in navigator) navigator.vibrate?.([150, 80, 150]);
      }
      return;
    }
    const t = setInterval(() => setRestSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [restRunning, restSeconds]);

  const exerciseMap = useMemo(() => {
    const m = new Map<string, ExerciseDef>();
    for (const e of exercises) m.set(e.id, e);
    return m;
  }, [exercises]);

  /** Find most recent completed workout for a given exerciseId */
  const getLastSetsForExercise = (exerciseId: string): SetLog[] | undefined => {
    for (const w of workouts) {
      if (!w.finishedAt) continue;
      const found = w.exercises.find((ex) => ex.exerciseId === exerciseId);
      if (found && found.sets.length > 0) return found.sets;
    }
    return undefined;
  };

  /** Start workout from a Split: carries over exact exercises & set count from last time (blank inputs + last hints) */
  const startFromSplit = (split: SplitDay) => {
    const lastSplitSession = workouts.find((w) => w.finishedAt && w.splitId === split.id);

    const exLogs: WorkoutExerciseLog[] = lastSplitSession
      ? lastSplitSession.exercises.map((prevEx) => {
          const count = Math.max(1, prevEx.sets.length);
          return {
            id: uid('wex'),
            exerciseId: prevEx.exerciseId,
            lastSets: prevEx.sets,
            sets: Array.from({ length: count }, () => ({ id: uid('set'), completed: false }))
          };
        })
      : split.exercises.map((tmpl) => {
          const lastSets = getLastSetsForExercise(tmpl.exerciseId);
          const count = lastSets ? lastSets.length : Math.max(1, tmpl.defaultSets);
          return {
            id: uid('wex'),
            exerciseId: tmpl.exerciseId,
            lastSets,
            sets: Array.from({ length: count }, () => ({ id: uid('set'), completed: false }))
          };
        });

    setActiveSession({
      id: uid('wk'),
      date: todayISO(),
      splitId: split.id,
      splitName: split.name,
      startedAt: Date.now(),
      exercises: exLogs
    });
  };

  const startEmptyWorkout = () => {
    setActiveSession({
      id: uid('wk'),
      date: todayISO(),
      splitName: 'Freestyle Session',
      startedAt: Date.now(),
      exercises: []
    });
  };

  const addExerciseToActive = (exId: string) => {
    if (!activeSession) return;
    const lastSets = getLastSetsForExercise(exId);
    const count = lastSets ? lastSets.length : 3;
    const newEx: WorkoutExerciseLog = {
      id: uid('wex'),
      exerciseId: exId,
      lastSets,
      sets: Array.from({ length: count }, () => ({ id: uid('set'), completed: false }))
    };
    setActiveSession({
      ...activeSession,
      exercises: [...activeSession.exercises, newEx]
    });
    setShowPicker(false);
  };

  const removeExerciseFromActive = (wexId: string) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exercises: activeSession.exercises.filter((e) => e.id !== wexId)
    });
  };

  const addSet = (wexId: string) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exercises: activeSession.exercises.map((e) =>
        e.id === wexId ? { ...e, sets: [...e.sets, { id: uid('set'), completed: false }] } : e
      )
    });
  };

  const removeSet = (wexId: string, setId: string) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exercises: activeSession.exercises.map((e) =>
        e.id === wexId ? { ...e, sets: e.sets.filter((s) => s.id !== setId) } : e
      )
    });
  };

  const updateSet = (wexId: string, setId: string, patch: Partial<SetLog>) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exercises: activeSession.exercises.map((e) =>
        e.id === wexId
          ? { ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }
          : e
      )
    });
  };

  const finishWorkout = () => {
    if (!activeSession) return;
    const finished: WorkoutSession = {
      ...activeSession,
      finishedAt: Date.now()
    };
    onSaveWorkout(finished);
    setActiveSession(null);
    setRestRunning(false);
    setRestSeconds(0);
  };

  const formatLastHint = (def: ExerciseDef | undefined, last?: SetLog): string => {
    if (!last || !def) return '—';
    if (def.trackingType === 'weight_reps') {
      if (last.weight === undefined && last.reps === undefined) return '—';
      const w = last.weight !== undefined ? `${fromKg(last.weight, settings.unitWeight)}` : '0';
      return `${w}${settings.unitWeight} × ${last.reps ?? 0}`;
    }
    if (def.trackingType === 'bw_reps') {
      const add = last.addedWeight ? ` +${fromKg(last.addedWeight, settings.unitWeight)}${settings.unitWeight}` : '';
      return `${last.reps ?? 0} reps${add}`;
    }
    if (def.trackingType === 'distance_time') {
      return `${last.distance ?? 0}${settings.unitDist} · ${last.durationMin ?? 0}m`;
    }
    // hyrox_station
    const parts: string[] = [];
    if (last.distance) parts.push(`${last.distance}m`);
    if (last.reps) parts.push(`${last.reps}r`);
    if (last.weight) parts.push(`${fromKg(last.weight, settings.unitWeight)}${settings.unitWeight}`);
    if (last.durationMin) parts.push(`${last.durationMin}m`);
    return parts.join(' · ') || '—';
  };

  const handleCreateCustomExercise = () => {
    const trimmed = newExName.trim();
    if (!trimmed) return;
    const created: ExerciseDef = {
      id: uid('ex'),
      name: trimmed,
      category: newExCat,
      group: 'Custom',
      trackingType: newExType,
      isCustom: true
    };
    onAddExercise(created);
    setNewExName('');
    if (activeSession && !splitPickerTarget) {
      addExerciseToActive(created.id);
    } else if (editingSplit && splitPickerTarget) {
      setEditingSplit({
        ...editingSplit,
        exercises: [...editingSplit.exercises, { exerciseId: created.id, defaultSets: 3 }]
      });
      setShowPicker(false);
      setSplitPickerTarget(false);
    }
  };

  const filteredExercises = useMemo(() => {
    const q = pickerSearch.toLowerCase().trim();
    return exercises.filter((e) => {
      if (pickerCat !== 'all' && e.category !== pickerCat) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.group.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exercises, pickerSearch, pickerCat]);

  // ---------------- ACTIVE WORKOUT VIEW ----------------
  if (activeSession) {
    return (
      <div className="space-y-4 pb-20">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 sticky top-0 z-20 bg-zinc-950/90 backdrop-blur py-2 border-b border-zinc-800/70">
          <div className="min-w-0">
            <input
              type="text"
              value={activeSession.splitName}
              onChange={(e) => setActiveSession({ ...activeSession, splitName: e.target.value })}
              className="bg-transparent text-base font-semibold text-zinc-100 focus:outline-none w-full truncate"
            />
            <p className="text-[11px] text-zinc-400">
              {activeSession.exercises.length} exercises · Blank inputs carry last session&apos;s structure
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveSession(null)}
              className="px-3 py-1.5 rounded-xl text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={finishWorkout}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Finish
            </button>
          </div>
        </div>

        {/* Compact Rest Timer Bar */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-mono text-sm font-semibold">
              {Math.floor(restSeconds / 60)}:{String(restSeconds % 60).padStart(2, '0')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            {[60, 90, 120].map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  setRestSeconds(sec);
                  setRestRunning(true);
                }}
                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              >
                {sec}s
              </button>
            ))}
            {restSeconds > 0 && (
              <button
                onClick={() => {
                  setRestRunning(false);
                  setRestSeconds(0);
                }}
                className="p-1 rounded-lg bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Exercise Cards */}
        <div className="space-y-3">
          {activeSession.exercises.map((wex) => {
            const def = exerciseMap.get(wex.exerciseId);
            const tType: TrackingType = def?.trackingType || 'weight_reps';
            return (
              <div key={wex.id} className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-semibold text-zinc-100 truncate">
                      {def?.name || 'Exercise'}
                    </span>
                    {def && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md capitalize ${CAT_BADGE[def.category]}`}>
                        {def.category}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => removeExerciseFromActive(wex.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400"
                    aria-label="Remove exercise"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Sets */}
                <div className="space-y-2">
                  {wex.sets.map((set, idx) => {
                    const last = wex.lastSets?.[idx];
                    const lastText = formatLastHint(def, last);

                    return (
                      <div key={set.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-zinc-500 px-1">
                          <span>Set {idx + 1}</span>
                          <span>Last: {lastText}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {tType === 'weight_reps' && (
                            <>
                              <input
                                type="number"
                                step="0.5"
                                inputMode="decimal"
                                placeholder={last?.weight !== undefined ? String(fromKg(last.weight, settings.unitWeight)) : settings.unitWeight}
                                value={set.weight !== undefined ? fromKg(set.weight, settings.unitWeight) : ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { weight: Number.isNaN(v) ? undefined : toKg(v, settings.unitWeight) });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <span className="text-xs text-zinc-500">×</span>
                              <input
                                type="number"
                                inputMode="numeric"
                                placeholder={last?.reps !== undefined ? String(last.reps) : 'reps'}
                                value={set.reps ?? ''}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  updateSet(wex.id, set.id, { reps: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                            </>
                          )}

                          {tType === 'bw_reps' && (
                            <>
                              <input
                                type="number"
                                inputMode="numeric"
                                placeholder={last?.reps !== undefined ? String(last.reps) : 'reps'}
                                value={set.reps ?? ''}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  updateSet(wex.id, set.id, { reps: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <input
                                type="number"
                                step="0.5"
                                inputMode="decimal"
                                placeholder={`+${settings.unitWeight} (opt)`}
                                value={set.addedWeight !== undefined ? fromKg(set.addedWeight, settings.unitWeight) : ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { addedWeight: Number.isNaN(v) ? undefined : toKg(v, settings.unitWeight) });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                            </>
                          )}

                          {tType === 'distance_time' && (
                            <>
                              <input
                                type="number"
                                step="0.1"
                                inputMode="decimal"
                                placeholder={`${settings.unitDist}`}
                                value={set.distance ?? ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { distance: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <input
                                type="number"
                                step="0.1"
                                inputMode="decimal"
                                placeholder="min"
                                value={set.durationMin ?? ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { durationMin: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <span className="text-[11px] text-sky-400 font-mono shrink-0 w-16 text-right">
                                {formatPace(set.distance, set.durationMin)}
                              </span>
                            </>
                          )}

                          {tType === 'hyrox_station' && (
                            <>
                              <input
                                type="number"
                                inputMode="numeric"
                                placeholder="m / reps"
                                value={set.distance ?? set.reps ?? ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { distance: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <input
                                type="number"
                                step="0.5"
                                inputMode="decimal"
                                placeholder={settings.unitWeight}
                                value={set.weight !== undefined ? fromKg(set.weight, settings.unitWeight) : ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { weight: Number.isNaN(v) ? undefined : toKg(v, settings.unitWeight) });
                                }}
                                className="w-20 rounded-xl bg-zinc-950 border border-zinc-800 px-2 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                              <input
                                type="number"
                                step="0.1"
                                inputMode="decimal"
                                placeholder="min"
                                value={set.durationMin ?? ''}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSet(wex.id, set.id, { durationMin: Number.isNaN(v) ? undefined : v });
                                }}
                                className="w-20 rounded-xl bg-zinc-950 border border-zinc-800 px-2 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
                              />
                            </>
                          )}

                          <button
                            onClick={() => updateSet(wex.id, set.id, { completed: !set.completed })}
                            className={`p-2 rounded-xl border transition shrink-0 ${
                              set.completed
                                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-200'
                            }`}
                            aria-label="Toggle set done"
                          >
                            <Check className="w-4 h-4" />
                          </button>

                          {wex.sets.length > 1 && (
                            <button
                              onClick={() => removeSet(wex.id, set.id)}
                              className="p-1.5 text-zinc-600 hover:text-rose-400 shrink-0"
                              aria-label="Delete set"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => addSet(wex.id)}
                  className="mt-3 w-full py-1.5 rounded-xl border border-dashed border-zinc-700/80 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Set
                </button>
              </div>
            );
          })}
        </div>

        <button
          onClick={() => {
            setSplitPickerTarget(false);
            setShowPicker(true);
          }}
          className="w-full py-3 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 text-sm font-medium text-emerald-400 flex items-center justify-center gap-2 transition"
        >
          <Plus className="w-4 h-4" /> Add Exercise (Gym / Run / Hyrox / Calisthenics)
        </button>

        {/* Exercise Picker Modal */}
        {renderExercisePickerModal()}
      </div>
    );
  }

  function renderExercisePickerModal() {
    if (!showPicker) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
        <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-950 p-4 max-h-[85vh] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-zinc-100">Add Exercise</h3>
            <button
              onClick={() => {
                setShowPicker(false);
                setSplitPickerTarget(false);
              }}
              className="p-1.5 rounded-full bg-zinc-900 text-zinc-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative mb-2.5">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search bench, pull-up, sled, run..."
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">
            {(['all', 'gym', 'calisthenics', 'running', 'hyrox'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setPickerCat(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs capitalize shrink-0 ${
                  pickerCat === cat ? 'bg-emerald-500 text-zinc-950 font-semibold' : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                onClick={() => {
                  if (splitPickerTarget && editingSplit) {
                    setEditingSplit({
                      ...editingSplit,
                      exercises: [...editingSplit.exercises, { exerciseId: ex.id, defaultSets: 3 }]
                    });
                    setShowPicker(false);
                    setSplitPickerTarget(false);
                  } else {
                    addExerciseToActive(ex.id);
                  }
                }}
                className="w-full text-left rounded-xl border border-zinc-800/70 bg-zinc-900/50 hover:border-emerald-500/50 px-3 py-2.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">{ex.name}</p>
                  <p className="text-[11px] text-zinc-400">{ex.group}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-md capitalize ${CAT_BADGE[ex.category]}`}>
                  {ex.category}
                </span>
              </button>
            ))}
          </div>

          {/* Quick Custom Exercise */}
          <div className="mt-3 pt-3 border-t border-zinc-800 space-y-2">
            <p className="text-[11px] font-medium text-zinc-400">Or create custom exercise</p>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Exercise name"
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100"
              />
              <select
                value={newExCat}
                onChange={(e) => {
                  const c = e.target.value as ExerciseCategory;
                  setNewExCat(c);
                  if (c === 'gym') setNewExType('weight_reps');
                  else if (c === 'calisthenics') setNewExType('bw_reps');
                  else if (c === 'running') setNewExType('distance_time');
                  else setNewExType('hyrox_station');
                }}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-200"
              >
                <option value="gym">Gym</option>
                <option value="calisthenics">Calisthenics</option>
                <option value="running">Running</option>
                <option value="hyrox">Hyrox</option>
              </select>
              <button
                onClick={handleCreateCustomExercise}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SPLIT SELECTION & HISTORY VIEW ----------------
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">Choose Today&apos;s Split</h2>
          <p className="text-xs text-zinc-400">Auto-loads last time&apos;s sets for progressive overload</p>
        </div>
        <button
          onClick={() =>
            setEditingSplit({
              id: uid('split'),
              name: 'New Split',
              tag: 'Hybrid',
              exercises: [],
              updatedAt: Date.now()
            })
          }
          className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-medium text-emerald-400 hover:border-emerald-500/40 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> New Split
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {splits.map((split) => {
          const lastDone = workouts.find((w) => w.finishedAt && w.splitId === split.id);
          return (
            <div
              key={split.id}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-100 truncate">{split.name}</h3>
                    {split.tag && (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 shrink-0">
                        {split.tag}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setEditingSplit(split)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100"
                    aria-label="Edit split"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                  {(lastDone ? lastDone.exercises : split.exercises)
                    .map((e) => exerciseMap.get(e.exerciseId)?.name || 'Exercise')
                    .join(' · ') || 'No exercises yet'}
                </p>
                {lastDone && (
                  <p className="text-[11px] text-emerald-400/90 mt-1.5">
                    Last logged: {formatShortDate(lastDone.date)} ({lastDone.exercises.length} exercises)
                  </p>
                )}
              </div>

              <button
                onClick={() => startFromSplit(split)}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Start {split.name}
              </button>
            </div>
          );
        })}
      </div>

      <button
        onClick={startEmptyWorkout}
        className="w-full py-2.5 rounded-2xl border border-dashed border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition flex items-center justify-center gap-1.5"
      >
        <Dumbbell className="w-3.5 h-3.5" /> Start Empty Freestyle Workout
      </button>

      {/* Recent Sessions */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-200 mb-2.5">Recent Sessions</h3>
        {workouts.filter((w) => w.finishedAt).length === 0 ? (
          <p className="text-xs text-zinc-500 rounded-2xl border border-zinc-800/60 bg-zinc-900/30 p-4 text-center">
            No workouts logged yet. Pick a split above to start!
          </p>
        ) : (
          <div className="space-y-2">
            {workouts
              .filter((w) => w.finishedAt)
              .slice(0, 8)
              .map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{w.splitName}</p>
                    <p className="text-[11px] text-zinc-400">
                      {formatShortDate(w.date)} · {w.exercises.length} exercises ·{' '}
                      {w.exercises.reduce((s, e) => s + e.sets.filter((st) => st.completed).length, 0)} sets done
                    </p>
                  </div>
                  <button
                    onClick={() => onDeleteWorkout(w.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400"
                    aria-label="Delete workout"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Split Editor Modal */}
      {editingSplit && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-950 p-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-zinc-100">Edit Split</h3>
              <button onClick={() => setEditingSplit(null)} className="p-1.5 rounded-full bg-zinc-900 text-zinc-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              <input
                type="text"
                placeholder="Split Name"
                value={editingSplit.name}
                onChange={(e) => setEditingSplit({ ...editingSplit, name: e.target.value })}
                className="col-span-2 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
              />
              <input
                type="text"
                placeholder="Tag (Hybrid)"
                value={editingSplit.tag || ''}
                onChange={(e) => setEditingSplit({ ...editingSplit, tag: e.target.value })}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 mb-3">
              {editingSplit.exercises.map((item, idx) => (
                <div
                  key={`${item.exerciseId}-${idx}`}
                  className="flex items-center justify-between rounded-xl bg-zinc-900/70 border border-zinc-800 px-3 py-2"
                >
                  <span className="text-xs font-medium text-zinc-200 truncate">
                    {exerciseMap.get(item.exerciseId)?.name || 'Exercise'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={item.defaultSets}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                        setEditingSplit({
                          ...editingSplit,
                          exercises: editingSplit.exercises.map((x, i) => (i === idx ? { ...x, defaultSets: val } : x))
                        });
                      }}
                      className="w-12 rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1 text-xs text-center text-zinc-100"
                    />
                    <span className="text-[11px] text-zinc-500">sets</span>
                    <button
                      onClick={() =>
                        setEditingSplit({
                          ...editingSplit,
                          exercises: editingSplit.exercises.filter((_, i) => i !== idx)
                        })
                      }
                      className="p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() => {
                  setSplitPickerTarget(true);
                  setShowPicker(true);
                }}
                className="w-full py-2 rounded-xl border border-dashed border-zinc-700 text-xs text-emerald-400 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Exercise to Split
              </button>
            </div>

            <div className="flex gap-2">
              {splits.some((s) => s.id === editingSplit.id) && (
                <button
                  onClick={() => {
                    onDeleteSplit(editingSplit.id);
                    setEditingSplit(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/10 text-rose-400 text-xs font-semibold"
                >
                  Delete
                </button>
              )}
              <button
                onClick={() => {
                  onSaveSplit({ ...editingSplit, updatedAt: Date.now() });
                  setEditingSplit(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
              >
                Save Split
              </button>
            </div>
          </div>
        </div>
      )}

      {renderExercisePickerModal()}
    </div>
  );
};
