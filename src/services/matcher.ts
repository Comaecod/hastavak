import type { TrainingSample, DetectedHand } from "../types";

/**
 * Normalize landmarks: translate so wrist (index 0) is at (0,0,0),
 * then scale by the distance from wrist to middle-finger MCP (index 9)
 * so hand size doesn't affect matching.
 */
export function normalizeLandmarks(
  landmarks: { x: number; y: number; z: number }[]
): number[][] {
  const wrist = landmarks[0];
  const ref = landmarks[9]; // middle finger MCP as scale reference

  const dx = ref.x - wrist.x;
  const dy = ref.y - wrist.y;
  const scale = Math.sqrt(dx * dx + dy * dy) || 1;

  return landmarks.map((lm) => [
    (lm.x - wrist.x) / scale,
    (lm.y - wrist.y) / scale,
    (lm.z - wrist.z) / scale,
  ]);
}

/**
 * Euclidean distance between two normalized landmark sets.
 * Returns a single number — lower = more similar.
 */
export function landmarkDistance(
  a: number[][],
  b: number[][]
): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const dx = a[i][0] - b[i][0];
    const dy = a[i][1] - b[i][1];
    const dz = a[i][2] - b[i][2];
    sum += dx * dx + dy * dy + dz * dz;
  }
  return Math.sqrt(sum / a.length); // RMS distance
}

/**
 * Match a detected hand against all training samples.
 * Returns the best-matching gesture name and confidence (0-1).
 * Returns null if no samples exist or distance is above threshold.
 */
export function matchGesture(
  hand: DetectedHand,
  samples: TrainingSample[],
  threshold = 2.5
): { gestureName: string; confidence: number; minDist: number } | null {
  if (samples.length === 0) return null;

  const current = normalizeLandmarks(hand.landmarks);

  // Group samples by gesture name
  const byGesture = new Map<string, TrainingSample[]>();
  for (const s of samples) {
    if (!byGesture.has(s.gestureName)) {
      byGesture.set(s.gestureName, []);
    }
    byGesture.get(s.gestureName)!.push(s);
  }

  let best: { gestureName: string; confidence: number; minDist: number } | null = null;

  for (const [gestureName, gestureSamples] of byGesture.entries()) {
    // Best (minimum) distance to any single sample of this gesture
    let minDist = Infinity;
    for (const sample of gestureSamples) {
      const samplePoints = sample.landmarks.map((p) => [p[0], p[1], p[2]]);
      const d = landmarkDistance(current, samplePoints);
      if (d < minDist) minDist = d;
    }

    // Convert distance to confidence: 1 - (minDist / threshold), clamped
    const confidence = Math.max(0, 1 - minDist / threshold);

    if (minDist <= threshold && confidence > 0) {
      if (!best || confidence > best.confidence) {
        best = { gestureName, confidence, minDist };
      }
    }
  }

  return best;
}

/**
 * Get min distance and confidence for ALL gestures (for debugging).
 * Returns array sorted by confidence descending.
 */
export function getAllGestureDistances(
  hand: DetectedHand,
  samples: TrainingSample[],
  threshold = 2.5
): Array<{ gestureName: string; confidence: number; minDist: number }> {
  if (samples.length === 0) return [];

  const current = normalizeLandmarks(hand.landmarks);

  const byGesture = new Map<string, TrainingSample[]>();
  for (const s of samples) {
    if (!byGesture.has(s.gestureName)) {
      byGesture.set(s.gestureName, []);
    }
    byGesture.get(s.gestureName)!.push(s);
  }

  const results: Array<{ gestureName: string; confidence: number; minDist: number }> = [];

  for (const [gestureName, gestureSamples] of byGesture.entries()) {
    let minDist = Infinity;
    for (const sample of gestureSamples) {
      const samplePoints = sample.landmarks.map((p) => [p[0], p[1], p[2]]);
      const d = landmarkDistance(current, samplePoints);
      if (d < minDist) minDist = d;
    }
    const confidence = Math.max(0, 1 - minDist / threshold);
    results.push({ gestureName, confidence, minDist });
  }

  return results.sort((a, b) => b.confidence - a.confidence);
}

export type MatchResult = {
  gestureName: string;
  confidence: number;
  minDist: number;
};

export type FingerState = {
  extended: boolean;
  direction: "left" | "right" | "up" | "down";
};

/**
 * Match a detected hand against training samples using finger states only.
 * More reliable than landmark distance for clear handshapes (open palm, fist, V-sign, etc.)
 * because it ignores hand position/rotation and only checks which fingers are extended.
 */
export function matchGestureByFingers(
  hand: DetectedHand,
  samples: TrainingSample[]
): { gestureName: string; confidence: number } | null {
  if (samples.length === 0) return null;

  const liveStates = getFingerStates(hand);

  // Group samples by gesture name
  const byGesture = new Map<string, TrainingSample[]>();
  for (const s of samples) {
    if (!byGesture.has(s.gestureName)) {
      byGesture.set(s.gestureName, []);
    }
    byGesture.get(s.gestureName)!.push(s);
  }

  let best: { gestureName: string; confidence: number } | null = null;

  for (const [gestureName, gestureSamples] of byGesture.entries()) {
    let totalMatchScore = 0;
    for (const sample of gestureSamples) {
      const sampleStates = sample.fingerStates as Record<string, FingerState> | undefined;
      if (!sampleStates) continue; // Skip old samples without fingerStates

      // Count how many fingers match (out of 5)
      let fingerMatches = 0;
      for (const key of ["thumb", "index", "middle", "ring", "pinky"] as const) {
        const live = liveStates[key];
        const saved = sampleStates[key];
        if (
          live.extended === saved.extended &&
          live.direction === saved.direction
        ) {
          fingerMatches++;
        }
      }
      // Score per sample: fingers matched / 5
      totalMatchScore += fingerMatches / 5;
    }

    // Average across all samples
    const confidence = totalMatchScore / gestureSamples.length;

    if (confidence > 0 && (!best || confidence > best.confidence)) {
      best = { gestureName, confidence };
    }
  }

  return best;
}

const LM = {
  THUMB_TIP: 4,
  THUMB_IP: 3,
  INDEX_TIP: 8,
  INDEX_PIP: 6,
  INDEX_MCP: 5,
  MIDDLE_TIP: 12,
  MIDDLE_PIP: 10,
  MIDDLE_MCP: 9,
  RING_TIP: 16,
  RING_PIP: 14,
  RING_MCP: 13,
  PINKY_TIP: 20,
  PINKY_PIP: 18,
  PINKY_MCP: 17,
} as const;

export function getFingerStates(hand: {
  handedness: "Left" | "Right";
  landmarks: { x: number; y: number; z: number }[];
}): Record<string, FingerState> {
  const lm = hand.landmarks;
  const get = (i: number) => lm[i];
  const extended = (tip: number, pip: number) =>
    get(tip).y < get(pip).y - 0.008;

  const direction = (tip: number, mcp: number): "left" | "right" | "up" => {
    const dx = get(tip).x - get(mcp).x;
    if (dx < -0.025) return "left";
    if (dx > 0.025) return "right";
    return "up";
  };

  const indexExt = extended(LM.INDEX_TIP, LM.INDEX_PIP);
  const middleExt = extended(LM.MIDDLE_TIP, LM.MIDDLE_PIP);
  const ringExt = extended(LM.RING_TIP, LM.RING_PIP);
  const pinkyExt = extended(LM.PINKY_TIP, LM.PINKY_PIP);

  const thumbTipX = get(LM.THUMB_TIP).x;
  const thumbIpX = get(LM.THUMB_IP).x;
  const thumbExtended =
    hand.handedness === "Right"
      ? thumbTipX > thumbIpX + 0.015
      : thumbTipX < thumbIpX - 0.015;
  const thumbDirection =
    thumbTipX < thumbIpX
      ? "left"
      : thumbTipX > thumbIpX
        ? "right"
        : "up";

  return {
    thumb: { extended: thumbExtended, direction: thumbDirection },
    index: {
      extended: indexExt,
      direction: indexExt
        ? direction(LM.INDEX_TIP, LM.INDEX_MCP)
        : "down",
    },
    middle: {
      extended: middleExt,
      direction: middleExt
        ? direction(LM.MIDDLE_TIP, LM.MIDDLE_MCP)
        : "down",
    },
    ring: {
      extended: ringExt,
      direction: ringExt
        ? direction(LM.RING_TIP, LM.RING_MCP)
        : "down",
    },
    pinky: {
      extended: pinkyExt,
      direction: pinkyExt
        ? direction(LM.PINKY_TIP, LM.PINKY_MCP)
        : "down",
    },
  };
}
