/**
 * HASTAVAK - Central Configuration
 * ============================================================================
 * All user-configurable values live here. Edit these values to tune the app
 * without touching component logic.
 *
 * GESTURE RECOGNITION
 * - CONFIDENCE_THRESHOLD: Minimum confidence (0-1) required to accept a
 *   recognized gesture. Higher = stricter, fewer false positives.
 * - LANDMARK_DISTANCE_THRESHOLD: Max RMS distance (0-∞) for landmark matching.
 *   Lower = stricter match. Typical range: 0.5-3.0.
 * - FINGER_CONFIDENCE_THRESHOLD: Min confidence (0-1) for finger-state matching.
 *   Finger matching is more reliable for clear handshapes (fist, open palm, V).
 * - DEDUPE_MS: Minimum milliseconds between repeated same-sign detections.
 *   Prevents the same sign from being added multiple times too quickly.
 *
 * CAMERA / MEDIAPIPE
 * - CAMERA_WIDTH / CAMERA_HEIGHT: Ideal webcam resolution.
 * - DETECTION_INTERVAL_MS: How often (ms) to run hand detection. Lower = more
 *   responsive but more CPU usage.
 * - MAX_HANDS: Maximum number of hands to detect simultaneously.
 *
 * OLLAMA / LLM
 * - OLLAMA_MODEL: The local LLM model name.
 * - OLLAMA_NUM_CTX: Context window size for the model.
 * - OLLAMA_NUM_PREDICT: Max tokens to generate.
 * - OLLAMA_TEMPERATURE: Creativity vs determinism (0.0-1.0).
 * - OLLAMA_TOP_P: Nucleus sampling threshold (0.0-1.0).
 * - OLLAMA_TIMEOUT_MS: Max milliseconds to wait for a sentence response.
 *
 * TRAINING
 * - DEFAULT_SAMPLE_COUNT: Default number of samples to capture per gesture.
 * - MAX_SAMPLE_COUNT: Maximum allowed samples per gesture.
 * - AUTO_CAPTURE_INTERVAL_MS: Milliseconds between auto-captured samples.
 * - AUTO_CAPTURE_COUNTDOWN_SECONDS: Seconds to wait before auto-capture starts.
 */

export const config = {
  // ── Gesture Recognition Thresholds ──
  /** Minimum confidence (0-1) required to accept a recognized gesture. */
  CONFIDENCE_THRESHOLD: 0.8,
  /** Max RMS distance for landmark matching. Lower = stricter. */
  LANDMARK_DISTANCE_THRESHOLD: 2.5,
  /** Min confidence (0-1) for finger-state matching. */
  FINGER_CONFIDENCE_THRESHOLD: 0.5,
  /** Min milliseconds between repeated same-sign detections. */
  DEDUPE_MS: 800,

  // ── Camera / MediaPipe ──
  CAMERA_WIDTH: 640,
  CAMERA_HEIGHT: 480,
  /** Detection cadence in milliseconds. Lower = more responsive, more CPU. */
  DETECTION_INTERVAL_MS: 100,
  /** Maximum number of hands to detect simultaneously. */
  MAX_HANDS: 2,
  /** MediaPipe confidence thresholds. */
  HAND_DETECTION_CONFIDENCE: 0.5,
  HAND_PRESENCE_CONFIDENCE: 0.5,
  HAND_TRACKING_CONFIDENCE: 0.5,

  // ── Ollama / LLM ──
  OLLAMA_MODEL: "qwen3:0.6b",
  OLLAMA_NUM_CTX: 512,
  OLLAMA_NUM_PREDICT: 300,
  OLLAMA_TEMPERATURE: 0.1,
  OLLAMA_TOP_P: 0.9,
  /** Max milliseconds to wait for Ollama sentence generation. */
  OLLAMA_TIMEOUT_MS: 30000,

  // ── Training ──
  DEFAULT_SAMPLE_COUNT: 20,
  MAX_SAMPLE_COUNT: 100,
  /** Milliseconds between auto-captured samples during training. */
  AUTO_CAPTURE_INTERVAL_MS: 500,
  /** Seconds to wait before auto-capture begins after clicking Start. */
  AUTO_CAPTURE_COUNTDOWN_SECONDS: 2,
} as const;

export type Config = typeof config;
