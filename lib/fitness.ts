// Shared fitness maths + reference data (used by both client and server code)

export type Exercise = { name: string; category: "Strength" | "Cardio" | "Bodyweight" | "Flexibility"; met: number; emoji: string };

// MET values from the Compendium of Physical Activities (rounded)
export const EXERCISES: Exercise[] = [
  { name: "Bench Press", category: "Strength", met: 5.0, emoji: "🏋️" },
  { name: "Incline Bench Press", category: "Strength", met: 5.0, emoji: "🏋️" },
  { name: "Chest Press", category: "Strength", met: 5.0, emoji: "💪" },
  { name: "Shoulder Press", category: "Strength", met: 5.0, emoji: "💪" },
  { name: "Lat Pulldown", category: "Strength", met: 5.0, emoji: "🔽" },
  { name: "Seated Row", category: "Strength", met: 5.0, emoji: "🚣" },
  { name: "Deadlift", category: "Strength", met: 6.0, emoji: "🏋️" },
  { name: "Squat", category: "Strength", met: 6.0, emoji: "🦵" },
  { name: "Leg Press", category: "Strength", met: 5.0, emoji: "🦵" },
  { name: "Bicep Curl", category: "Strength", met: 3.5, emoji: "💪" },
  { name: "Tricep Extension", category: "Strength", met: 3.5, emoji: "💪" },
  { name: "Weight Lifting (general)", category: "Strength", met: 5.0, emoji: "🏋️" },
  { name: "Push Ups", category: "Bodyweight", met: 8.0, emoji: "🤸" },
  { name: "Pull Ups", category: "Bodyweight", met: 8.0, emoji: "🧗" },
  { name: "Sit Ups", category: "Bodyweight", met: 4.0, emoji: "🧘" },
  { name: "Plank", category: "Bodyweight", met: 4.0, emoji: "🧱" },
  { name: "Lunges", category: "Bodyweight", met: 4.0, emoji: "🦵" },
  { name: "Burpees", category: "Bodyweight", met: 8.0, emoji: "🔥" },
  { name: "Treadmill Run", category: "Cardio", met: 9.0, emoji: "🏃" },
  { name: "Cycling", category: "Cardio", met: 7.5, emoji: "🚴" },
  { name: "Rowing Machine", category: "Cardio", met: 7.0, emoji: "🚣" },
  { name: "Elliptical", category: "Cardio", met: 5.0, emoji: "⛷️" },
  { name: "Jump Rope", category: "Cardio", met: 11.0, emoji: "🪢" },
  { name: "Swimming", category: "Cardio", met: 7.0, emoji: "🏊" },
  { name: "HIIT", category: "Cardio", met: 8.0, emoji: "⚡" },
  { name: "Yoga", category: "Flexibility", met: 2.5, emoji: "🧘" },
  { name: "Stretching", category: "Flexibility", met: 2.3, emoji: "🙆" },
];

export const DEFAULT_WEIGHT_KG = 70;

export function findExercise(name: string): Exercise | undefined {
  return EXERCISES.find((e) => e.name.toLowerCase() === name.toLowerCase());
}

/** kcal = MET x weight(kg) x hours */
export function metCalories(met: number, weightKg: number | null | undefined, minutes: number): number {
  return Math.round(met * (weightKg || DEFAULT_WEIGHT_KG) * (minutes / 60));
}

/**
 * Estimate a workout's calories. If no duration is given for a set-based exercise,
 * assume ~2 minutes per set (work + rest).
 */
export function workoutCalories(opts: {
  exercise: string;
  weightKg?: number | null;
  durationMin?: number | null;
  sets?: number | null;
}): { calories: number; minutes: number } {
  const ex = findExercise(opts.exercise);
  const met = ex?.met ?? 5;
  const minutes = opts.durationMin && opts.durationMin > 0 ? opts.durationMin : Math.max(1, (opts.sets || 3) * 2);
  return { calories: metCalories(met, opts.weightKg, minutes), minutes };
}

/** Running: roughly 1.036 kcal per kg per km */
export function runCalories(distanceM: number, weightKg?: number | null): number {
  return Math.round((distanceM / 1000) * (weightKg || DEFAULT_WEIGHT_KG) * 1.036);
}

export function bmi(heightCm?: number | null, weightKg?: number | null): number | null {
  if (!heightCm || !weightKg) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bmiCategory(value: number | null): { label: string; color: string; tip: string } {
  if (value === null) return { label: "Add height & weight", color: "#94a3b8", tip: "Fill in your body stats to see your BMI." };
  if (value < 18.5) return { label: "Underweight", color: "#38bdf8", tip: "Consider a calorie surplus with protein-rich meals." };
  if (value < 25) return { label: "Healthy", color: "#22c55e", tip: "Great range! Keep up balanced training and nutrition." };
  if (value < 30) return { label: "Overweight", color: "#f59e0b", tip: "A small calorie deficit plus regular cardio helps." };
  return { label: "Obese", color: "#ef4444", tip: "Talk to a professional and start with steady, low-impact activity." };
}

export const ACTIVITY_LEVELS: Record<string, { label: string; factor: number }> = {
  sedentary: { label: "Sedentary (little exercise)", factor: 1.2 },
  light: { label: "Light (1-3 days/week)", factor: 1.375 },
  moderate: { label: "Moderate (3-5 days/week)", factor: 1.55 },
  active: { label: "Active (6-7 days/week)", factor: 1.725 },
  athlete: { label: "Athlete (2x per day)", factor: 1.9 },
};

/** Mifflin-St Jeor BMR and daily energy need (TDEE) */
export function dailyCalories(u: {
  height_cm?: number | null;
  weight_kg?: number | null;
  age?: number | null;
  sex?: string | null;
  activity_level?: string | null;
}): { bmr: number; tdee: number } | null {
  if (!u.height_cm || !u.weight_kg || !u.age) return null;
  const base = 10 * u.weight_kg + 6.25 * u.height_cm - 5 * u.age;
  const bmr = Math.round(u.sex === "male" ? base + 5 : u.sex === "female" ? base - 161 : base - 78);
  const factor = ACTIVITY_LEVELS[u.activity_level || "moderate"]?.factor ?? 1.55;
  return { bmr, tdee: Math.round(bmr * factor) };
}

/** Great-circle distance in metres */
export function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const SUPPLEMENT_PRESETS = [
  { name: "Protein Powder", dose: "1 scoop (30g)" },
  { name: "Creatine", dose: "5g" },
  { name: "Multivitamin", dose: "1 tablet" },
  { name: "Vitamin D3", dose: "1000 IU" },
  { name: "Vitamin C", dose: "500mg" },
  { name: "Omega-3 Fish Oil", dose: "1 capsule" },
  { name: "Magnesium", dose: "200mg" },
  { name: "BCAA", dose: "1 scoop" },
];

export const ACTIVITIES = ["Gym", "Strength", "Cardio", "Run", "Yoga", "Swim", "Cycling", "Class", "Other"];
