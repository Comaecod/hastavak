import type { TrainingSample, TrainedGesture, DetectedHand } from "../types";
import { getFingerStates } from "../services/matcher";

const STORAGE_KEY = "hastavak_training_samples";

export class TrainingService {
  private samples: TrainingSample[] = [];
  private loaded = false;

  private load(): void {
    if (this.loaded) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.samples = JSON.parse(raw);
      }
    } catch {
      this.samples = [];
    }
    this.loaded = true;
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.samples));
    } catch {
      // ignore quota errors
    }
  }

  /** Add a new training sample from detected hand landmarks. */
  addSample(
    gestureName: string,
    hand: DetectedHand,
    description: string = ""
  ): TrainingSample {
    this.load();
    const sample: TrainingSample = {
      id: crypto.randomUUID(),
      gestureName,
      landmarks: hand.landmarks.map((lm) => [lm.x, lm.y, lm.z]),
      handedness: hand.handedness,
      fingerStates: getFingerStates(hand),
      createdAt: Date.now(),
      description,
    };
    this.samples.push(sample);
    this.save();
    return sample;
  }

  /** Get all samples for a gesture. */
  getSamples(gestureName: string): TrainingSample[] {
    this.load();
    return this.samples.filter((s) => s.gestureName === gestureName);
  }

  /** Get all unique gesture names with sample counts and descriptions. */
  getGestures(): TrainedGesture[] {
    this.load();
    const gestureMap = new Map<string, { count: number; description: string }>();
    for (const s of this.samples) {
      const existing = gestureMap.get(s.gestureName);
      if (existing) {
        existing.count++;
        // Keep the first non-empty description
        if (!existing.description && s.description) {
          existing.description = s.description;
        }
      } else {
        gestureMap.set(s.gestureName, {
          count: 1,
          description: s.description || "",
        });
      }
    }
    return Array.from(gestureMap.entries()).map(([name, data]) => ({
      name,
      sampleCount: data.count,
      description: data.description,
    }));
  }

  /** Update the description for a gesture. */
  updateGestureDescription(gestureName: string, description: string): void {
    this.load();
    for (const s of this.samples) {
      if (s.gestureName === gestureName) {
        s.description = description;
      }
    }
    this.save();
  }

  /** Rename a gesture across all its samples. */
  renameGesture(oldName: string, newName: string): void {
    this.load();
    for (const s of this.samples) {
      if (s.gestureName === oldName) {
        s.gestureName = newName;
      }
    }
    this.save();
  }

  /** Delete a single sample. */
  deleteSample(id: string): void {
    this.load();
    this.samples = this.samples.filter((s) => s.id !== id);
    this.save();
  }

  /** Delete all samples for a gesture. */
  deleteGesture(gestureName: string): void {
    this.load();
    this.samples = this.samples.filter((s) => s.gestureName !== gestureName);
    this.save();
  }

  /** Clear everything. */
  clearAll(): void {
    this.samples = [];
    this.save();
  }

  /** Get all samples (for matching). */
  getAllSamples(): TrainingSample[] {
    this.load();
    return [...this.samples];
  }
}

export const trainingService = new TrainingService();
