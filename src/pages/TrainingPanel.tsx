/**
 * HASTAVAK - Training Page
 * ============================================================================
 * Train the app to recognize new ISL gestures. Record hand samples for each
 * gesture name; the app learns to recognize them by comparing future detections
 * against saved samples.
 *
 * Flow:
 *   1. Enter a gesture name (e.g. "HELLO", "GOOD", "A")
 *   2. Set how many samples to collect (default 20)
 *   3. Click "Auto Capture" - a 2-second countdown gives you time to pose
 *   4. The app captures samples every 500ms while you hold the gesture
 *   5. Repeat for each gesture you want to recognize
 */

import React, { useState, useCallback, useRef, useEffect } from "react";
import { trainingService } from "../services/training";
import {
  matchGesture,
  matchGestureByFingers,
  getAllGestureDistances,
} from "../services/matcher";
import { config } from "../config/config";
import type { DetectedHand } from "../types";
import DebugPanel from "../components/DebugPanel";

interface TrainingPanelProps {
  hands: DetectedHand[];
  isActive: boolean;
  error: string | null;
  showDebug: boolean;
  setShowDebug: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function TrainingPanel({
  hands,
  isActive,
  error,
  showDebug,
  setShowDebug,
}: TrainingPanelProps) {
  // ── State ──
  const [gestureName, setGestureName] = useState("");
  const [targetCount, setTargetCount] = useState<number>(config.DEFAULT_SAMPLE_COUNT);
  const [capturedGesture, setCapturedGesture] = useState<string | null>(null);
  const [isAutoCapturing, setIsAutoCapturing] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [gestures, setGestures] = useState(() => trainingService.getGestures());
  const [detectedGesture, setDetectedGesture] = useState<{
    name: string | null;
    confidence: number;
    minDist: number;
    allDistances: Array<{ gestureName: string; confidence: number; minDist: number }>;
    fingerConfidence: number;
    fingerGesture: string | null;
  }>({ name: null, confidence: 0, minDist: 0, allDistances: [], fingerConfidence: 0, fingerGesture: null });

  const handsRef = useRef(hands);
  handsRef.current = hands;

  const captureIntervalRef = useRef<number | null>(null);
  const countdownRef = useRef<number | null>(null);
  const detectRef = useRef<number | null>(null);

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      if (captureIntervalRef.current !== null) {
        clearInterval(captureIntervalRef.current);
        captureIntervalRef.current = null;
      }
      if (countdownRef.current !== null) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      if (detectRef.current !== null) {
        cancelAnimationFrame(detectRef.current);
        detectRef.current = null;
      }
    };
  }, []);

  const currentGestureCount = trainingService.getSamples(
    gestureName.trim()
  ).length;

  // ── Start auto-capture ──
  const startAutoCapture = useCallback(() => {
    if (!gestureName.trim() || !isActive) return;
    setCountdown(config.AUTO_CAPTURE_COUNTDOWN_SECONDS);
    setIsAutoCapturing(true);
  }, [gestureName, isActive]);

  const stopAutoCapture = useCallback(() => {
    setIsAutoCapturing(false);
    setCountdown(0);
    if (captureIntervalRef.current !== null) {
      clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
    if (countdownRef.current !== null) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  // ── Countdown timer (2 seconds) before capture starts ──
  useEffect(() => {
    if (countdown <= 0) return;

    countdownRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          const hand =
            handsRef.current.find((h) => h.handedness === "Right") ||
            handsRef.current[0];
          if (!hand) {
            stopAutoCapture();
          }
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => {
      if (countdownRef.current !== null) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [countdown, stopAutoCapture]);

  // ── Auto-capture loop: 2 samples per second ──
  useEffect(() => {
    if (!isAutoCapturing || countdown > 0) return;

    captureIntervalRef.current = window.setInterval(() => {
      const hand =
        handsRef.current.find((h) => h.handedness === "Right") ||
        handsRef.current[0];
      if (!hand) {
        stopAutoCapture();
        return;
      }

      trainingService.addSample(gestureName.trim(), hand);
      setGestures(trainingService.getGestures());
      const current = trainingService.getSamples(gestureName.trim()).length;

      if (current >= targetCount) {
        stopAutoCapture();
        setCapturedGesture(gestureName.trim());
        setTimeout(() => setCapturedGesture(null), 1500);
      }
    }, config.AUTO_CAPTURE_INTERVAL_MS);

    return () => {
      if (captureIntervalRef.current !== null) {
        clearInterval(captureIntervalRef.current);
        captureIntervalRef.current = null;
      }
    };
  }, [isAutoCapturing, countdown, gestureName, targetCount, stopAutoCapture]);

  // ── Detection loop for DebugPanel - runs whenever camera is active ──
  useEffect(() => {
    if (!isActive) return;

    const detectLoop = () => {
      const hand = hands.find((h) => h.handedness === "Right") || hands[0];

      if (hand) {
        const samples = trainingService.getAllSamples();

        let fingerMatch: { gestureName: string; confidence: number } | null = null;
        for (const h of hands) {
          const fm = matchGestureByFingers(h, samples);
          if (fm && (!fingerMatch || fm.confidence > fingerMatch.confidence)) {
            fingerMatch = fm;
          }
        }

        let landmarkMatch: { gestureName: string; confidence: number; minDist: number } | null = null;
        for (const h of hands) {
          const lm = matchGesture(h, samples);
          if (lm && (!landmarkMatch || lm.confidence > landmarkMatch.confidence)) {
            landmarkMatch = lm;
          }
        }

        const useFinger = fingerMatch && fingerMatch.confidence >= config.FINGER_CONFIDENCE_THRESHOLD;
        const best = useFinger ? fingerMatch : landmarkMatch;

        const allDists = getAllGestureDistances(hand, samples);
        setDetectedGesture({
          name: best && best.confidence >= config.CONFIDENCE_THRESHOLD ? best.gestureName : null,
          confidence: useFinger ? fingerMatch?.confidence ?? 0 : best?.confidence ?? 0,
          minDist: landmarkMatch?.minDist ?? 0,
          allDistances: allDists,
          fingerConfidence: fingerMatch?.confidence ?? 0,
          fingerGesture: fingerMatch?.gestureName ?? null,
        });
      } else {
        setDetectedGesture({ name: null, confidence: 0, minDist: 0, allDistances: [], fingerConfidence: 0, fingerGesture: null });
      }

      detectRef.current = requestAnimationFrame(detectLoop);
    };

    detectRef.current = requestAnimationFrame(detectLoop);

    return () => {
      if (detectRef.current !== null) {
        cancelAnimationFrame(detectRef.current);
        detectRef.current = null;
      }
    };
  }, [isActive, hands]);

  const deleteGesture = (name: string) => {
    trainingService.deleteGesture(name);
    setGestures(trainingService.getGestures());
    if (isAutoCapturing && gestureName.trim() === name) {
      stopAutoCapture();
    }
  };

  const clearAll = () => {
    trainingService.clearAll();
    setGestures([]);
    stopAutoCapture();
  };

  const showProgress = isAutoCapturing || currentGestureCount > 0;
  const progressPct = targetCount > 0 ? Math.round((currentGestureCount / targetCount) * 100) : 0;

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center gap-2">
        <h2 className="text-sm md:text-base font-semibold text-saffron-400 uppercase tracking-wider">
          Train Gestures
        </h2>
      </div>

      {/* Debug toggle */}
      <div className="flex items-center gap-2 text-[9px]">
        <span className="text-white/50">Debug:</span>
        <button
          onClick={() => setShowDebug((prev) => !prev)}
          className={`px-2 py-1 rounded text-[9px] ${showDebug ? "bg-saffron-500/20 text-saffron-400 border border-saffron-500/30" : "bg-white/5 text-white/40 border border-white/10"}`}
        >
          {showDebug ? "ON" : "OFF"}
        </button>
      </div>

      <p className="text-[11px] md:text-xs text-white/50">
        Record hand samples for each gesture. The app will match new detections
        against your saved samples.
      </p>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-200 text-[12px]">
          {error}
        </div>
      )}

      {/* Training form */}
      <section className="glass-panel p-4">
        <div className="flex flex-col md:flex-row flex-wrap gap-3 md:gap-4 items-end mb-4">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              placeholder="Gesture name (e.g. HELLO, GOOD, A)"
              value={gestureName}
              onChange={(e) => setGestureName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:ring-2 focus:ring-saffron-500 outline-none"
            />
          </div>
          <div className="w-full md:w-24 min-w-0">
            <input
              type="number"
              placeholder="Count"
              value={targetCount}
              onChange={(e) => setTargetCount(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max={config.MAX_SAMPLE_COUNT}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-2 py-2 text-white text-sm focus:ring-2 focus:ring-saffron-500 outline-none text-center"
            />
          </div>
          {countdown > 0 ? (
            <button
              disabled
              className="px-5 py-2.5 rounded-xl bg-white/20 text-white/60 border border-white/10 cursor-not-allowed animate-pulse"
            >
              Starting in {countdown}…
            </button>
          ) : isAutoCapturing ? (
            <button
              onClick={stopAutoCapture}
              className="px-5 py-2.5 rounded-xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-600 transition whitespace-nowrap"
            >
              Stop
            </button>
          ) : (
            <button
              onClick={startAutoCapture}
              disabled={
                !isActive ||
                !gestureName.trim() ||
                currentGestureCount >= targetCount
              }
              className="px-5 py-2.5 rounded-xl bg-saffron-500 text-white font-semibold text-sm disabled:opacity-50 disabled:pointer-events-none hover:bg-saffron-400 transition whitespace-nowrap"
            >
              {capturedGesture ? "✓ Saved!" : "Auto Capture"}
            </button>
          )}
        </div>

        {showProgress && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-[10px] mb-1.5">
              <span className="text-white/70">
                {currentGestureCount} / {targetCount} samples
              </span>
              <span className="text-saffron-400 text-xs font-medium">
                {progressPct}%
              </span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div
                className="bg-saffron-500 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(progressPct, 100)}%`,
                }}
              ></div>
            </div>
          </div>
        )}

        {capturedGesture && !isAutoCapturing && countdown === 0 && (
          <div className="mb-3 p-2 rounded-lg bg-green-400/10 border border-green-400/20 text-green-400 text-[11px] text-center">
            Sample saved for "{capturedGesture}"
          </div>
        )}

        {countdown > 0 && (
          <div className="mb-3 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] text-center">
            Get your hand ready… starting in {countdown}
          </div>
        )}

        <h4 className="text-[10px] md:text-xs font-semibold text-white/70 uppercase tracking-wider mb-2">
          Trained Gestures
        </h4>
        {gestures.length === 0 ? (
          <div className="text-[11px] text-white/50 text-center py-4">
            No gestures trained yet. Start camera and capture your first sample.
          </div>
        ) : (
          <div className="space-y-1">
            {gestures.map((g) => (
              <div
                key={g.name}
                className="flex items-center justify-between p-2 bg-white/5 rounded-lg"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-saffron-400 text-[11px] font-medium truncate">
                    {g.name}
                  </span>
                  <span className="text-white/40 text-[10px]">
                    {g.sampleCount} sample{g.sampleCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <button
                  onClick={() => deleteGesture(g.name)}
                  className="text-rose-400 hover:text-rose-300 text-[10px] underline shrink-0"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={clearAll}
          disabled={gestures.length === 0}
          className="mt-3 w-full py-2 rounded-xl border border-rose-500/30 text-rose-400 text-[11px] hover:bg-rose-500/10 disabled:opacity-50 transition"
        >
          Clear All Training Data
        </button>
      </section>

      {showDebug && (
        <DebugPanel
          hands={hands}
          gesture={detectedGesture.name}
          confidence={detectedGesture.confidence}
          minDist={detectedGesture.minDist}
          allDistances={detectedGesture.allDistances}
          fingerConfidence={detectedGesture.fingerConfidence}
          fingerGesture={detectedGesture.fingerGesture}
        />
      )}
    </div>
  );
}