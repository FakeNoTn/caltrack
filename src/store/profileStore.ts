import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ProfileData, Sex, ActivityLevel, Goal, Theme, UnitSystem, MacroGoals
} from '../types';

// ── TDEE Math ──────────────────────────────────────────────
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light:     1.375,
  moderate:  1.55,
  active:    1.725,
  extra:     1.9,
};

export const GOAL_ADJUSTMENTS: Record<Goal, number> = {
  lose:     -500,
  maintain:    0,
  gain:      300,
};

export function calcBMR(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

export function calcTDEE(bmr: number, activity: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activity]);
}

export function calcTargetCalories(tdee: number, goal: Goal): number {
  return Math.max(1200, tdee + GOAL_ADJUSTMENTS[goal]);
}

export function calcMacros(calories: number): MacroGoals {
  return {
    calories,
    protein: Math.round((calories * 0.30) / 4),
    carbs:   Math.round((calories * 0.40) / 4),
    fat:     Math.round((calories * 0.30) / 9),
    fiber:   Math.round(calories / 70),   // ~14g per 1000 kcal
  };
}

// ── Store ──────────────────────────────────────────────────
type OnboardingInput = Omit<ProfileData, 'goals' | 'tdee' | 'bmr' | 'onboarded'>;

interface ProfileStore {
  profile:         ProfileData | null;
  completeOnboarding: (data: OnboardingInput) => void;
  setTheme:        (theme: Theme) => void;
  updateGoals:     (goals: Partial<MacroGoals>) => void;
  updateProfile:   (updates: Partial<OnboardingInput>) => void;
  resetOnboarding: () => void;
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set, get) => ({
      profile: null,

      completeOnboarding: (data) => {
        const bmr    = calcBMR(data.sex, data.weightKg, data.heightCm, data.age);
        const tdee   = calcTDEE(bmr, data.activityLevel);
        const target = calcTargetCalories(tdee, data.goal);
        const goals  = calcMacros(target);
        set({ profile: { ...data, bmr, tdee, goals, onboarded: true } });
      },

      setTheme: (theme) => {
        const p = get().profile;
        if (p) set({ profile: { ...p, theme } });
      },

      updateGoals: (goals) => {
        const p = get().profile;
        if (p) set({ profile: { ...p, goals: { ...p.goals, ...goals } } });
      },

      updateProfile: (updates) => {
        const p = get().profile;
        if (!p) return;
        const merged = { ...p, ...updates };
        // Recalculate TDEE if body metrics changed
        const recalcKeys: (keyof OnboardingInput)[] = ['sex','weightKg','heightCm','age','activityLevel','goal'];
        if (recalcKeys.some(k => k in updates)) {
          const bmr    = calcBMR(merged.sex, merged.weightKg, merged.heightCm, merged.age);
          const tdee   = calcTDEE(bmr, merged.activityLevel);
          const target = calcTargetCalories(tdee, merged.goal);
          set({ profile: { ...merged, bmr, tdee, goals: calcMacros(target) } });
        } else {
          set({ profile: merged });
        }
      },

      resetOnboarding: () => set({ profile: null }),
    }),
    { name: 'caltrack-profile' }
  )
);
