// All hardcoded gestures have been removed.
// Gesture recognition is now done entirely through user-trained samples
// in src/services/matcher.ts and src/services/training.ts.
// Use matchGesture() from matcher.ts to compare detected hands against saved samples.

export {
  matchGesture,
  normalizeLandmarks,
  landmarkDistance,
  getFingerStates,
} from "../services/matcher";
export type { TrainingSample, TrainedGesture, DetectedHand } from "../types";
export type { FingerState } from "../services/matcher";
