# CalTrack

[Open the nutrition journal](https://caltrack-wheat.vercel.app)

CalTrack is an installable React and TypeScript app for logging meals, tracking calorie and macronutrient goals, and reviewing nutrition history. A photo, a USDA search result and a manually entered food all contribute to the same daily totals.

## How a meal becomes a daily total

1. **Capture and estimate.** [PhotoLog](src/pages/PhotoLog.tsx) manages capture, analysis and review. The [Gemini service](src/services/geminiService.ts) parses the model response and retries with alternative models. The screen handles empty detections, rate limits and API errors.
2. **Review before saving.** The [confirmation form](src/components/ConfirmFoodModal.tsx) flags low-confidence results and lets the user adjust foods and portions. The user decides what enters the journal.
3. **Log without a photo.** [Manual entry](src/pages/ManualLog.tsx) and [USDA search](src/services/usdaService.ts) offer alternative paths. The [meal store](src/store/logStore.ts) persists entries by date and sums calories, protein, carbohydrates, fat and fiber.
4. **Review progress.** The [dashboard](src/pages/Dashboard.tsx) shows daily progress. The [history view](src/pages/History.tsx) combines a calendar, a meal timeline and 30-day summaries.
## Run locally

Use a Node.js version supported by Vite 8, then run:

    npm ci
    npm run dev

For local API testing, provide your own VITE_GEMINI_API_KEY and VITE_USDA_API_KEY in .env.local. Vite exposes these variables to browser code. Use a server-side proxy to keep shared service credentials private in a hosted deployment.

    npm run build
    npm run preview

Photo-based nutrition values are estimates.

