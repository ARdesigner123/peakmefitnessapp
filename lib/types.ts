export type FoodLog = { id: number; name: string; calories: number; meal: string };
export type WaterLog = { id: number; amount_ml: number };
export type Supplement = { id: number; name: string; dose: string | null; taken: boolean };
export type Workout = {
  id: number; day?: string; exercise: string; category: string | null; sets: number | null; reps: number | null;
  weight_kg: number | null; duration_min: number | null; calories: number; notes?: string | null;
};
export type Run = { id: number; day?: string; started_at?: string; duration_sec: number; distance_m: number; calories: number; path?: [number, number][] };
export type Session = {
  id: number; title: string; activity: string | null; location: string | null; day: string; start_time: string;
  duration_min: number; notes?: string | null; done?: boolean; group_id?: number | null; group_name?: string | null;
};
export type DayData = {
  day: string;
  food: FoodLog[];
  water: WaterLog[];
  supplements: Supplement[];
  workouts: Workout[];
  runs: Run[];
  upcoming: Session[];
  totals: { consumed: number; burned: number; waterMl: number };
};
