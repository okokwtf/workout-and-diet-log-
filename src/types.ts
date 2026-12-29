export type ExerciseCategory = 'gym' | 'calisthenics' | 'running' | 'hyrox';

export type TrackingType =
  | 'weight_reps'    // Gym: weight (kg) + reps
  | 'bw_reps'        // Calisthenics: reps + optional added weight (kg)
  | 'distance_time'  // Running / Cardio: distance (km) + duration (min)
  | 'hyrox_station'; // Hyrox / Erg / Sled: distance(m) or reps + duration(sec) + optional load(kg)

export interface ExerciseDef {
  id: string;
  name: string;
  category: ExerciseCategory;
  group: string;
  trackingType: TrackingType;
  isCustom?: boolean;
}

export interface SplitExerciseTemplate {
  exerciseId: string;
  defaultSets: number;
}

export interface SplitDay {
  id: string;
  name: string;
  tag?: string;
  exercises: SplitExerciseTemplate[];
  updatedAt: number;
}

export interface SetLog {
  id: string;
  weight?: number;       // kg
  reps?: number;         // count
  addedWeight?: number;  // kg (for weighted calisthenics)
  distance?: number;     // km (running) or meters (hyrox)
  durationMin?: number;  // minutes (decimal allowed, e.g. 25.5)
  completed: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  exerciseId: string;
  sets: SetLog[];
  /** Previous session's sets for minimal inline progressive overload hints */
  lastSets?: SetLog[];
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  splitId?: string;
  splitName: string;
  startedAt: number;
  finishedAt?: number;
  exercises: WorkoutExerciseLog[];
  notes?: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealEntry {
  id: string;
  slot: MealSlot;
  name: string;
  calories: number;
  protein: number;
  carbs?: number;
  fat?: number;
  createdAt: number;
}

export interface SavedFood {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs?: number;
  fat?: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  weightKg?: number;
  steps?: number;
  treadmillKm?: number;
  treadmillMin?: number;
  treadmillIncline?: number;
  meals: MealEntry[];
}

export interface UserSettings {
  unitWeight: 'kg' | 'lbs';
  unitDist: 'km' | 'mi';
  theme: 'dark' | 'light';
  calorieTarget: number;
  proteinTarget: number;
  stepTarget: number;
  lastBackupAt?: number;
  onboardingSeen?: boolean;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: number;
  settings: UserSettings;
  exercises: ExerciseDef[];
  splits: SplitDay[];
  workouts: WorkoutSession[];
  dailyLogs: DailyLog[];
  savedFoods: SavedFood[];
}
