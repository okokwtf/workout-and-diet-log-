import { ExerciseDef, SplitDay, SavedFood, UserSettings } from '../types';

export const DEFAULT_SETTINGS: UserSettings = {
  unitWeight: 'kg',
  unitDist: 'km',
  theme: 'dark',
  calorieTarget: 2400,
  proteinTarget: 160,
  stepTarget: 10000,
  onboardingSeen: false
};

export const DEFAULT_EXERCISES: ExerciseDef[] = [
  // GYM - Strength
  { id: 'ex-bench', name: 'Barbell Bench Press', category: 'gym', group: 'Chest', trackingType: 'weight_reps' },
  { id: 'ex-inc-db', name: 'Incline Dumbbell Press', category: 'gym', group: 'Chest', trackingType: 'weight_reps' },
  { id: 'ex-fly', name: 'Cable Chest Fly', category: 'gym', group: 'Chest', trackingType: 'weight_reps' },
  { id: 'ex-ohp', name: 'Overhead Press', category: 'gym', group: 'Shoulders', trackingType: 'weight_reps' },
  { id: 'ex-lat-raise', name: 'Lateral Raises', category: 'gym', group: 'Shoulders', trackingType: 'weight_reps' },
  { id: 'ex-tricep-push', name: 'Tricep Rope Pushdown', category: 'gym', group: 'Arms', trackingType: 'weight_reps' },
  { id: 'ex-oh-ext', name: 'Overhead Tricep Extension', category: 'gym', group: 'Arms', trackingType: 'weight_reps' },
  { id: 'ex-bar-row', name: 'Barbell Row', category: 'gym', group: 'Back', trackingType: 'weight_reps' },
  { id: 'ex-lat-pd', name: 'Lat Pulldown', category: 'gym', group: 'Back', trackingType: 'weight_reps' },
  { id: 'ex-cable-row', name: 'Seated Cable Row', category: 'gym', group: 'Back', trackingType: 'weight_reps' },
  { id: 'ex-face-pull', name: 'Face Pulls', category: 'gym', group: 'Shoulders', trackingType: 'weight_reps' },
  { id: 'ex-db-curl', name: 'Dumbbell Bicep Curl', category: 'gym', group: 'Arms', trackingType: 'weight_reps' },
  { id: 'ex-hammer-curl', name: 'Hammer Curls', category: 'gym', group: 'Arms', trackingType: 'weight_reps' },
  { id: 'ex-squat', name: 'Back Squat', category: 'gym', group: 'Legs', trackingType: 'weight_reps' },
  { id: 'ex-rdl', name: 'Romanian Deadlift', category: 'gym', group: 'Legs', trackingType: 'weight_reps' },
  { id: 'ex-leg-press', name: 'Leg Press', category: 'gym', group: 'Legs', trackingType: 'weight_reps' },
  { id: 'ex-leg-curl', name: 'Leg Curl', category: 'gym', group: 'Legs', trackingType: 'weight_reps' },
  { id: 'ex-calf-raise', name: 'Standing Calf Raise', category: 'gym', group: 'Legs', trackingType: 'weight_reps' },
  { id: 'ex-deadlift', name: 'Deadlift', category: 'gym', group: 'Back', trackingType: 'weight_reps' },

  // CALISTHENICS
  { id: 'ex-pullup', name: 'Pull-Ups', category: 'calisthenics', group: 'Back', trackingType: 'bw_reps' },
  { id: 'ex-chinup', name: 'Chin-Ups', category: 'calisthenics', group: 'Back', trackingType: 'bw_reps' },
  { id: 'ex-dip', name: 'Parallel Bar Dips', category: 'calisthenics', group: 'Chest/Tri', trackingType: 'bw_reps' },
  { id: 'ex-pushup', name: 'Push-Ups', category: 'calisthenics', group: 'Chest', trackingType: 'bw_reps' },
  { id: 'ex-muscleup', name: 'Muscle-Ups', category: 'calisthenics', group: 'Full Upper', trackingType: 'bw_reps' },
  { id: 'ex-hspu', name: 'Handstand Push-Ups', category: 'calisthenics', group: 'Shoulders', trackingType: 'bw_reps' },
  { id: 'ex-hang-leg', name: 'Hanging Leg Raises', category: 'calisthenics', group: 'Core', trackingType: 'bw_reps' },
  { id: 'ex-pistol', name: 'Pistol Squats', category: 'calisthenics', group: 'Legs', trackingType: 'bw_reps' },

  // RUNNING / CARDIO
  { id: 'ex-easy-run', name: 'Easy Run', category: 'running', group: 'Aerobic', trackingType: 'distance_time' },
  { id: 'ex-treadmill', name: 'Treadmill Run', category: 'running', group: 'Indoor', trackingType: 'distance_time' },
  { id: 'ex-tempo-run', name: 'Tempo Run', category: 'running', group: 'Threshold', trackingType: 'distance_time' },
  { id: 'ex-intervals', name: 'Track / Treadmill Intervals', category: 'running', group: 'VO2 Max', trackingType: 'distance_time' },
  { id: 'ex-long-run', name: 'Long Run', category: 'running', group: 'Endurance', trackingType: 'distance_time' },
  { id: 'ex-compromised-run', name: 'Compromised Run (Hyrox)', category: 'running', group: 'Hyrox', trackingType: 'distance_time' },

  // HYROX / CONDITIONING
  { id: 'ex-skierg', name: 'SkiErg', category: 'hyrox', group: 'Station 1', trackingType: 'hyrox_station' },
  { id: 'ex-sled-push', name: 'Sled Push', category: 'hyrox', group: 'Station 2', trackingType: 'hyrox_station' },
  { id: 'ex-sled-pull', name: 'Sled Pull', category: 'hyrox', group: 'Station 3', trackingType: 'hyrox_station' },
  { id: 'ex-bbj', name: 'Burpee Broad Jumps', category: 'hyrox', group: 'Station 4', trackingType: 'hyrox_station' },
  { id: 'ex-rowerg', name: 'RowErg', category: 'hyrox', group: 'Station 5', trackingType: 'hyrox_station' },
  { id: 'ex-farmers', name: 'Farmers Carry', category: 'hyrox', group: 'Station 6', trackingType: 'hyrox_station' },
  { id: 'ex-lunges', name: 'Sandbag Lunges', category: 'hyrox', group: 'Station 7', trackingType: 'hyrox_station' },
  { id: 'ex-wallballs', name: 'Wall Balls', category: 'hyrox', group: 'Station 8', trackingType: 'hyrox_station' }
];

export const DEFAULT_SPLITS: SplitDay[] = [
  {
    id: 'split-push-a',
    name: 'Push A',
    tag: 'Gym',
    updatedAt: Date.now(),
    exercises: [
      { exerciseId: 'ex-bench', defaultSets: 4 },
      { exerciseId: 'ex-inc-db', defaultSets: 3 },
      { exerciseId: 'ex-ohp', defaultSets: 3 },
      { exerciseId: 'ex-lat-raise', defaultSets: 3 },
      { exerciseId: 'ex-tricep-push', defaultSets: 3 }
    ]
  },
  {
    id: 'split-pull-a',
    name: 'Pull A',
    tag: 'Gym + Calisthenics',
    updatedAt: Date.now(),
    exercises: [
      { exerciseId: 'ex-pullup', defaultSets: 4 },
      { exerciseId: 'ex-bar-row', defaultSets: 4 },
      { exerciseId: 'ex-cable-row', defaultSets: 3 },
      { exerciseId: 'ex-face-pull', defaultSets: 3 },
      { exerciseId: 'ex-db-curl', defaultSets: 3 }
    ]
  },
  {
    id: 'split-legs-run',
    name: 'Legs + Easy Run',
    tag: 'Hybrid',
    updatedAt: Date.now(),
    exercises: [
      { exerciseId: 'ex-squat', defaultSets: 4 },
      { exerciseId: 'ex-rdl', defaultSets: 3 },
      { exerciseId: 'ex-leg-press', defaultSets: 3 },
      { exerciseId: 'ex-calf-raise', defaultSets: 3 },
      { exerciseId: 'ex-easy-run', defaultSets: 1 }
    ]
  },
  {
    id: 'split-hyrox',
    name: 'Hyrox Engine',
    tag: 'Hyrox',
    updatedAt: Date.now(),
    exercises: [
      { exerciseId: 'ex-compromised-run', defaultSets: 3 },
      { exerciseId: 'ex-skierg', defaultSets: 2 },
      { exerciseId: 'ex-sled-push', defaultSets: 2 },
      { exerciseId: 'ex-rowerg', defaultSets: 2 },
      { exerciseId: 'ex-wallballs', defaultSets: 3 }
    ]
  }
];

export const DEFAULT_SAVED_FOODS: SavedFood[] = [
  { id: 'food-whey', name: 'Whey Protein Shake (1 scoop)', calories: 120, protein: 24, carbs: 3, fat: 1 },
  { id: 'food-eggs', name: '3 Whole Eggs + 2 Whites', calories: 250, protein: 25, carbs: 2, fat: 15 },
  { id: 'food-chicken-rice', name: 'Chicken Breast (200g) + Rice (150g)', calories: 520, protein: 48, carbs: 45, fat: 8 },
  { id: 'food-oats', name: 'Oats (60g) + Milk + Banana', calories: 410, protein: 16, carbs: 68, fat: 7 }
];
