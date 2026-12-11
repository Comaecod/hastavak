/**
 * HASTAVAK - Recognition Page
 * ============================================================================
 * Main recognition interface. Detects ISL gestures from the webcam and
 * converts them into English sentences using a local Ollama LLM.
 *
 * Flow:
 *   1. Camera captures video frames (useCamera hook)
 *   2. MediaPipe detects hand landmarks
 *   3. Gesture matcher compares landmarks against trained samples (useGestureDetection hook)
 *   4. User clicks "Convert to Sentence" to send recognized signs to Ollama
 *   5. Ollama returns a grammatically correct English sentence
 */

import React, { useState, useRef, useCallback, useEffect } from "react";
import { ollamaClient } from "../services/ollama";
import { trainingService } from "../services/training";
import { config } from "../config/config";
import type { DetectedHand } from "../types";
import OutputPanel from "../components/OutputPanel";
import DebugPanel from "../components/DebugPanel";
import { useGestureDetection } from "../hooks/useGestureDetection";

const DEDUPE_MS = config.DEDUPE_MS; // Min ms between repeated same-sign detections

interface RecognitionPanelProps {
  hands: DetectedHand[];
  isActive: boolean;
  error: string | null;
  showDebug: boolean;
  setShowDebug: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function RecognitionPanel({
  hands,
  isActive,
  error,
  showDebug,
  setShowDebug,
}: RecognitionPanelProps) {
  // ── State ──
  const [sentence, setSentence] = useState("");
  const [rawSigns, setRawSigns] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const rafRef = useRef<number | null>(null);
  const lastDetectRef = useRef(0);
  const bufferRef = useRef<string[]>([]);

  // ── Gesture detection (shared hook handles all detection logic) ──
  const recognizedGesture = useGestureDetection({ hands, isActive });

  // ── Convert recognized signs to a sentence via Ollama ──
  const processSigns = useCallback(async (signs: string[]) => {
    setRawSigns(signs);
    const joined = signs.join(" ");

    if (trainingService.getAllSamples().length === 0) {
      setSentence("No gestures trained yet. Go to Train Gestures.");
      return;
    }

    setIsGenerating(true);
    try {
      const s = await ollamaClient.generateSentence(signs);
      setSentence(s);
    } catch {
      setSentence(joined);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const clearSentence = useCallback(() => {
    setSentence("");
    setRawSigns([]);
    bufferRef.current = [];
    lastDetectRef.current = 0;
  }, []);

  const handleConvert = () => {
    if (rawSigns.length === 0) return;
    processSigns(rawSigns);
  };

  // ── Detection loop: collect detected signs into buffer ──
  // The shared hook (useGestureDetection) handles the actual detection.
  // This loop only buffers confirmed signs into rawSigns for later sentence conversion.
  useEffect(() => {
    if (!isActive) return;

    const loop = (now: number) => {
      if (isGenerating) return;
      // Use the hook's detected gesture to buffer signs
      const gestureName = recognizedGesture.name;

      if (gestureName) {
        const buf = bufferRef.current;
        const last = buf[buf.length - 1];
        if (
          last !== gestureName &&
          now - lastDetectRef.current >= DEDUPE_MS
        ) {
          buf.push(gestureName);
          lastDetectRef.current = now;
          setRawSigns([...buf]);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isActive, recognizedGesture.name, isGenerating]);

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center gap-2">
        <h2 className="text-sm md:text-base font-semibold text-saffron-400 uppercase tracking-wider">
          Recognition
        </h2>
        {recognizedGesture.name && recognizedGesture.confidence >= config.CONFIDENCE_THRESHOLD && (
          <span className="text-xs font-medium text-white bg-white/10 px-2 py-1 rounded-md border border-white/20">
            {recognizedGesture.name}
          </span>
        )}
      </div>

      {/* Debug toggle */}
      <div className="flex items-center gap-2 text-[9px]">
        <span className="text-white/50">Debug:</span>
        <button
          onClick={() => setShowDebug((prev) => !prev)}
          className={`px-2 py-1 rounded ${showDebug ? "bg-saffron-500/20 text-saffron-400 border border-saffron-500/30" : "bg-white/5 text-white/40 border border-white/10"}`}
        >
          {showDebug ? "ON" : "OFF"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-200 text-[12px]">
          {error}
        </div>
      )}

      <OutputPanel
        sentence={sentence}
        signs={rawSigns}
        onClear={clearSentence}
        onConvert={handleConvert}
        isGenerating={isGenerating}
      />

      {showDebug && (
        <DebugPanel
          hands={hands}
          gesture={recognizedGesture.name}
          confidence={recognizedGesture.confidence}
          minDist={recognizedGesture.minDist}
          allDistances={recognizedGesture.allDistances}
          fingerConfidence={recognizedGesture.fingerConfidence}
          fingerGesture={recognizedGesture.fingerGesture}
        />
      )}
    </div>
  );
}