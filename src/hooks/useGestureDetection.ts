/**
 * HASTAVAK - Shared Gesture Detection Hook
 * ============================================================================
 * This hook encapsulates ALL gesture detection logic used by both the
 * Recognition and Training pages. Previously this logic was duplicated
 * (~60 lines) in both components. Now it lives here in one place.
 *
 * It:
 *   1. Runs MediaPipe hand detection on every animation frame
 *   2. Runs both finger-state matching and landmark-distance matching
 *   3. Returns the best match with confidence score
 *   4. Respects the global confidence threshold from config
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { trainingService } from "../services/training";
import {
  matchGesture,
  matchGestureByFingers,
  getAllGestureDistances,
  type MatchResult,
} from "../services/matcher";
import type { DetectedHand, MatchResultEntry } from "../types";
import { config } from "../config/config";

interface UseGestureDetectionProps {
  hands: DetectedHand[];
  isActive: boolean;
  onMatch?: (match: MatchResult | null) => void;
}

export function useGestureDetection({
  hands,
  isActive,
  onMatch,
}: UseGestureDetectionProps) {
  const [matchedGesture, setMatchedGesture] = useState<{
    name: string | null;
    confidence: number;
    minDist: number;
    allDistances: MatchResultEntry[];
    fingerConfidence: number;
    fingerGesture: string | null;
  }>({
    name: null,
    confidence: 0,
    minDist: 0,
    allDistances: [],
    fingerConfidence: 0,
    fingerGesture: null,
  });

  const detectRef = useRef<number | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (detectRef.current !== null) {
        cancelAnimationFrame(detectRef.current);
        detectRef.current = null;
      }
    };
  }, []);

  const detectLoop = useCallback(() => {
    if (!isActive) return;

    const hand = hands.find((h) => h.handedness === "Right") || hands[0];

    if (hand) {
      const samples = trainingService.getAllSamples();

      // --- Finger-state matching (better for clear handshapes) ---
      let fingerMatch: { gestureName: string; confidence: number } | null = null;
      for (const h of hands) {
        const fm = matchGestureByFingers(h, samples);
        if (fm && (!fingerMatch || fm.confidence > fingerMatch.confidence)) {
          fingerMatch = fm;
        }
      }

      // --- Landmark distance matching (fallback) ---
      let landmarkMatch: MatchResult | null = null;
      for (const h of hands) {
        const lm = matchGesture(h, samples);
        if (lm && (!landmarkMatch || lm.confidence > landmarkMatch.confidence)) {
          landmarkMatch = lm;
        }
      }

      // Prefer finger match when confident, otherwise fall back to landmark match
      const useFinger = fingerMatch && fingerMatch.confidence >= config.FINGER_CONFIDENCE_THRESHOLD;
      const best = useFinger ? fingerMatch : landmarkMatch;

      if (best) {
        setMatchedGesture({
          name: best.gestureName,
          confidence: useFinger ? fingerMatch?.confidence ?? 0 : best.confidence,
          minDist: landmarkMatch?.minDist ?? 0,
          allDistances: getAllGestureDistances(hand, samples),
          fingerConfidence: fingerMatch?.confidence ?? 0,
          fingerGesture: fingerMatch?.gestureName ?? null,
        });
        onMatch?.(best as MatchResult);
      } else {
        setMatchedGesture({
          name: null,
          confidence: 0,
          minDist: 0,
          allDistances: [],
          fingerConfidence: 0,
          fingerGesture: null,
        });
        onMatch?.(null);
      }
    } else {
      setMatchedGesture({
        name: null,
        confidence: 0,
        minDist: 0,
        allDistances: [],
        fingerConfidence: 0,
        fingerGesture: null,
      });
      onMatch?.(null);
    }

    detectRef.current = requestAnimationFrame(detectLoop);
  }, [isActive, hands, onMatch]);

  useEffect(() => {
    if (isActive) {
      detectRef.current = requestAnimationFrame(detectLoop);
    }
    return () => {
      if (detectRef.current !== null) {
        cancelAnimationFrame(detectRef.current);
        detectRef.current = null;
      }
    };
  }, [isActive, detectLoop]);

  return matchedGesture;
}
