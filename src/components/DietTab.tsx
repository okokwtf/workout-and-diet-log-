import React, { useState } from 'react';
import { DailyLog, MealEntry, MealSlot, SavedFood, UserSettings } from '../types';
import { uid } from '../utils/format';
import { BookmarkPlus, Plus, Trash2 } from 'lucide-react';

interface Props {
  dailyLog: DailyLog;
  onUpdateDaily: (updated: DailyLog) => void;
  savedFoods: SavedFood[];
  onSaveFood: (food: SavedFood) => void;
  onDeleteSavedFood: (id: string) => void;
  settings: UserSettings;
}

const SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snacks' }
];

export const DietTab: React.FC<Props> = ({
  dailyLog,
  onUpdateDaily,
  savedFoods,
  onSaveFood,
  onDeleteSavedFood,
  settings
}) => {
  const [slot, setSlot] = useState<MealSlot>('lunch');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [saveAsPreset, setSaveAsPreset] = useState(false);

  const totalCal = dailyLog.meals.reduce((s, m) => s + m.calories, 0);
  const totalPro = dailyLog.meals.reduce((s, m) => s + m.protein, 0);
  const totalCarbs = dailyLog.meals.reduce((s, m) => s + (m.carbs || 0), 0);
  const totalFat = dailyLog.meals.reduce((s, m) => s + (m.fat || 0), 0);

  const addMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const cal = parseInt(calories, 10) || 0;
    const pro = parseInt(protein, 10) || 0;
    const c = carbs ? parseInt(carbs, 10) : undefined;
    const f = fat ? parseInt(fat, 10) : undefined;
    const mealName = name.trim() || 'Quick Meal';
    if (cal <= 0 && pro <= 0) return;

    const entry: MealEntry = {
      id: uid('meal'),
      slot,
      name: mealName,
      calories: cal,
      protein: pro,
      carbs: c,
      fat: f,
      createdAt: Date.now()
    };

    onUpdateDaily({
      ...dailyLog,
      meals: [...dailyLog.meals, entry]
    });

    if (saveAsPreset) {
      onSaveFood({
        id: uid('food'),
        name: mealName,
        calories: cal,
        protein: pro,
        carbs: c,
        fat: f
      });
    }

    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setSaveAsPreset(false);
  };

  const quickAddSaved = (sf: SavedFood) => {
    const entry: MealEntry = {
      id: uid('meal'),
      slot,
      name: sf.name,
      calories: sf.calories,
      protein: sf.protein,
      carbs: sf.carbs,
      fat: sf.fat,
      createdAt: Date.now()
    };
    onUpdateDaily({
      ...dailyLog,
      meals: [...dailyLog.meals, entry]
    });
  };

  const deleteMeal = (id: string) => {
    onUpdateDaily({
      ...dailyLog,
      meals: dailyLog.meals.filter((m) => m.id !== id)
    });
  };

  return (
    <div className="space-y-4">
      {/* Macro Summary */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-[11px] text-zinc-400">Calories</p>
            <p className="text-base font-semibold text-zinc-100">{totalCal}</p>
            <p className="text-[10px] text-zinc-500">/ {settings.calorieTarget}</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">Protein</p>
            <p className="text-base font-semibold text-emerald-400">{totalPro}g</p>
            <p className="text-[10px] text-zinc-500">/ {settings.proteinTarget}g</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">Carbs</p>
            <p className="text-base font-semibold text-sky-400">{totalCarbs}g</p>
            <p className="text-[10px] text-zinc-500">optional</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">Fat</p>
            <p className="text-base font-semibold text-amber-400">{totalFat}g</p>
            <p className="text-[10px] text-zinc-500">optional</p>
          </div>
        </div>
      </div>

      {/* Add Food Form */}
      <form onSubmit={addMeal} className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex gap-1.5 overflow-x-auto">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlot(s.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition shrink-0 ${
                slot === s.id ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Food / Meal name (e.g. Chicken & Rice)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
        />

        <div className="grid grid-cols-4 gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder="kcal *"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Protein g"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Carbs g"
            value={carbs}
            onChange={(e) => setCarbs(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Fat g"
            value={fat}
            onChange={(e) => setFat(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveAsPreset}
              onChange={(e) => setSaveAsPreset(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            <BookmarkPlus className="w-3.5 h-3.5" /> Save to 1-tap foods
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Meal
          </button>
        </div>
      </form>

      {/* 1-Tap Saved Foods */}
      {savedFoods.length > 0 && (
        <div>
          <p className="text-xs font-medium text-zinc-400 mb-2">1-Tap Quick Add (adds to {slot})</p>
          <div className="flex flex-wrap gap-2">
            {savedFoods.map((sf) => (
              <div
                key={sf.id}
                className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden"
              >
                <button
                  onClick={() => quickAddSaved(sf)}
                  className="px-2.5 py-1.5 text-left hover:bg-zinc-800/70 transition"
                >
                  <p className="text-xs font-medium text-zinc-200">{sf.name}</p>
                  <p className="text-[10px] text-zinc-400">
                    {sf.calories} kcal · {sf.protein}g P
                  </p>
                </button>
                <button
                  onClick={() => onDeleteSavedFood(sf.id)}
                  className="px-2 py-2 text-zinc-600 hover:text-rose-400 border-l border-zinc-800"
                  aria-label="Remove saved food"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logged Meals Today */}
      <div className="space-y-3">
        {SLOTS.map((s) => {
          const items = dailyLog.meals.filter((m) => m.slot === s.id);
          if (items.length === 0) return null;
          return (
            <div key={s.id} className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{s.label}</h3>
                <span className="text-[11px] text-zinc-400">
                  {items.reduce((a, b) => a + b.calories, 0)} kcal · {items.reduce((a, b) => a + b.protein, 0)}g P
                </span>
              </div>
              <div className="space-y-1.5">
                {items.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-1 border-t border-zinc-800/50 first:border-0">
                    <div className="min-w-0">
                      <p className="text-sm text-zinc-100 truncate">{m.name}</p>
                      <p className="text-[11px] text-zinc-400">
                        {m.calories} kcal · {m.protein}g P
                        {m.carbs ? ` · ${m.carbs}g C` : ''}
                        {m.fat ? ` · ${m.fat}g F` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteMeal(m.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 shrink-0"
                      aria-label="Delete meal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
