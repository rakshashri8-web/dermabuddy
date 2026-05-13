# DermaBuddy (Node.js / Vite)

Prevention-first skin care web app with on-device AI skin analysis. Built with **React + Vite + TensorFlow.js**. Works fully offline after `npm install` — the AI model and all images are bundled locally.

## Features

- Light-blue themed landing page with a soft hero background image
- Skin type test (Oily / Dry / Combination / Sensitive), saved on the device
- 5 prevention info cards, each with a relevant background image and detail panel
- Skin analysis: upload an image **or** use your webcam, runs the Teachable Machine model directly in the browser
- Result card showing condition, confidence %, risk level, advice and per-class scores
- Doctor consultation list with single-token (₹5) booking, persisted in localStorage

## Requirements

- **Node.js 18 or newer** → https://nodejs.org (LTS installer is fine)
- **VS Code** → https://code.visualstudio.com

## Run in VS Code

1. Open VS Code → **File → Open Folder…** and select this `dermabuddy-vscode` folder.
2. Open the integrated terminal: **Terminal → New Terminal** (`` Ctrl+` ``).
3. Install dependencies (only needed once):
   ```bash
   npm install
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
5. The terminal prints something like:
   ```
   ➜  Local:   http://localhost:5173/
   ```
   Hold **Ctrl** (Cmd on Mac) and click that link to open it in your browser.

To stop the server, press `Ctrl+C` in the terminal.

## Production build

```bash
npm run build      # outputs to dist/
npm run preview    # serves the built site locally for testing
```

The contents of `dist/` are a static site you can host anywhere (Netlify, Vercel, GitHub Pages, S3, your own server, etc).

## Project structure

```
dermabuddy-vscode/
├── index.html              # Vite entry HTML
├── package.json            # Dependencies + scripts
├── vite.config.ts          # Vite config (no Replit plugins)
├── tsconfig.json           # TypeScript config
├── README.md
├── .gitignore
├── .vscode/
│   └── extensions.json     # Recommended VS Code extensions
├── public/
│   ├── favicon.svg
│   ├── cards/              # Background images for the hero + 5 cards
│   │   ├── hero.png
│   │   ├── prevention.png
│   │   ├── pollution.png
│   │   ├── personalized.png
│   │   ├── rootcause.png
│   │   └── habits.png
│   └── model/              # Teachable Machine model (bundled, works offline)
│       ├── model.json
│       ├── model.weights.bin   (~2.1 MB)
│       └── metadata.json
└── src/
    ├── main.tsx            # React entry
    ├── App.tsx             # Main app component (all UI)
    ├── index.css           # All app styles
    └── mlModel.ts          # TensorFlow.js model loader + prediction
```

## How the AI works

- The original Teachable Machine model is hosted at  
  `https://teachablemachine.withgoogle.com/models/NWLBV6yfn/`.
- Its three files (`model.json`, `model.weights.bin`, `metadata.json`) are bundled in `public/model/` so the app runs **fully offline**.
- `src/mlModel.ts` loads them with `tf.loadLayersModel()` from `${import.meta.env.BASE_URL}model/`.
- Preprocessing matches the original Teachable Machine pipeline:
  - Convert to RGB
  - Resize to 224×224 (bilinear)
  - Normalize pixel values to **[-1, 1]** (`x / 127.5 − 1`)
- TF.js prefers WebGL for speed and falls back to CPU automatically when WebGL is blocked.
- Class labels: `allergy`, `fungal infection`, `irritation/rash`, `clear skin`.

## Common errors

| Error | Fix |
|---|---|
| `npm: command not found` | Install Node.js, then close & reopen VS Code. |
| Port 5173 already in use | Run `npm run dev -- --port 5174`. |
| Webcam doesn't work | Use the page via `http://localhost` (not an IP) — browsers only allow camera on `localhost` or `https://`. |
| Model fails to load | Make sure `public/model/` still contains all 3 files. |
