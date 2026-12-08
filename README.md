# CalTrack

[Try CalTrack](https://caltrack-wheat.vercel.app)

A React and TypeScript nutrition journal that turns a food photo into a meal estimate with Google Gemini. Users can also search USDA food data or log a meal manually, then follow their daily goals and history.

## Follow a photo through the app

1. [PhotoLog](src/pages/PhotoLog.tsx) handles the photo-entry workflow.
2. [The Gemini service](src/services/geminiService.ts) sends the image to Gemini, parses the structured response and tries alternative models when an endpoint is unavailable or rate-limited.
3. [History](src/pages/History.tsx) and the [dashboard](src/pages/Dashboard.tsx) present logged meals and progress. [USDA search](src/services/usdaService.ts) provides another way to identify foods.

## Run locally

Use a Node.js version supported by Vite 8, then run:

    npm ci
    npm run dev

For local API testing, provide your own VITE_GEMINI_API_KEY and VITE_USDA_API_KEY in .env.local. Vite exposes these variables to browser code. Use a server-side proxy to keep shared service credentials private in a hosted deployment.

    npm run build
    npm run preview

Photo-based nutrition values are estimates.
