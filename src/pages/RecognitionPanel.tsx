import { useState, useRef, useCallback, useEffect } from "react";
import { ollamaClient } from "../services/ollama";
import { trainingService } from "../services/training";
import {
  matchGesture,
  getAllGestureDistances,
  matchGestureByFingers,
} from "../services/matcher";
import type { DetectedHand } from "../types";
import OutputPanel from "../components/OutputPanel";
import DebugPanel from "../components/DebugPanel";

const DEDUPE_MS = 800;
const FLUSH_PAUSE_MS = 1800;

interface RecognitionPanelProps {
  hands: DetectedHand[];
  isActive: boolean;
  error: string | null;
}

export default function RecognitionPanel({
  hands,
  isActive,
  error,
}: RecognitionPanelProps) {
  const [sentence, setSentence] = useState("");
  const [rawSigns, setRawSigns] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [recognizedGesture, setRecognizedGesture] = useState<{
    name: string | null;
    confidence: number;
    minDist: number;
    allDistances: Array<{ gestureName: string; confidence: number; minDist: number }>;
    fingerConfidence: number;
    fingerGesture: string | null;
  }>({ name: null, confidence: 0, minDist: 0, allDistances: [], fingerConfidence: 0, fingerGesture: null });

  const rafRef = useRef<number | null>(null);
  const lastDetectRef = useRef(0);
  const bufferRef = useRef<string[]>([]);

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
    setRecognizedGesture({ name: null, confidence: 0, minDist: 0, allDistances: [], fingerConfidence: 0, fingerGesture: null });
  }, []);

  const loop = useCallback(
    (now: number) => {
      if (!isActive) return;
      let detectedSign: string | null = null;
      if (hands.length > 0) {
        const samples = trainingService.getAllSamples();

        // Try finger-state matching first (more reliable for clear handshapes)
        let fingerMatch: { gestureName: string; confidence: number } | null = null;
        for (const hand of hands) {
          const fm = matchGestureByFingers(hand, samples);
          if (fm && (!fingerMatch || fm.confidence > fingerMatch.confidence)) {
            fingerMatch = fm;
          }
        }

        // Fall back to landmark distance matching
        let landmarkMatch: { gestureName: string; confidence: number; minDist: number } | null = null;
        for (const hand of hands) {
          const lm = matchGesture(hand, samples);
          if (lm && (!landmarkMatch || lm.confidence > landmarkMatch.confidence)) {
            landmarkMatch = lm;
          }
        }

        // Prefer finger match if confident (>50%), otherwise use landmark match
        const useFinger = fingerMatch && fingerMatch.confidence >= 0.5;
        const best = useFinger ? fingerMatch : landmarkMatch;

        if (best) {
          detectedSign = best.gestureName;
        }

        const allDists = getAllGestureDistances(hands[0], samples);
        const finalConfidence = useFinger ? fingerMatch?.confidence ?? 0 : landmarkMatch?.confidence ?? 0;
        const finalName = useFinger ? fingerMatch?.gestureName ?? null : landmarkMatch?.gestureName ?? null;
        const finalMinDist = useFinger ? landmarkMatch?.minDist ?? 0 : landmarkMatch?.minDist ?? 0;
        setRecognizedGesture({
          name: finalName,
          confidence: finalConfidence,
          minDist: finalMinDist,
          allDistances: allDists,
          fingerConfidence: fingerMatch?.confidence ?? 0,
          fingerGesture: fingerMatch?.gestureName ?? null,
        });
      } else {
        setRecognizedGesture({ name: null, confidence: 0, minDist: 0, allDistances: [], fingerConfidence: 0, fingerGesture: null });
      }

      const buf = bufferRef.current;
      if (detectedSign) {
        const last = buf[buf.length - 1];
        if (last !== detectedSign && now - lastDetectRef.current >= DEDUPE_MS) {
          buf.push(detectedSign);
          lastDetectRef.current = now;
          setRawSigns([...buf]);
        }
      }

      // Flush after pause
      if (buf.length > 0 && now - lastDetectRef.current >= FLUSH_PAUSE_MS) {
        const snapshot = [...buf];
        bufferRef.current = [];
        lastDetectRef.current = 0;
        setRawSigns([]);
        processSigns(snapshot);
      }

      rafRef.current = requestAnimationFrame(loop);
    },
    [isActive, hands, processSigns]
  );

  useEffect(() => {
    if (isActive) {
      rafRef.current = requestAnimationFrame(loop);
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, loop]);

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center gap-2">
        <h2 className="text-sm md:text-base font-semibold text-saffron-400 uppercase tracking-wider">
          Recognition
        </h2>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-200 text-[12px]">
          {error}
        </div>
      )}

      {recognizedGesture.name && (
        <div className="flex justify-center mb-2">
          <span className="px-3 py-1.5 rounded-full bg-saffron-500 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-saffron-500/30 animate-pulse">
            {recognizedGesture.name}
          </span>
        </div>
      )}

      <OutputPanel sentence={sentence} signs={rawSigns} onClear={clearSentence} isGenerating={isGenerating} />

      <DebugPanel
        hands={hands}
        gesture={recognizedGesture.name}
        confidence={recognizedGesture.confidence}
        minDist={recognizedGesture.minDist}
        allDistances={recognizedGesture.allDistances}
        fingerConfidence={recognizedGesture.fingerConfidence}
        fingerGesture={recognizedGesture.fingerGesture}
      />
    </div>
  );
}
