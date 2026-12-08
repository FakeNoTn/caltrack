// Core types — single-user app, no userId anywhere

export type Sex           = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'extra';
export type Goal          = 'lose' | 'maintain' | 'gain';
export type MealType      = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type Theme         = 'signal' | 'bloom';
export type UnitSystem    = 'metric' | 'imperial';

export interface MacroGoals {
  calories: number;
  protein:  number; // grams
  carbs:    number; // grams
  fat:      number; // grams
  fiber:    number; // grams
}

export interface ProfileData {
  name:          string;
  age:           number;
  sex:           Sex;
  heightCm:      number;
  weightKg:      number;
  activityLevel: ActivityLevel;
  goal:          Goal;
  theme:         Theme;
  goals:         MacroGoals;
  tdee:          number;  // maintenance calories
  bmr:           number;  // basal metabolic rate
  onboarded:     boolean;
  unitSystem:    UnitSystem;
}

export interface LoggedMeal {
  id:        string;
  date:      string;  // "YYYY-MM-DD"
  time:      string;  // "HH:mm"
  mealType:  MealType;
  items:     LoggedFoodItem[];
  photoUrl?: string;
  source:    'photo' | 'manual';
  createdAt: number;
}

export interface LoggedFoodItem {
  foodId:      string;
  name:        string;
  quantity:    number;
  grams:       number;
  calories:    number;
  protein:     number;
  carbs:       number;
  fat:         number;
  fiber:       number;
  confidence?: number;
  source:      'ai' | 'usda' | 'manual';
}

export interface DailySummary {
  date:     string;
  calories: number;
  protein:  number;
  carbs:    number;
  fat:      number;
  fiber:    number;
  meals:    LoggedMeal[];
}

// USDA API
export interface USDAFood {
  fdcId:            number;
  description:      string;
  foodNutrients:    USDANutrient[];
  servingSize?:     number;
  servingSizeUnit?: string;
}

export interface USDANutrient {
  nutrientId:   number;
  nutrientName: string;
  unitName:     string;
  value:        number;
}

// Gemini AI
export interface AIFoodDetection {
  foods:      AIDetectedFood[];
  confidence: number;
  rawText:    string;
  error?:     string;
}

export interface AIDetectedFood {
  name:           string;
  estimatedGrams: number;
  portionDesc:    string;
  confidence:     number;
  calories?:      number;
  protein?:       number;
  carbs?:         number;
  fat?:           number;
}

export interface FoodSearchResult {
  id:           string;
  name:         string;
  calories:     number;
  protein:      number;
  carbs:        number;
  fat:          number;
  fiber:        number;
  servingSize:  number;
  servingLabel: string;
  source:       'usda' | 'recent' | 'favorite';
}

export interface Toast {
  id:      string;
  message: string;
  type:    'success' | 'error' | 'warning' | 'info';
}
