/**
 * HASTAVAK - Core TypeScript Types
 * ============================================================================
 * Shared type definitions used across the application.
 */

/** A single 3D hand landmark from MediaPipe. */
export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

/** A detected hand with 21 landmarks and handedness classification. */
export interface DetectedHand {
  handedness: "Left" | "Right";
  landmarks: HandLandmark[];
}

/** A single training sample: one hand's landmarks captured at a moment in time. */
export interface TrainingSample {
  id: string;
  gestureName: string;
  landmarks: number[][]; // [21][3] = [x, y, z] for each of 21 landmarks
  handedness: "Left" | "Right";
  fingerStates: Record<string, { extended: boolean; direction: string }>;
  createdAt: number;
  description: string; // User description of how to perform this gesture
}

/** Aggregated info about a trained gesture (name + sample count + description). */
export interface TrainedGesture {
  name: string;
  sampleCount: number;
  description: string;
}

/** Result of matching a detected hand against trained samples. */
export interface MatchResult {
  gestureName: string;
  confidence: number;      // 0-1 confidence score
  minDist: number;         // Minimum landmark distance (for landmark matching)
}

/** All match results for a hand, sorted by confidence (for debug display). */
export interface MatchResultEntry {
  gestureName: string;
  confidence: number;
  minDist: number;
}

/** Finger state: whether extended and which direction it points. */
export interface FingerState {
  extended: boolean;
  direction: "left" | "right" | "up" | "down";
}

/** Application-wide status values. */
export type AppStatus = "idle" | "loading" | "ready" | "error";

/** Camera state. */
export interface CameraState {
  active: boolean;
  error: string | null;
}

/** Model loading state. */
export interface ModelState {
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

/** Ollama LLM connection state. */
export interface OllamaState {
  connected: boolean;
  checking: boolean;
  error: string | null;
}

/** A recognized sign event with timestamp. */
export interface SignEvent {
  sign: string;
  confidence: number;
  timestamp: number;
}

/** Result of matching a detected hand against trained samples. */
export interface MatchResult {
  gestureName: string;
  confidence: number;
  minDist: number;
}

/** All match results for a hand, sorted by confidence (for debug display). */
export interface MatchResultEntry {
  gestureName: string;
  confidence: number;
  minDist: number;
}
