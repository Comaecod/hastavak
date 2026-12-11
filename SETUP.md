# HASTAVAK — Setup & Run Instructions

**HASTAVAK** — Indian Sign Language recognition for Science Fair 2026.
"Where Hands Speak, Technology Understands."
Made by Venkata Vishnu · Sri Kanchi Kamakoti Sankara Vidyalaya, Podili

---

## 1. Prerequisites

- **Node.js** (v18 or newer) — [nodejs.org](https://nodejs.org)
- **Ollama** — [ollama.com](https://ollama.com) (local LLM backend)
- A laptop with a webcam (built-in or USB)
- Chrome, Edge, or another modern browser (MediaPipe Tasks requires WASM + WebGL)

This app is optimized for an **Intel i3-1305U with 8 GB RAM**: detection runs at a throttled cadence (~5 FPS) and only the lightweight `qwen3:0.6b` model is used. No cloud APIs or paid services.

---

## 2. Install project dependencies

Open a terminal in the project folder:

```powershell
cd D:\Code\hastavak-react
npm install
```

This installs:
- React + Vite (build tool)
- Tailwind CSS v4 (utility-first styling)
- `@mediapipe/tasks-vision` (hand landmarker)

---

## 3. Set up Ollama (local LLM)

Install Ollama from [ollama.com](https://ollama.com), then pull the model:

```powershell
ollama pull qwen3:0.6b
```

Start Ollama (it usually runs as a background service on `http://localhost:11434`). Verify it's reachable:

```powershell
ollama list
```

You should see `qwen3:0.6b` in the list. The app checks Ollama on startup and shows a clear error if it isn't running.

> **Note:** If `qwen3:0.6b` isn't available, the app falls back to joining the recognized signs with spaces so the core recognition still works offline.

---

## 4. Add the school logo

The header expects the school logo at `public/school_logo.png`. Place the school's provided PNG there.

The logo keeps its original proportions (`object-contain`) and is shown beside the school name in the header. A fallback "SKKSV" badge shows if the image fails to load.

---

## 5. Run the app (development)

```powershell
cd D:\Code\hastavak-react
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`) on your laptop. On mobile, use the same computer's local IP address shown in the terminal (make sure both devices are on the same Wi-Fi and the laptop firewall allows the port).

### First-time use
1. Click **Start recognition**.
2. Allow camera permission when prompted.
3. Hold each ISL sign steady in front of the camera for ~0.7 s, then pause briefly between signs.
4. The recognized sentence appears in the output area, converted to grammatical English by Ollama.

---

## 6. Build for production

```powershell
cd D:\Code\hastavak-react
npm run build
```

Output goes to `dist/`. Serve it with any static file server (e.g., `npx serve dist` or deploy to GitHub Pages / Vercel / Netlify).

---

## 7. Project structure

```
hastavak-react/
├── index.html              # Entry HTML
├── SETUP.md                # This file
├── tailwind.config.js      # Tailwind v4 config (content paths)
├── postcss.config.js       # Tailwind + Autoprefixer
├── package.json
├── public/
│   ├── school-logo.svg     # School logo (placeholder; replace with PNG if provided)
│   └── favicon.svg
└── src/
    ├── main.tsx            # React entry point
    ├── index.css           # Tailwind imports + @theme (navy/saffron/white)
    ├── App.tsx             # Root layout
    ├── types.ts            # Shared TypeScript types
    ├── components/
    │   ├── Header.tsx      # School logo, name, tagline, maker info
    │   ├── CameraView.tsx  # Camera preview + optional landmark overlay
    │   ├── OutputPanel.tsx # Recognized sentence + clear/copy
    │   ├── Controls.tsx    # Start/stop buttons + status badges
    │   └── StatusBadge.tsx # Small pill status indicator
    ├── hooks/
    │   └── useRecognition.ts   # Camera + MediaPipe + Ollama orchestration
    ├── services/
    │   ├── landmarker.ts   # MediaPipe Hand Landmarker wrapper (2 hands)
    │   ├── ollama.ts       # Ollama HTTP client (sentence generation)
    │   └── sequence.ts     # Sign buffering / debouncing / flush logic
    └── utils/
        └── gestures.ts     # ISL handshape heuristics (A, HELLO, GOOD, etc.)
```

---

## 8. How it works (for Science Fair documentation)

1. **Camera** — `navigator.mediaDevices.getUserMedia` opens the webcam (selfie-facing, 640×480 ideal).
2. **Hand detection** — MediaPipe Tasks Vision `HandLandmarker` (running mode: VIDEO, up to 2 hands) detects 21 landmarks per hand every ~200 ms.
3. **Gesture recognition** — `gestures.ts` maps landmark geometry (extended/curled fingers per hand) to ISL labels (e.g., open palm → HELLO, fist → A, thumbs-up → GOOD).
4. **Sequence buffering** — `sequence.ts` holds a sign only after it's held steady (~700 ms), de-duplicates repeated signs, and flushes after a pause (~2.5 s).
5. **Sentence generation** — The flushed sign list is sent to the local Ollama model `qwen3:0.6b` with a prompt that converts ISL sequences into a grammatically correct English sentence.
6. **Output** — The sentence is shown in a large readable panel; the user can clear or copy it.

Everything runs locally. No images or video leave the device.

---

## 9. Troubleshooting

| Issue | Fix |
|-------|-----|
| Camera won't start | Allow camera permission in the browser; try refreshing; ensure no other app is using the webcam. |
| "Ollama offline" | Start Ollama and run `ollama pull qwen3:0.6b`. Confirm `http://localhost:11434` is reachable. |
| Recognition feels slow / stuttery | Detection is already throttled to ~5 FPS for low-end laptops. Close other heavy apps. |
| Model fails to load | Check internet on first load (MediaPipe model ~few MB loads from CDN). After that it's cached by the browser. |
| No sentence produced | Hold each sign longer and pause between signs. Ollama must be running for sentence conversion. |
| Logo not shown | Place `school-logo.png`/`.svg` in `public/` and check the `src` in `Header.tsx`. |

---

## 10. Notes for the Science Fair demo

- The app works **offline** after the initial page + MediaPipe model load. Ollama runs on `localhost`.
- Recommended demo flow: Start camera → sign a short phrase (e.g., HELLO + GOOD) → watch the sentence appear → clear and repeat.
- On the i3-1305U, expect ~2–5 seconds from the last sign to the English sentence (Ollama inference time).

Good luck at Science Fair 2026! 🎓
