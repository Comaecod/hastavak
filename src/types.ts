export type AppStatus = "idle" | "loading" | "ready" | "error";

export interface CameraState {
  active: boolean;
  error: string | null;
}

export interface ModelState {
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

export interface OllamaState {
  connected: boolean;
  checking: boolean;
  error: string | null;
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface DetectedHand {
  handedness: "Left" | "Right";
  landmarks: HandLandmark[];
}

export interface SignEvent {
  sign: string;
  confidence: number;
  timestamp: number;
}

export interface TrainingSample {
  id: string;
  gestureName: string;
  landmarks: number[][]; // [21][3] = [x, y, z] for each of 21 landmarks
  handedness: "Left" | "Right";
  fingerStates: Record<string, { extended: boolean; direction: string }>;
  createdAt: number;
}

export interface TrainedGesture {
  name: string;
  sampleCount: number;
}
