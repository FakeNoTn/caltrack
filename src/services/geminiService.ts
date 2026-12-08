import type { AIFoodDetection, AIDetectedFood } from '../types';

// Models to try in priority order
const MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

// Image hash cache to avoid redundant API calls
const responseCache = new Map<string, AIFoodDetection>();

async function hashImage(base64: string): Promise<string> {
  const data = new TextEncoder().encode(base64.slice(0, 1000));
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('').slice(0, 16);
}

function parseGeminiResponse(text: string): AIDetectedFood[] {
  if (!text || !text.trim()) return [];

  let rawParsed: any = null;

  // Try JSON block first ```json ... ``` or raw array/object
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i) || text.match(/(\[[\s\S]*?\]|\{[\s\S]*?\})/);

  if (jsonMatch) {
    try {
      rawParsed = JSON.parse(jsonMatch[1].trim());
    } catch (e) {
      console.warn('Failed to parse jsonMatch:', e);
    }
  }

  if (!rawParsed) {
    try {
      rawParsed = JSON.parse(text.trim());
    } catch (e) {
      console.warn('Failed to parse raw text:', e);
    }
  }

  if (!rawParsed) return [];

  // If response is an object with a foods or items key: { foods: [...] }
  let itemsArray: any[] = [];
  if (Array.isArray(rawParsed)) {
    itemsArray = rawParsed;
  } else if (typeof rawParsed === 'object' && rawParsed !== null) {
    if (Array.isArray(rawParsed.foods)) itemsArray = rawParsed.foods;
    else if (Array.isArray(rawParsed.items)) itemsArray = rawParsed.items;
  }

  // Normalize each food item
  return itemsArray.map((item: any) => {
    const name = String(item.name || item.foodName || item.item || 'Food Item').trim();
    const estimatedGrams = Number(item.estimatedGrams || item.grams || item.weightGrams || 100);
    const portionDesc = String(item.portionDesc || item.portion || item.serving || '1 portion').trim();
    const confidence = Math.min(Math.max(Number(item.confidence ?? 0.85), 0), 1);
    const calories = Math.round(Number(item.calories ?? item.kcal ?? 0));
    const protein = Math.round(Number(item.protein ?? item.p ?? 0));
    const carbs = Math.round(Number(item.carbs ?? item.c ?? 0));
    const fat = Math.round(Number(item.fat ?? item.f ?? 0));

    return {
      name,
      estimatedGrams,
      portionDesc,
      confidence,
      calories,
      protein,
      carbs,
      fat,
    };
  });
}

export async function analyzeFood(
  imageBase64: string,
  mimeType: string,
  apiKey: string,
  onRateLimit?: (waitSec: number) => void
): Promise<AIFoodDetection> {
  if (!apiKey || !apiKey.trim()) {
    console.error('Gemini API Error: Missing API Key');
    return {
      foods: [],
      confidence: 0,
      rawText: '',
      error: 'Gemini API key is missing. Please check your configuration.',
    };
  }

  // Check cache
  const cacheKey = await hashImage(imageBase64);
  if (responseCache.has(cacheKey)) {
    return responseCache.get(cacheKey)!;
  }

  const prompt = `Analyze this food image and return a JSON array of detected food items.
For each item, return an object with these exact fields:
- "name": string (specific food name, e.g. "spaghetti bolognese", "grilled chicken breast")
- "estimatedGrams": number (estimated weight in grams)
- "portionDesc": string (human-readable portion, e.g. "1 plate", "250g", "1 slice")
- "confidence": number between 0.1 and 1.0 (how confident you are that this food is present)
- "calories": number (estimated total calories)
- "protein": number (estimated protein grams)
- "carbs": number (estimated carb grams)
- "fat": number (estimated fat grams)

Return ONLY a valid JSON array of objects.
If no food is present in the image, return [].`;

  let rawText = '';
  let lastErrorMsg = '';

  // Try each model in priority order until one succeeds
  for (const model of MODELS) {
    try {
      const url = `${API_BASE}/models/${model}:generateContent?key=${apiKey}`;
      console.log(`Trying Gemini Model: ${model}...`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: imageBase64 } }
            ]
          }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
            maxOutputTokens: 1024,
          }
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.warn(`Model ${model} returned HTTP ${response.status}: ${errText}`);
        
        if (response.status === 429) {
          onRateLimit?.(5);
        }

        lastErrorMsg = `HTTP ${response.status}: ${errText || response.statusText}`;
        // Try next model if 404 or 429
        continue;
      }

      const data = await response.json();
      console.log(`Gemini API Response from ${model}:`, data);
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

      if (rawText) {
        // Model succeeded
        break;
      }
    } catch (err: unknown) {
      lastErrorMsg = err instanceof Error ? err.message : String(err);
      console.warn(`Error calling ${model}:`, lastErrorMsg);
    }
  }

  if (!rawText && lastErrorMsg) {
    return {
      foods: [],
      confidence: 0,
      rawText: '',
      error: `Gemini API Call Failed: ${lastErrorMsg}`,
    };
  }

  console.log('Gemini Extracted Text:', rawText);
  const foods = parseGeminiResponse(rawText);
  const avgConf = foods.length > 0
    ? foods.reduce((s, f) => s + f.confidence, 0) / foods.length
    : 0;

  const result: AIFoodDetection = {
    foods,
    confidence: avgConf,
    rawText,
  };

  // Cache result if valid items found
  if (foods.length > 0) {
    responseCache.set(cacheKey, result);
  }

  return result;
}
