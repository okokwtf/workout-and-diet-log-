export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function displayWeight(kg: number | undefined, unit: 'kg' | 'lbs'): string {
  if (kg === undefined || Number.isNaN(kg)) return '—';
  const val = unit === 'lbs' ? kg * 2.20462 : kg;
  return `${Math.round(val * 10) / 10}`;
}

export function toKg(val: number, unit: 'kg' | 'lbs'): number {
  return unit === 'lbs' ? val / 2.20462 : val;
}

export function fromKg(kg: number, unit: 'kg' | 'lbs'): number {
  const v = unit === 'lbs' ? kg * 2.20462 : kg;
  return Math.round(v * 10) / 10;
}

export function formatPace(distanceKm?: number, durationMin?: number): string {
  if (!distanceKm || !durationMin || distanceKm <= 0 || durationMin <= 0) return '—';
  const pace = durationMin / distanceKm;
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${mins}:${String(secs).padStart(2, '0')}/km`;
}

/** Epley formula for estimated 1RM */
export function calc1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}
