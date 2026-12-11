import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from "@mediapipe/tasks-vision";
import type { DetectedHand } from "../types";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

export class HandLandmarkerService {
  private landmarker: HandLandmarker | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      this.initialized = true;
    })();

    return this.initPromise;
  }

  isReady(): boolean {
    return this.initialized && this.landmarker !== null;
  }

  /**
   * Detect hands in a video frame. Returns an empty array when no hands are found.
   */
  detect(video: HTMLVideoElement, timestampMs: number): DetectedHand[] {
    if (!this.landmarker) return [];
    const result = this.landmarker.detectForVideo(video, timestampMs);
    return this.toDetectedHands(result);
  }

  private toDetectedHands(result: HandLandmarkerResult): DetectedHand[] {
    const hands: DetectedHand[] = [];
    for (let i = 0; i < result.landmarks.length; i++) {
      const handedness = result.handednesses?.[i]?.[0]?.categoryName || "Unknown";
      const landmarks = result.landmarks[i].map((lm) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
      }));
      hands.push({
        handedness: (handedness === "Left" || handedness === "Right"
          ? handedness
          : "Left") as "Left" | "Right",
        landmarks,
      });
    }
    return hands;
  }

  async close(): Promise<void> {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.initialized = false;
    this.initPromise = null;
  }
}

export const landmarkerService = new HandLandmarkerService();
