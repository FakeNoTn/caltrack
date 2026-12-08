import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { format } from 'date-fns';
import type { LoggedMeal, LoggedFoodItem, DailySummary, MealType } from '../types';
import { nanoid } from '../utils/nanoid';

interface LogState {
  logs: Record<string, LoggedMeal[]>; // date -> meals (no userId)

  addMeal:         (items: LoggedFoodItem[], mealType: MealType, photoUrl?: string, source?: LoggedMeal['source']) => string;
  removeMeal:      (mealId: string, date: string) => void;
  editMeal:        (mealId: string, date: string, items: LoggedFoodItem[]) => void;

  getDailyMeals:   (date: string) => LoggedMeal[];
  getDailySummary: (date: string) => DailySummary;
  getWeeklySummary:(days?: number) => DailySummary[];
  getRecentFoods:  () => LoggedFoodItem[];
}

function sumItems(items: LoggedFoodItem[]) {
  return items.reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      protein:  acc.protein  + i.protein,
      carbs:    acc.carbs    + i.carbs,
      fat:      acc.fat      + i.fat,
      fiber:    acc.fiber    + i.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );
}

export const useLogStore = create<LogState>()(
  persist(
    (set, get) => ({
      logs: {},

      addMeal: (items, mealType, photoUrl, source = 'manual') => {
        const now    = new Date();
        const date   = format(now, 'yyyy-MM-dd');
        const time   = format(now, 'HH:mm');
        const mealId = nanoid();

        const meal: LoggedMeal = {
          id: mealId, date, time, mealType, items,
          photoUrl, source, createdAt: Date.now(),
        };

        set((state) => ({
          logs: {
            ...state.logs,
            [date]: [...(state.logs[date] ?? []), meal],
          },
        }));

        return mealId;
      },

      removeMeal: (mealId, date) =>
        set((state) => ({
          logs: {
            ...state.logs,
            [date]: (state.logs[date] ?? []).filter((m) => m.id !== mealId),
          },
        })),

      editMeal: (mealId, date, items) =>
        set((state) => ({
          logs: {
            ...state.logs,
            [date]: (state.logs[date] ?? []).map((m) =>
              m.id === mealId ? { ...m, items } : m
            ),
          },
        })),

      getDailyMeals: (date) => get().logs[date] ?? [],

      getDailySummary: (date) => {
        const meals    = get().getDailyMeals(date);
        const allItems = meals.flatMap((m) => m.items);
        return { date, meals, ...sumItems(allItems) };
      },

      getWeeklySummary: (days = 30) => {
        const today = new Date();
        return Array.from({ length: days }, (_, i) => {
          const d    = new Date(today);
          d.setDate(today.getDate() - (days - 1 - i));
          const date = format(d, 'yyyy-MM-dd');
          return get().getDailySummary(date);
        });
      },

      getRecentFoods: () => {
        const allItems: LoggedFoodItem[] = [];
        Object.values(get().logs)
          .flat()
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, 15)
          .forEach((meal) => allItems.push(...meal.items));
        const seen = new Set<string>();
        return allItems.filter((item) => {
          if (seen.has(item.name)) return false;
          seen.add(item.name);
          return true;
        }).slice(0, 10);
      },
    }),
    { name: 'caltrack-logs' }
  )
);
