/**
 * HASTAVAK - Root Component
 * ============================================================================
 * Application entry point. Sets up React Router and shares camera state
 * across Recognition and Training pages.
 */

import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import CameraView from "./components/CameraView";
import { useCamera } from "./hooks/useCamera";
import RecognitionPanel from "./pages/RecognitionPanel";
import TrainingPanel from "./pages/TrainingPanel";
import GesturesPage from "./pages/GesturesPage";

export default function App() {
  const { videoRef, isActive, error, hands, start, stop } = useCamera();

  // Shared debug toggle state across Recognition and Training pages
  const [showDebug, setShowDebug] = useState(false);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-navy-900">
        <Header />

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 space-y-0">
          <Routes>
            {/* Recognition page: Camera 2/3 + Output panel 1/3 */}
            <Route
              path="/"
              element={
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                  <div className="md:col-span-1 flex flex-col gap-4">
                    <RecognitionPanel
                      hands={hands}
                      isActive={isActive}
                      error={error}
                      showDebug={showDebug}
                      setShowDebug={setShowDebug}
                    />
                  </div>
                </div>
              }
            />
            {/* Train page: Camera 2/3 + Train panel 1/3 */}
            <Route
              path="/train"
              element={
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                  <div className="md:col-span-1 flex flex-col gap-4">
                    <TrainingPanel
                      hands={hands}
                      isActive={isActive}
                      error={error}
                    />
                  </div>
                </div>
              }
            />
            {/* Gestures page: Full width table, NO camera */}
            <Route path="/gestures" element={<GesturesPage onBack={() => {}} />} />
          </Routes>
        </main>

        <footer className="bg-navy-800 border-t border-white/10 py-3 text-center text-[10px] md:text-xs text-white/50">
          Made with ❤️ by Venkata vishnu
        </footer>
      </div>
    </BrowserRouter>
  );
}