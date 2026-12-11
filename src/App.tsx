import { useState } from "react";
import Header from "./components/Header";
import CameraView from "./components/CameraView";
import StatusBadge from "./components/StatusBadge";
import { useCamera } from "./hooks/useCamera";
import RecognitionPanel from "./pages/RecognitionPanel";
import TrainingPanel from "./pages/TrainingPanel";

type Page = "recognition" | "training";

export default function App() {
  const [page, setPage] = useState<Page>("recognition");
  const { videoRef, isActive, error, hands, start, stop } = useCamera();

  return (
    <div className="min-h-screen flex flex-col bg-navy-900">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 space-y-0">
        <nav className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-2">
            <button
              onClick={() => setPage("recognition")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                page === "recognition"
                  ? "bg-saffron-500 text-white shadow-lg shadow-saffron-500/30"
                  : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10"
              }`}
            >
              Recognition
            </button>
            <button
              onClick={() => setPage("training")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                page === "training"
                  ? "bg-saffron-500 text-white shadow-lg shadow-saffron-500/30"
                  : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10"
              }`}
            >
              Train Gestures
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={isActive ? "Camera active" : "Camera off"}
              variant={isActive ? "ok" : "idle"}
            />
            <StatusBadge label="MediaPipe Hand Landmarker" variant="ok" />
            <StatusBadge label="Model: custom gesture matcher" variant="ok" />
            <StatusBadge label="LLM: Ollama qwen3:0.6b" variant="warn" />
          </div>
        </nav>

        {/* Desktop: camera 2/3 left, controls 1/3 right */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Camera: 2/3 */}
          <div className="md:col-span-2">
            <div className="w-full">
              <CameraView
                videoRef={videoRef}
                hands={hands}
                showLandmarks={true}
                isActive={isActive}
                onStart={start}
                onStop={stop}
              />
            </div>
          </div>

          {/* Controls: 1/3 */}
          <div className="md:col-span-1 flex flex-col gap-4">
            {page === "recognition" ? (
              <RecognitionPanel
                hands={hands}
                isActive={isActive}
                error={error}
              />
            ) : (
              <TrainingPanel
                hands={hands}
                isActive={isActive}
                error={error}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="bg-navy-800 border-t border-white/10 py-3 text-center text-[10px] md:text-xs text-white/50">
        Made with ❤️ by Venkata vishnu
      </footer>
    </div>
  );
}
