import type { FoodSearchResult, USDAFood, USDANutrient } from '../types';

const API_BASE = 'https://api.nal.usda.gov/fdc/v1';
const API_KEY  = import.meta.env.VITE_USDA_API_KEY || 'DEMO_KEY';

// Nutrient IDs from USDA FoodData Central
const NUTRIENT_IDS = {
  calories: 1008, // Energy (kcal)
  protein:  1003, // Protein
  fat:      1004, // Total lipid (fat)
  carbs:    1005, // Carbohydrate, by difference
  fiber:    1079, // Fiber, total dietary
};

// Session-level cache
const searchCache = new Map<string, FoodSearchResult[]>();

function getNutrientValue(nutrients: USDANutrient[], id: number): number {
  const n = nutrients.find((n) => n.nutrientId === id);
  return n ? Math.round(n.value * 10) / 10 : 0;
}

function usdaToResult(food: USDAFood): FoodSearchResult {
  const per100g = {
    calories: getNutrientValue(food.foodNutrients, NUTRIENT_IDS.calories),
    protein:  getNutrientValue(food.foodNutrients, NUTRIENT_IDS.protein),
    fat:      getNutrientValue(food.foodNutrients, NUTRIENT_IDS.fat),
    carbs:    getNutrientValue(food.foodNutrients, NUTRIENT_IDS.carbs),
    fiber:    getNutrientValue(food.foodNutrients, NUTRIENT_IDS.fiber),
  };

  const servingSize = food.servingSize ?? 100;

  const scale = servingSize / 100;

  return {
    id:          String(food.fdcId),
    name:        food.description,
    calories:    Math.round(per100g.calories * scale),
    protein:     Math.round(per100g.protein  * scale * 10) / 10,
    fat:         Math.round(per100g.fat       * scale * 10) / 10,
    carbs:       Math.round(per100g.carbs     * scale * 10) / 10,
    fiber:       Math.round(per100g.fiber     * scale * 10) / 10,
    servingSize,
    servingLabel: food.servingSize
      ? `${servingSize}${food.servingSizeUnit ?? 'g'}`
      : '100g',
    source: 'usda',
  };
}

export async function searchFoods(query: string): Promise<FoodSearchResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const cacheKey = cleanQuery.toLowerCase();
  if (searchCache.has(cacheKey)) return searchCache.get(cacheKey)!;

  try {
    const url = new URL(`${API_BASE}/foods/search`);
    url.searchParams.set('api_key', API_KEY);
    url.searchParams.set('query', cleanQuery);
    url.searchParams.set('pageSize', '20');

    const response = await fetch(url.toString());
    if (!response.ok) {
      console.error(`USDA API error: ${response.status}`);
      return [];
    }

    const data = await response.json();
    const foods: USDAFood[] = data.foods ?? [];

    const results = foods.map(usdaToResult);
    searchCache.set(cacheKey, results);
    return results;
  } catch (err: any) {
    console.error('USDA search failed:', err);
    return [];
  }
}

export async function lookupFoodByName(name: string): Promise<FoodSearchResult | null> {
  const results = await searchFoods(name);
  return results[0] ?? null;
}

// Cross-reference AI detected food against USDA, compute from AI's gram estimate
export async function crossReferenceNutrition(
  foodName: string,
  grams: number,
  aiFallback: { calories?: number; protein?: number; carbs?: number; fat?: number }
): Promise<{ calories: number; protein: number; carbs: number; fat: number; fiber: number; source: 'usda' | 'ai' }> {
  const usda = await lookupFoodByName(foodName);

  if (usda) {
    // Compute from USDA per-100g values scaled to the gram estimate
    const scale = grams / (usda.servingSize || 100);
    return {
      calories: Math.round(usda.calories * scale),
      protein:  Math.round(usda.protein  * scale * 10) / 10,
      carbs:    Math.round(usda.carbs    * scale * 10) / 10,
      fat:      Math.round(usda.fat      * scale * 10) / 10,
      fiber:    Math.round(usda.fiber    * scale * 10) / 10,
      source:   'usda',
    };
  }

  // Fallback to AI estimate scaled by grams ratio
  const aiFallbackCals = aiFallback.calories ?? 200;
  // Assume AI estimate was per its stated grams — just use as-is
  return {
    calories: aiFallback.calories ?? Math.round(grams * 2),
    protein:  aiFallback.protein  ?? Math.round(grams * 0.15),
    carbs:    aiFallback.carbs    ?? Math.round(grams * 0.25),
    fat:      aiFallback.fat      ?? Math.round(grams * 0.05),
    fiber:    Math.round(aiFallbackCals * 0.01),
    source:   'ai',
  };
}
